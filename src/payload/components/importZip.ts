/**
 * Đọc file ZIP ảnh sản phẩm ngay trên trình duyệt (Payload Admin – nhập sản phẩm)
 * và tải từng ảnh hợp lệ lên collection `media` của chính site (POST /api/media).
 *
 * Quy ước tên ảnh (không phân biệt hoa thường, có thể nằm trong thư mục con):
 *   SP001.jpg      → ảnh đại diện của mã SP001
 *   SP001_1.jpg    → ảnh thư viện thứ 1 của SP001 (SP001_2.png, SP001_10.webp …)
 * Tên phải khớp TRỌN mã sản phẩm: "SP0010.jpg" không bao giờ được gán cho SP001.
 *
 * Bảo mật: kiểm tra central directory của ZIP (số mục, kích thước khai báo, tỷ lệ nén,
 * mã hoá, symlink, đường dẫn nguy hiểm) TRƯỚC khi giải nén bất cứ thứ gì; khi giải nén
 * thì đếm byte thực tế và dừng ngay nếu vượt kích thước đã khai báo.
 */
import JSZip from 'jszip';

export const ZIP_LIMITS = {
  /** Dung lượng tối đa của file .zip. */
  maxArchiveBytes: 200 * 1024 * 1024,
  /** Số mục tối đa trong ZIP (kể cả thư mục, file rác). */
  maxEntries: 2000,
  /** Kích thước tối đa của một ảnh sau khi giải nén. */
  maxEntryBytes: 20 * 1024 * 1024,
  /** Tổng kích thước giải nén tối đa của toàn bộ ZIP. */
  maxTotalBytes: 500 * 1024 * 1024,
  /** Tỷ lệ nén tối đa (ảnh thật gần như không nén được → tỷ lệ cao là dấu hiệu zip bomb). */
  maxCompressionRatio: 100,
  /** Số ảnh tối đa cho một mã sản phẩm (1 đại diện + thư viện). */
  maxImagesPerCode: 30,
} as const;

const UPLOAD_URL = '/api/media';

const MIME_BY_EXT: Record<string, string> = {
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  png: 'image/png',
  webp: 'image/webp',
  gif: 'image/gif',
  avif: 'image/avif',
};

const IMAGE_NAME = /^(.+?)\.(jpe?g|png|webp|gif|avif)$/i;
const GALLERY_SUFFIX = /^(.+)_(\d{1,3})$/;

type CentralEntry = {
  name: string;
  compressedSize: number;
  uncompressedSize: number;
  isDir: boolean;
};

type PlannedImage = {
  code: string;
  /** 0 = ảnh đại diện, ≥1 = vị trí trong thư viện. */
  index: number;
  entryName: string;
  baseName: string;
  ext: string;
  bytes: Uint8Array;
};

export type ZipPlan = {
  /** Số ảnh sẽ được tải lên. */
  count: number;
  /** Các mã sản phẩm (đúng như danh sách truyền vào) có ít nhất một ảnh. */
  codes: string[];
  /** Tải ảnh lên tuần tự; trả về { mã: [tên file đã lưu – đại diện trước, thư viện sau] }. */
  upload: (onProgress: (done: number, total: number) => void) => Promise<Record<string, string[]>>;
};

function fail(message: string): never {
  throw new Error(message);
}

/* ------------------------------------------------------------------ */
/* Đọc central directory (không giải nén)                              */
/* ------------------------------------------------------------------ */

const SIG_EOCD = 0x06054b50;
const SIG_CENTRAL = 0x02014b50;

function decodeName(raw: Uint8Array, utf8: boolean): string {
  if (utf8) return new TextDecoder('utf-8', { fatal: false }).decode(raw);
  // Giống JSZip khi không có cờ UTF-8: mỗi byte là một ký tự.
  let s = '';
  for (const b of raw) s += String.fromCharCode(b);
  return s;
}

