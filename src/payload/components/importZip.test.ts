import JSZip from 'jszip';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { planZip, ZIP_LIMITS } from './importZip';

const JPG = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 1, 2, 3, 4]);
const PNG = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 9, 9]);

async function zipOf(files: Record<string, Uint8Array | string>, opts: JSZip.JSZipFileOptions = {}): Promise<Uint8Array> {
  const zip = new JSZip();
  for (const [name, data] of Object.entries(files)) zip.file(name, data, { createFolders: false, ...opts });
  return zip.generateAsync({ type: 'uint8array', compression: 'DEFLATE' });
}

function asFile(bytes: Uint8Array, name = 'anh.zip'): File {
  return new File([bytes as BlobPart], name, { type: 'application/zip' });
}

/** Vị trí các header central directory (để sửa byte giả lập ZIP độc hại). */
function centralOffsets(buf: Uint8Array): number[] {
  const v = new DataView(buf.buffer, buf.byteOffset, buf.byteLength);
  const out: number[] = [];
  for (let i = 0; i + 4 <= buf.length; i++) if (v.getUint32(i, true) === 0x02014b50) out.push(i);
  return out;
}

function mockUpload() {
  let n = 0;
  const fetchMock = vi.fn(async (_url: string, init: RequestInit) => {
    const form = init.body as FormData;
    const file = form.get('file') as File;
    n++;
    return new Response(JSON.stringify({ doc: { id: n, filename: `saved-${file.name.toLowerCase()}` } }), {
      status: 201,
      headers: { 'content-type': 'application/json' },
    });
  });
  vi.stubGlobal('fetch', fetchMock);
  return fetchMock;
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('planZip – ghép ảnh theo mã', () => {
  it('ghép ảnh đại diện + thư viện không phân biệt hoa thường và sắp xếp đúng thứ tự', async () => {
    const buf = await zipOf({
      'anh/sp001_10.JPG': JPG,
      'anh/SP001_2.png': PNG,
      'SP001.jpg': JPG,
      'Sp001_1.jpeg': JPG,
      'SP002.png': PNG,
      'README.txt': 'bỏ qua',
    });
    const plan = await planZip(asFile(buf), ['SP002', 'SP001']);
    expect(plan.count).toBe(5);
    expect(plan.codes).toEqual(['SP002', 'SP001']);

    const fetchMock = mockUpload();
    const progress: [number, number][] = [];
    const result = await plan.upload((d, t) => progress.push([d, t]));

    expect(result).toEqual({
      SP002: ['saved-sp002.png'],
      SP001: ['saved-sp001.jpg', 'saved-sp001_1.jpeg', 'saved-sp001_2.png', 'saved-sp001_10.jpg'],
    });
    expect(progress[0]).toEqual([0, 5]);
    expect(progress.at(-1)).toEqual([5, 5]);
    expect(fetchMock).toHaveBeenCalledTimes(5);
  });

  it('không gán nhầm khi tên chỉ khớp một phần mã', async () => {
    const buf = await zipOf({ 'SP0010.jpg': JPG, 'SP001X_1.jpg': JPG, 'xSP001.jpg': JPG, 'SP001_.jpg': JPG, 'SP001_0.jpg': JPG });
    const plan = await planZip(asFile(buf), ['SP001']);
    expect(plan.count).toBe(0);
    expect(plan.codes).toEqual([]);
  });

  it('giữ đúng mã như danh sách truyền vào khi tên file khác hoa thường', async () => {
    const buf = await zipOf({ 'ghe-a1.JPG': JPG });
    const plan = await planZip(asFile(buf), ['GHE-A1']);
    mockUpload();
    expect(await plan.upload(() => {})).toEqual({ 'GHE-A1': ['saved-ghe-a1.jpg'] });
  });

  it('bỏ qua file rác của macOS và file không phải ảnh', async () => {
    const buf = await zipOf({ '__MACOSX/._SP001.jpg': 'x', '.DS_Store': 'x', 'SP001.pdf': 'x', 'SP001.jpg': JPG });
    const plan = await planZip(asFile(buf), ['SP001']);
    expect(plan.count).toBe(1);
  });

  it('báo lỗi khi một vị trí ảnh có hai file', async () => {
    const buf = await zipOf({ 'SP001.jpg': JPG, 'a/sp001.png': PNG });
    await expect(planZip(asFile(buf), ['SP001'])).rejects.toThrow(/hai file cho ảnh đại diện/);
    const buf2 = await zipOf({ 'SP001_1.jpg': JPG, 'SP001_01.jpg': JPG });
    await expect(planZip(asFile(buf2), ['SP001'])).rejects.toThrow(/ảnh thư viện số 1/);
  });

  it('báo lỗi khi tên ảnh mơ hồ giữa hai mã', async () => {
    const buf = await zipOf({ 'SP001_1.jpg': JPG });
    await expect(planZip(asFile(buf), ['SP001', 'SP001_1'])).rejects.toThrow(/vừa là ảnh đại diện/);
  });

  it('báo lỗi khi danh sách mã trùng nhau chỉ khác hoa thường', async () => {
    const buf = await zipOf({ 'SP001.jpg': JPG });
    await expect(planZip(asFile(buf), ['SP001', 'sp001'])).rejects.toThrow(/chữ hoa\/thường/);
  });

  it('từ chối file có đuôi ảnh nhưng nội dung không phải ảnh', async () => {
    const buf = await zipOf({ 'SP001.jpg': '<script>alert(1)</script>' });
    await expect(planZip(asFile(buf), ['SP001'])).rejects.toThrow(/không phải ảnh JPG/);
  });
});

describe('planZip – bảo mật ZIP', () => {
  it('từ chối đường dẫn ".."', async () => {
    const buf = await zipOf({ 'anh/xx/SP001.jpg': JPG });
    // Đổi "anh/xx" (6 byte) thành "../.." ở cả local header và central directory.
    const target = new TextEncoder().encode('anh/xx');
    const repl = new TextEncoder().encode('../../');
    for (let i = 0; i + target.length <= buf.length; i++) {
      if (target.every((b, k) => buf[i + k] === b)) buf.set(repl, i);
    }
    await expect(planZip(asFile(buf), ['SP001'])).rejects.toThrow(/không an toàn/);
  });

  it('từ chối đường dẫn tuyệt đối', async () => {
    const buf = await zipOf({ 'xSP001.jpg': JPG });
    for (const off of centralOffsets(buf)) buf[off + 46] = '/'.charCodeAt(0);
    await expect(planZip(asFile(buf), ['SP001'])).rejects.toThrow(/đường dẫn tuyệt đối/);
  });

  it('từ chối symlink', async () => {
    const zip = new JSZip();
    zip.file('SP001.jpg', '/etc/passwd', { unixPermissions: 0o120777 });
    const buf = await zip.generateAsync({ type: 'uint8array', platform: 'UNIX' });
    await expect(planZip(asFile(buf), ['SP001'])).rejects.toThrow(/symlink/);
  });

  it('từ chối file mã hoá', async () => {
    const buf = await zipOf({ 'SP001.jpg': JPG });
    for (const off of centralOffsets(buf)) buf[off + 8] = buf[off + 8]! | 0x01;
    await expect(planZip(asFile(buf), ['SP001'])).rejects.toThrow(/mật khẩu/);
  });

  it('từ chối zip bomb dựa trên kích thước khai báo, trước khi giải nén', async () => {
    const big = new Uint8Array(ZIP_LIMITS.maxEntryBytes + 1);
    big.set(JPG);
    const buf = await zipOf({ 'SP001.jpg': big });
    const spy = vi.spyOn(JSZip, 'loadAsync');
    await expect(planZip(asFile(buf), ['SP001'])).rejects.toThrow(/quá lớn/);
    expect(spy).not.toHaveBeenCalled();
    spy.mockRestore();
  });

  it('từ chối tỷ lệ nén bất thường', async () => {
    const big = new Uint8Array(5 * 1024 * 1024);
    big.set(JPG);
    const buf = await zipOf({ 'SP001.jpg': big });
    await expect(planZip(asFile(buf), ['SP001'])).rejects.toThrow(/tỷ lệ nén/);
  });

  it('dừng giải nén khi dữ liệu thật lớn hơn kích thước khai báo', async () => {
    const data = new Uint8Array(4000);
    data.set(JPG);
    for (let i = JPG.length; i < data.length; i++) data[i] = (i * 7919) % 251;
    const buf = await zipOf({ 'SP001.jpg': data });
    // Khai báo nhỏ hơn thực tế ở central directory.
    for (const off of centralOffsets(buf)) new DataView(buf.buffer).setUint32(off + 24, 100, true);
    await expect(planZip(asFile(buf), ['SP001'])).rejects.toThrow(/(?:lớn hơn|không khớp) kích thước khai báo/);
  });

  it('từ chối quá nhiều mục', async () => {
    const files: Record<string, string> = {};
    for (let i = 0; i <= ZIP_LIMITS.maxEntries; i++) files[`f${i}.txt`] = '';
    const buf = await zipOf(files);
    await expect(planZip(asFile(buf), ['SP001'])).rejects.toThrow(/vượt giới hạn/);
  });

  it('từ chối file không phải ZIP', async () => {
    await expect(planZip(asFile(new TextEncoder().encode('not a zip at all, just text')), ['SP001'])).rejects.toThrow(
      /không hợp lệ/,
    );
  });
});

describe('planZip – tải lên', () => {
  it('gửi multipart đúng định dạng Payload tới /api/media cùng origin', async () => {
    const buf = await zipOf({ 'SP001.jpg': JPG, 'SP001_1.png': PNG });
    const plan = await planZip(asFile(buf), ['SP001']);
    const fetchMock = mockUpload();
    await plan.upload(() => {});

    const [url, init] = fetchMock.mock.calls[1]!;
    expect(url).toBe('/api/media');
    expect(init.method).toBe('POST');
    expect(init.credentials).toBe('same-origin');
    const form = init.body as FormData;
    const file = form.get('file') as File;
    expect(file.name).toBe('SP001_1.png');
    expect(file.type).toBe('image/png');
    expect(new Uint8Array(await file.arrayBuffer())).toEqual(PNG);
    expect(JSON.parse(form.get('_payload') as string)).toEqual({ alt: 'SP001 – ảnh 1' });
  });

  it('báo lỗi tiếng Việt khi máy chủ từ chối', async () => {
    const buf = await zipOf({ 'SP001.jpg': JPG });
    const plan = await planZip(asFile(buf), ['SP001']);
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => new Response(JSON.stringify({ errors: [{ message: 'Forbidden' }] }), { status: 403 })),
    );
    await expect(plan.upload(() => {})).rejects.toThrow('Tải "SP001.jpg" thất bại (403): Forbidden.');
  });

  it('báo lỗi khi phản hồi thiếu tên file đã lưu', async () => {
    const buf = await zipOf({ 'SP001.jpg': JPG });
    const plan = await planZip(asFile(buf), ['SP001']);
    vi.stubGlobal('fetch', vi.fn(async () => new Response(JSON.stringify({ doc: {} }), { status: 201 })));
    await expect(plan.upload(() => {})).rejects.toThrow(/không trả về tên file/);
  });
});