function readCentralDirectory(buf: Uint8Array): CentralEntry[] {
  const view = new DataView(buf.buffer, buf.byteOffset, buf.byteLength);
  if (buf.byteLength < 22) fail('File ZIP không hợp lệ hoặc bị hỏng.');

  // EOCD nằm trong 22 + 65535 byte cuối (comment tối đa 65535 byte).
  let eocd = -1;
  const stop = Math.max(0, buf.byteLength - 22 - 0xffff);
  for (let i = buf.byteLength - 22; i >= stop; i--) {
    if (view.getUint32(i, true) === SIG_EOCD) {
      eocd = i;
      break;
    }
  }
  if (eocd < 0) fail('File ZIP không hợp lệ hoặc bị hỏng.');

  const diskNo = view.getUint16(eocd + 4, true);
  const cdDisk = view.getUint16(eocd + 6, true);
  const entriesOnDisk = view.getUint16(eocd + 8, true);
  const totalEntries = view.getUint16(eocd + 10, true);
  const cdSize = view.getUint32(eocd + 12, true);
  const cdOffset = view.getUint32(eocd + 16, true);

  if (diskNo !== 0 || cdDisk !== 0 || entriesOnDisk !== totalEntries) {
    fail('Không hỗ trợ ZIP chia nhiều phần.');
  }
  if (totalEntries === 0xffff || cdSize === 0xffffffff || cdOffset === 0xffffffff) {
    fail('Không hỗ trợ ZIP64. Hãy nén lại thành file ZIP nhỏ hơn.');
  }
  if (totalEntries > ZIP_LIMITS.maxEntries) {
    fail(`ZIP có ${totalEntries} mục, vượt giới hạn ${ZIP_LIMITS.maxEntries}.`);
  }
  if (cdOffset + cdSize > eocd) fail('File ZIP không hợp lệ hoặc bị hỏng.');

  const entries: CentralEntry[] = [];
  let p = cdOffset;
  for (let n = 0; n < totalEntries; n++) {
    if (p + 46 > eocd || view.getUint32(p, true) !== SIG_CENTRAL) {
      fail('File ZIP không hợp lệ hoặc bị hỏng.');
    }
    const versionMadeBy = view.getUint16(p + 4, true);
    const flags = view.getUint16(p + 8, true);
    const method = view.getUint16(p + 10, true);
    const compressedSize = view.getUint32(p + 20, true);
    const uncompressedSize = view.getUint32(p + 24, true);
    const nameLen = view.getUint16(p + 28, true);
    const extraLen = view.getUint16(p + 30, true);
    const commentLen = view.getUint16(p + 32, true);
    const externalAttrs = view.getUint32(p + 38, true);
    const next = p + 46 + nameLen + extraLen + commentLen;
    if (next > eocd) fail('File ZIP không hợp lệ hoặc bị hỏng.');

    const name = decodeName(buf.subarray(p + 46, p + 46 + nameLen), (flags & 0x0800) !== 0);
    const isDir = name.endsWith('/') || name.endsWith('\\');

    assertSafeName(name);
    if (flags & 0x0001) fail(`ZIP có file được đặt mật khẩu: "${name}". Hãy nén lại không mật khẩu.`);
    if (compressedSize === 0xffffffff || uncompressedSize === 0xffffffff) {
      fail('Không hỗ trợ ZIP64. Hãy nén lại thành file ZIP nhỏ hơn.');
    }
    // Symlink (Unix): mode nằm ở 16 bit cao của external attributes.
    const hostOs = versionMadeBy >> 8;
    const unixMode = externalAttrs >>> 16;
    if (hostOs === 3 && (unixMode & 0o170000) === 0o120000) {
      fail(`ZIP chứa liên kết tượng trưng (symlink) không an toàn: "${name}".`);
    }
    if (!isDir) {
      if (method !== 0 && method !== 8) fail(`Kiểu nén không được hỗ trợ ở "${name}".`);
      if (uncompressedSize > ZIP_LIMITS.maxEntryBytes) {
        fail(`"${name}" quá lớn sau khi giải nén (tối đa ${mb(ZIP_LIMITS.maxEntryBytes)}).`);
      }
      if (uncompressedSize > 1024 * 1024 && uncompressedSize > compressedSize * ZIP_LIMITS.maxCompressionRatio) {
        fail(`"${name}" có tỷ lệ nén bất thường – ZIP có thể không an toàn.`);
      }
    }
    entries.push({ name, compressedSize, uncompressedSize, isDir });
    p = next;
  }

  const total = entries.reduce((s, e) => s + e.uncompressedSize, 0);
  if (total > ZIP_LIMITS.maxTotalBytes) {
    fail(`Tổng dung lượng sau giải nén vượt ${mb(ZIP_LIMITS.maxTotalBytes)}.`);
  }
  const seen = new Set<string>();
  for (const e of entries) {
    if (seen.has(e.name)) fail(`ZIP có hai mục trùng tên: "${e.name}".`);
    seen.add(e.name);
  }
  return entries;
}

function assertSafeName(name: string): void {
  const bad = (why: string) => fail(`Tên file trong ZIP không an toàn (${why}): "${name}".`);
  if (name.length === 0) bad('tên rỗng');
  if (/[\u0000-\u001f\u007f]/.test(name)) bad('ký tự điều khiển');
  if (name.startsWith('/') || name.startsWith('\\')) bad('đường dẫn tuyệt đối');
  if (/^[a-zA-Z]:/.test(name)) bad('đường dẫn ổ đĩa');
  if (name.split(/[\\/]/).some((part) => part === '..')) bad('chứa ".."');
}

function mb(bytes: number): string {
  return `${Math.round(bytes / 1024 / 1024)} MB`;
}

/* ------------------------------------------------------------------ */
/* Ghép tên file với mã sản phẩm                                       */
/* ------------------------------------------------------------------ */

function baseNameOf(path: string): string {
  const parts = path.split(/[\\/]/);
  return parts[parts.length - 1] ?? '';
}

function isJunk(path: string, base: string): boolean {
  return base.startsWith('.') || path.split(/[\\/]/).some((p) => p === '__MACOSX');
}

function buildCodeIndex(codes: string[]): Map<string, string> {
  const map = new Map<string, string>();
  for (const raw of codes) {
    const code = String(raw ?? '').trim();
    if (!code) continue;
    const key = code.toLowerCase();
    const existing = map.get(key);
    if (existing !== undefined && existing !== code) {
      fail(`Mã sản phẩm "${existing}" và "${code}" chỉ khác chữ hoa/thường – không thể ghép ảnh chắc chắn.`);
    }
    map.set(key, code);
  }
  return map;
}

/** Trả về { code, index } nếu tên ảnh khớp đúng một mã; null nếu không khớp mã nào. */
function matchImage(stem: string, codeIndex: Map<string, string>): { code: string; index: number } | null {
  const key = stem.toLowerCase();
  const asCover = codeIndex.get(key);

  let asGallery: { code: string; index: number } | null = null;
  const m = GALLERY_SUFFIX.exec(key);
  if (m) {
    const code = codeIndex.get(m[1]!);
    const index = Number.parseInt(m[2]!, 10);
    if (code !== undefined && index >= 1) asGallery = { code, index };
  }

  if (asCover !== undefined && asGallery) {
    fail(
      `Tên ảnh "${stem}" vừa là ảnh đại diện của mã "${asCover}" vừa là ảnh thư viện của mã "${asGallery.code}". Hãy đổi tên cho rõ.`,
    );
  }
  if (asCover !== undefined) return { code: asCover, index: 0 };
  return asGallery;
}

function sniffMatches(bytes: Uint8Array, ext: string): boolean {
  const at = (i: number, ...vals: number[]) => vals.every((v, k) => bytes[i + k] === v);
  const ascii = (i: number, s: string) => at(i, ...Array.from(s, (c) => c.charCodeAt(0)));
  switch (ext) {
    case 'jpg':
    case 'jpeg':
      return at(0, 0xff, 0xd8, 0xff);
    case 'png':
      return at(0, 0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a);
    case 'gif':
      return ascii(0, 'GIF87a') || ascii(0, 'GIF89a');
    case 'webp':
      return ascii(0, 'RIFF') && ascii(8, 'WEBP');
    case 'avif':
      return ascii(4, 'ftyp') && (ascii(8, 'avif') || ascii(8, 'avis'));
    default:
      return false;
  }
}

/** Giải nén một mục, dừng ngay khi số byte thực tế vượt kích thước đã khai báo. */
function extractBounded(zip: JSZip, entry: CentralEntry): Promise<Uint8Array> {
  // JSZip chuẩn hoá tên khi mở (vd. "./a.jpg" → "a.jpg"); tìm lại theo tên gốc nếu cần.
  const file =
    zip.file(entry.name) ??
    Object.values(zip.files).find((f) => !f.dir && (f.unsafeOriginalName ?? f.name) === entry.name) ??
    null;
  if (!file) return Promise.reject(new Error(`Không đọc được "${entry.name}" trong ZIP.`));
  const limit = entry.uncompressedSize;

  return new Promise<Uint8Array>((resolve, reject) => {
    const chunks: Uint8Array[] = [];
    let size = 0;
    let settled = false;
    // internalStream có ở runtime (jszip/lib/zipObject.js) nhưng thiếu trong index.d.ts.
    const stream = (
      file as unknown as { internalStream(type: 'uint8array'): JSZip.JSZipStreamHelper<Uint8Array> }
    ).internalStream('uint8array');
    const stop = (err: Error) => {
      if (settled) return;
      settled = true;
      stream.pause();
      reject(err);
    };
    stream
      .on('data', (chunk: Uint8Array) => {
        if (settled) return;
        size += chunk.byteLength;
        if (size > limit) {
          stop(new Error(`"${entry.name}" lớn hơn kích thước khai báo – ZIP có thể không an toàn.`));
          return;
        }
        chunks.push(chunk);
      })
      .on('error', (err: Error) => stop(new Error(`Không giải nén được "${entry.name}": ${err.message}`)))
      .on('end', () => {
        if (settled) return;
        if (size !== limit) {
          stop(new Error(`"${entry.name}" không khớp kích thước khai báo – ZIP có thể bị hỏng.`));
          return;
        }
        settled = true;
        const out = new Uint8Array(size);
        let o = 0;
        for (const c of chunks) {
          out.set(c, o);
          o += c.byteLength;
        }
        resolve(out);
      })
      .resume();
  });
}

/* ------------------------------------------------------------------ */
/* API chính                                                           */
/* ------------------------------------------------------------------ */

export async function planZip(file: File, codes: string[]): Promise<ZipPlan> {
  if (!file || file.size === 0) fail('File ZIP trống.');
  if (file.size > ZIP_LIMITS.maxArchiveBytes) {
    fail(`File ZIP quá lớn (tối đa ${mb(ZIP_LIMITS.maxArchiveBytes)}).`);
  }
  const codeIndex = buildCodeIndex(codes);
  if (codeIndex.size === 0) fail('Chưa có mã sản phẩm nào để ghép ảnh.');

  const buf = new Uint8Array(await file.arrayBuffer());
  const entries = readCentralDirectory(buf);

  // Ghép tên trước khi giải nén để chỉ giải nén đúng những ảnh cần dùng.
  const matched: Omit<PlannedImage, 'bytes'>[] = [];
  const slots = new Map<string, string>();
  for (const entry of entries) {
    if (entry.isDir) continue;
    const base = baseNameOf(entry.name);
    if (isJunk(entry.name, base)) continue;
    const img = IMAGE_NAME.exec(base);
    if (!img) continue;
    const stem = img[1]!;
    const ext = img[2]!.toLowerCase();
    const hit = matchImage(stem, codeIndex);
    if (!hit) continue;

    const slotKey = `${hit.code}\u0000${hit.index}`;
    const clash = slots.get(slotKey);
    if (clash) {
      const what = hit.index === 0 ? 'ảnh đại diện' : `ảnh thư viện số ${hit.index}`;
      fail(`Mã "${hit.code}" có hai file cho ${what}: "${clash}" và "${entry.name}".`);
    }
    slots.set(slotKey, entry.name);
    matched.push({ code: hit.code, index: hit.index, entryName: entry.name, baseName: base, ext });
  }

  const perCode = new Map<string, number>();
  for (const m of matched) perCode.set(m.code, (perCode.get(m.code) ?? 0) + 1);
  for (const [code, n] of perCode) {
    if (n > ZIP_LIMITS.maxImagesPerCode) {
      fail(`Mã "${code}" có ${n} ảnh, vượt giới hạn ${ZIP_LIMITS.maxImagesPerCode}.`);
    }
  }

  // Thứ tự: theo thứ tự mã đã truyền vào, trong mỗi mã: đại diện trước, thư viện theo số.
  const order = new Map<string, number>();
  for (const code of codeIndex.values()) if (!order.has(code)) order.set(code, order.size);
  matched.sort((a, b) => order.get(a.code)! - order.get(b.code)! || a.index - b.index);

  let zip: JSZip;
  try {
    // checkCRC32 phải TẮT: nếu bật, JSZip giải nén toàn bộ mọi mục ngay lúc mở mà không giới hạn
    // kích thước (vượt qua extractBounded). Bù lại: kiểm tra kích thước thực + chữ ký ảnh bên dưới.
    zip = await JSZip.loadAsync(buf, { checkCRC32: false, createFolders: false });
  } catch (err) {
    if (/uncompressed data size mismatch/i.test((err as Error).message)) fail('Dữ liệu giải nén không khớp kích thước khai báo.');
    fail(`Không mở được file ZIP: ${(err as Error).message}`);
  }
  const byName = new Map(entries.map((e) => [e.name, e]));
  const images: PlannedImage[] = [];
  for (const m of matched) {
    const bytes = await extractBounded(zip, byName.get(m.entryName)!);
    if (!sniffMatches(bytes, m.ext)) {
      fail(`"${m.entryName}" không phải ảnh ${m.ext.toUpperCase()} hợp lệ.`);
    }
    images.push({ ...m, bytes });
  }

  const foundCodes = [...order.keys()].filter((c) => perCode.has(c));

  return {
    count: images.length,
    codes: foundCodes,
    upload: async (onProgress) => {
      const result: Record<string, string[]> = Object.create(null);
      const total = images.length;
      onProgress(0, total);
      for (let i = 0; i < total; i++) {
        const img = images[i]!;
        const saved = await uploadOne(img);
        (result[img.code] ??= []).push(saved);
        onProgress(i + 1, total);
      }
      return result;
    },
  };
}

async function uploadOne(img: PlannedImage): Promise<string> {
  const type = MIME_BY_EXT[img.ext] ?? 'application/octet-stream';
  const blob = new File([img.bytes as BlobPart], img.baseName, { type });
  const alt = img.index === 0 ? img.code : `${img.code} – ảnh ${img.index}`;

  const form = new FormData();
  form.append('file', blob, img.baseName);
  form.append('_payload', JSON.stringify({ alt }));

  let res: Response;
  try {
    res = await fetch(UPLOAD_URL, {
      method: 'POST',
      body: form,
      credentials: 'same-origin',
      headers: { Accept: 'application/json' },
    });
  } catch {
    throw new Error(`Không kết nối được máy chủ khi tải "${img.baseName}".`);
  }

  let json: unknown = null;
  try {
    json = await res.json();
  } catch {
    // giữ json = null
  }
  if (!res.ok) {
    const msg = (json as { errors?: { message?: string }[] } | null)?.errors?.[0]?.message;
    throw new Error(`Tải "${img.baseName}" thất bại (${res.status})${msg ? `: ${msg}` : ''}.`);
  }
  const filename = (json as { doc?: { filename?: unknown } } | null)?.doc?.filename;
  if (typeof filename !== 'string' || !filename) {
    throw new Error(`Máy chủ không trả về tên file đã lưu cho "${img.baseName}".`);
  }
  return filename;
}
