/* eslint-disable @typescript-eslint/no-explicit-any */
// Import sản phẩm từ file Excel (.xlsx) theo cấu trúc mẫu cố định.
// - buildTemplate(): sinh file mẫu (sheet SanPham + HuongDan + DanhMuc).
// - runProductImport(): đọc file, kiểm tra từng dòng, tạo/cập nhật sản phẩm theo "Mã sản phẩm".
import type ExcelJS from 'exceljs';

// exceljs nặng (~350 ms để nạp): chỉ tải khi thật sự đọc / tạo file Excel, không nạp lúc khởi động mọi API admin.
const loadExcel = async () => (await import('exceljs')).default;
import type { Payload, TypedUser } from 'payload';
import { slug as toSlug } from '../../data/site';
import { COLORS, MATERIALS, type FacetOption } from '../../lib/catalog/facets';

export const SHEET_NAME = 'SanPham';
export const MAX_ROWS = 2000;

type ColumnKey =
  | 'code'
  | 'name'
  | 'nameEn'
  | 'price'
  | 'salePrice'
  | 'material'
  | 'materials'
  | 'colors'
  | 'lengthCm'
  | 'widthCm'
  | 'heightCm'
  | 'shortDescription'
  | 'categories'
  | 'collections'
  | 'availability'
  | 'featured'
  | 'sortOrder'
  | 'specs'
  | 'images'
  | 'videoUrl';

type Column = { key: ColumnKey; header: string; width: number; required?: boolean; note: string; example: string };

// Thứ tự cột của file mẫu. Khi đọc, cột được nhận theo TIÊU ĐỀ (không phụ thuộc thứ tự).
export const COLUMNS: Column[] = [
  { key: 'code', header: 'Mã sản phẩm', width: 16, required: true, note: 'Bắt buộc, duy nhất. Trùng mã đã có = cập nhật sản phẩm đó.', example: 'C815C' },
  { key: 'name', header: 'Tên sản phẩm', width: 32, required: true, note: 'Bắt buộc khi tạo mới (tiếng Việt).', example: 'Ghế ăn gỗ sồi' },
  { key: 'nameEn', header: 'Tên tiếng Anh', width: 26, note: 'Không bắt buộc.', example: 'Oak dining chair' },
  { key: 'price', header: 'Giá (VNĐ)', width: 16, note: 'Số, VD 12500000 hoặc 12.500.000. Trống khi tạo mới = "Liên hệ".', example: '12500000' },
  { key: 'salePrice', header: 'Giá khuyến mãi (VNĐ)', width: 18, note: 'Số, không bắt buộc.', example: '' },
  { key: 'material', header: 'Chất liệu', width: 20, note: 'Không bắt buộc.', example: 'Gỗ sồi tự nhiên' },
  { key: 'materials', header: 'Nhóm chất liệu (bộ lọc)', width: 24, note: 'Giá trị trong cột "Nhóm chất liệu" của sheet DanhMuc, cách nhau dấu phẩy. Dùng cho bộ lọc trên web.', example: 'Gỗ sồi, Vải bọc' },
  { key: 'colors', header: 'Nhóm màu (bộ lọc)', width: 22, note: 'Giá trị trong cột "Nhóm màu" của sheet DanhMuc, cách nhau dấu phẩy.', example: 'Màu gỗ tự nhiên' },
  { key: 'lengthCm', header: 'Dài (cm)', width: 10, note: 'Số (cm). Dùng cho bộ lọc kích thước.', example: '45' },
  { key: 'widthCm', header: 'Rộng (cm)', width: 10, note: 'Số (cm), chiều rộng / sâu.', example: '52' },
  { key: 'heightCm', header: 'Cao (cm)', width: 10, note: 'Số (cm).', example: '80' },
  { key: 'shortDescription', header: 'Mô tả ngắn', width: 40, note: 'Không bắt buộc.', example: 'Ghế ăn tựa lưng cong, đệm vải.' },
  { key: 'categories', header: 'Danh mục', width: 22, note: 'Slug hoặc tên danh mục ĐÃ CÓ (xem sheet DanhMuc). Nhiều giá trị cách nhau dấu phẩy.', example: 'phong-an' },
  { key: 'collections', header: 'Bộ sưu tập', width: 22, note: 'Slug hoặc tên bộ sưu tập đã có, cách nhau dấu phẩy.', example: '' },
  { key: 'availability', header: 'Tình trạng', width: 20, note: 'Có sẵn | Mới về | Đặt làm. Trống khi tạo mới = Có sẵn.', example: 'Có sẵn' },
  { key: 'featured', header: 'Nổi bật', width: 10, note: 'Có / Không.', example: 'Không' },
  { key: 'sortOrder', header: 'Thứ tự', width: 10, note: 'Số nguyên, nhỏ hiện trước.', example: '10' },
  { key: 'specs', header: 'Thông số', width: 40, note: 'Dạng "Tên: Giá trị", mỗi thông số cách nhau dấu ; hoặc xuống dòng.', example: 'Kích thước: 45 x 52 x 80 cm; Hoàn thiện: Sơn PU' },
  { key: 'images', header: 'Ảnh', width: 30, note: 'Tên file ảnh đã có trong Thư viện media, cách nhau dấu phẩy. Ảnh đầu = ảnh đại diện, còn lại = bộ ảnh.', example: 'ghe-an-1.webp, ghe-an-2.webp' },
  { key: 'videoUrl', header: 'Link video YouTube', width: 30, note: 'Không bắt buộc.', example: '' },
];

const AVAILABILITY: Record<string, string> = {
  'in-stock': 'in-stock',
  'co san': 'in-stock',
  'co san tai showroom': 'in-stock',
  new: 'new',
  'moi ve': 'new',
  moi: 'new',
  'made-to-order': 'made-to-order',
  'dat lam': 'made-to-order',
  'nhan dat lam': 'made-to-order',
};
const YES = new Set(['co', 'x', 'yes', 'true', '1', 'y']);
const NO = new Set(['khong', 'no', 'false', '0', 'n']);

// Chuẩn hoá để so khớp: bỏ dấu, chữ thường, bỏ dấu *, gộp khoảng trắng.
export const norm = (s: string) =>
  s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/đ/g, 'd')
    .replace(/\*/g, '')
    .replace(/\s+/g, ' ')
    .trim();

const HEADER_TO_KEY = new Map<string, ColumnKey>();
for (const c of COLUMNS) {
  HEADER_TO_KEY.set(norm(c.header), c.key);
  HEADER_TO_KEY.set(norm(c.key), c.key);
}

// ---------- File mẫu ----------

export async function buildTemplate(payload: Payload): Promise<Buffer> {
  const wb = new (await loadExcel()).Workbook();
  wb.creator = "Linh's Furniture Admin";
  wb.created = new Date();

  const ws = wb.addWorksheet(SHEET_NAME, { views: [{ state: 'frozen', ySplit: 1 }] });
  ws.columns = COLUMNS.map((c) => ({ header: c.required ? `${c.header} *` : c.header, key: c.key, width: c.width }));
  const head = ws.getRow(1);
  head.font = { bold: true, color: { argb: 'FFFFFFFF' } };
  head.alignment = { vertical: 'middle', wrapText: true };
  head.height = 30;
  COLUMNS.forEach((c, i) => {
    const cell = head.getCell(i + 1);
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: c.required ? 'FF9A3412' : 'FF44403C' } };
    cell.note = c.note;
  });
  // Ô chọn sẵn cho Tình trạng / Nổi bật (500 dòng đầu); cột giá / thứ tự định dạng số.
  const colOf = (k: ColumnKey) => COLUMNS.findIndex((c) => c.key === k) + 1;
  for (let r = 2; r <= 501; r++) {
    ws.getCell(r, colOf('availability')).dataValidation = {
      type: 'list',
      allowBlank: true,
      formulae: ['"Có sẵn,Mới về,Đặt làm"'],
    };
    ws.getCell(r, colOf('featured')).dataValidation = { type: 'list', allowBlank: true, formulae: ['"Có,Không"'] };
    ws.getCell(r, colOf('code')).numFmt = '@';
  }
  ws.getColumn(colOf('price')).numFmt = '#,##0';
  ws.getColumn(colOf('salePrice')).numFmt = '#,##0';

  // Hướng dẫn + dòng ví dụ (không nằm trong sheet SanPham để tránh import nhầm).
  const guide = wb.addWorksheet('HuongDan');
  guide.columns = [
    { header: 'Cột', key: 'header', width: 24 },
    { header: 'Bắt buộc', key: 'required', width: 10 },
    { header: 'Cách điền', key: 'note', width: 80 },
    { header: 'Ví dụ', key: 'example', width: 40 },
  ];
  guide.getRow(1).font = { bold: true };
  for (const c of COLUMNS) guide.addRow({ header: c.header, required: c.required ? 'Có' : '', note: c.note, example: c.example });
  guide.addRow({});
  const tips = [
    'Điền dữ liệu vào sheet "SanPham", bắt đầu từ dòng 2. Không đổi tên tiêu đề cột (có thể xoá cột không dùng).',
    'Khi CẬP NHẬT sản phẩm đã có: ô để trống = giữ nguyên giá trị cũ.',
    'Danh mục / bộ sưu tập / ảnh phải tồn tại sẵn trong hệ thống; dòng nào sai sẽ bị bỏ qua và báo lỗi theo số dòng.',
    'Nên chọn "Chỉ kiểm tra" khi tạo đợt import để xem trước lỗi, sau đó import thật.',
  ];
  for (const t of tips) guide.addRow({ header: '•', note: t });
  guide.getColumn('note').alignment = { wrapText: true, vertical: 'top' };

  // Danh sách giá trị hợp lệ hiện có.
  const ref = wb.addWorksheet('DanhMuc');
  ref.columns = [
    { header: 'Danh mục (slug)', key: 'catSlug', width: 26 },
    { header: 'Tên danh mục', key: 'catTitle', width: 30 },
    { header: '', key: 'gap', width: 4 },
    { header: 'Bộ sưu tập (slug)', key: 'colSlug', width: 26 },
    { header: 'Tên bộ sưu tập', key: 'colTitle', width: 30 },
    { header: '', key: 'gap2', width: 4 },
    { header: 'Tình trạng', key: 'avail', width: 16 },
    { header: '', key: 'gap3', width: 4 },
    { header: 'Nhóm chất liệu', key: 'mat', width: 24 },
    { header: 'Nhóm màu', key: 'color', width: 22 },
  ];
  ref.getRow(1).font = { bold: true };
  const [cats, cols] = await Promise.all([
    payload.find({ collection: 'categories', pagination: false, depth: 0, locale: 'vi', overrideAccess: true, sort: 'title' }),
    payload.find({ collection: 'product-collections', pagination: false, depth: 0, locale: 'vi', overrideAccess: true, sort: 'title' }),
  ]);
  const avail = ['Có sẵn', 'Mới về', 'Đặt làm'];
  const n = Math.max(cats.docs.length, cols.docs.length, avail.length, MATERIALS.length, COLORS.length);
  for (let i = 0; i < n; i++) {
    const c: any = cats.docs[i];
    const p: any = cols.docs[i];
    ref.addRow({ catSlug: c?.slug, catTitle: c?.title, colSlug: p?.slug, colTitle: p?.title, avail: avail[i], mat: MATERIALS[i]?.vi, color: COLORS[i]?.vi });
  }

  const out = await wb.xlsx.writeBuffer();
  return Buffer.from(out as ArrayBuffer);
}

// ---------- Đọc file ----------

type RawRow = { row: number; values: Partial<Record<ColumnKey, string>> };

function cellText(v: ExcelJS.CellValue): string {
  if (v == null) return '';
  if (typeof v === 'string') return v.trim();
  if (typeof v === 'number' || typeof v === 'boolean') return String(v);
  if (v instanceof Date) return v.toISOString();
  if (typeof v === 'object') {
    const o = v as any;
    if (Array.isArray(o.richText)) return o.richText.map((t: any) => t.text).join('').trim();
    if ('result' in o) return cellText(o.result);
    if ('text' in o) return cellText(o.text);
    if ('hyperlink' in o) return String(o.hyperlink);
    if ('error' in o) return '';
  }
  return String(v).trim();
}

export async function readRows(buffer: Buffer): Promise<RawRow[]> {
  const wb = new (await loadExcel()).Workbook();
  try {
    await wb.xlsx.load(buffer as any);
  } catch {
    throw new Error('Không đọc được file. Hãy dùng file Excel định dạng .xlsx (tải file mẫu để làm theo).');
  }
  const ws = wb.getWorksheet(SHEET_NAME) ?? wb.worksheets[0];
  if (!ws) throw new Error('File không có sheet nào.');

  // Tìm dòng tiêu đề trong 5 dòng đầu (dòng có cột "Mã sản phẩm").
  let headerRow = 0;
  const colKey = new Map<number, ColumnKey>();
  for (let r = 1; r <= Math.min(5, ws.rowCount); r++) {
    const map = new Map<number, ColumnKey>();
    ws.getRow(r).eachCell((cell, col) => {
      const key = HEADER_TO_KEY.get(norm(cellText(cell.value)));
      if (key) map.set(col, key);
    });
    if ([...map.values()].includes('code')) {
      headerRow = r;
      map.forEach((k, c) => colKey.set(c, k));
      break;
    }
  }
  if (!headerRow) {
    throw new Error(`Không tìm thấy dòng tiêu đề có cột "Mã sản phẩm" trong sheet "${ws.name}". Hãy dùng đúng file mẫu.`);
  }

  const rows: RawRow[] = [];
  for (let r = headerRow + 1; r <= ws.rowCount; r++) {
    const values: Partial<Record<ColumnKey, string>> = {};
    let any = false;
    colKey.forEach((key, col) => {
      const t = cellText(ws.getRow(r).getCell(col).value);
      if (t) {
        values[key] = t;
        any = true;
      }
    });
    if (any) rows.push({ row: r, values });
  }
  if (rows.length > MAX_ROWS) throw new Error(`File có ${rows.length} dòng, tối đa ${MAX_ROWS} dòng mỗi đợt. Hãy chia nhỏ file.`);
  return rows;
}

// ---------- Import ----------

export type ImportMode = 'upsert' | 'create' | 'update';
export type ImportOptions = {
  mode: ImportMode;
  publish: boolean;
  dryRun: boolean;
  user?: TypedUser | null;
};
type RowAction = 'created' | 'updated' | 'skipped' | 'failed' | 'would-create' | 'would-update';
export type RowResult = { row: number; code: string; action: RowAction; id?: number | string; message?: string };
export type ImportResult = {
  status: 'success' | 'partial' | 'failed' | 'checked';
  totalRows: number;
  created: number;
  updated: number;
  skipped: number;
  failed: number;
  errors: { row: number; code?: string; message: string }[];
  details: RowResult[];
};

const splitList = (s?: string) =>
  (s ?? '')
    .split(/[,;\n]/)
    .map((x) => x.trim())
    .filter(Boolean);

function parseMoney(s: string | undefined, label: string): number | undefined {
  if (!s) return undefined;
  const digits = s.replace(/[^\d]/g, '');
  // Excel có thể trả "12500000.0" → bỏ phần thập phân .0
  const n = /^\d+(\.0+)?$/.test(s.trim()) ? Math.round(Number(s.trim())) : Number(digits);
  if (!digits || !Number.isFinite(n)) throw new Error(`${label} "${s}" không phải số.`);
  return n;
}

function parseSpecs(s?: string) {
  if (!s) return undefined;
  return s
    .split(/[;\n]/)
    .map((x) => x.trim())
    .filter(Boolean)
    .map((part) => {
      const i = part.indexOf(':');
      if (i <= 0 || !part.slice(i + 1).trim()) throw new Error(`Thông số "${part}" phải có dạng "Tên: Giá trị".`);
      return { label: part.slice(0, i).trim(), value: part.slice(i + 1).trim() };
    });
}

/** Nhóm chất liệu / màu: nhận nhãn tiếng Việt, tiếng Anh hoặc mã (go-soi), không phân biệt dấu. */
function parseFacets(s: string | undefined, options: readonly FacetOption[], label: string): string[] | undefined {
  if (!s) return undefined;
  return [
    ...new Set(
      splitList(s).map((x) => {
        const k = norm(x);
        const o = options.find((opt) => norm(opt.vi) === k || norm(opt.en) === k || opt.value === k.replace(/\s+/g, '-'));
        if (!o) throw new Error(`${label} "${x}" không hợp lệ (xem sheet DanhMuc).`);
        return o.value;
      }),
    ),
  ];
}

function parseCm(s: string | undefined, label: string): number | undefined {
  if (!s) return undefined;
  const n = Number(s.replace(/cm$/i, '').replace(',', '.').trim());
  if (!Number.isFinite(n) || n < 0) throw new Error(`${label} "${s}" không phải số cm hợp lệ.`);
  return Math.round(n);
}

const errMessage = (e: unknown): string => {
  const err = e as any;
  const fieldErrors: any[] = err?.data?.errors ?? [];
  if (fieldErrors.length) return fieldErrors.map((f) => `${f.label ?? f.path}: ${f.message}`).join('; ');
  return err?.message ? String(err.message) : String(e);
};

export async function runProductImport(payload: Payload, buffer: Buffer, opts: ImportOptions): Promise<ImportResult> {
  const result: ImportResult = { status: 'success', totalRows: 0, created: 0, updated: 0, skipped: 0, failed: 0, errors: [], details: [] };

  let rows: RawRow[];
  try {
    rows = await readRows(buffer);
  } catch (e) {
    result.status = 'failed';
    result.errors.push({ row: 0, message: errMessage(e) });
    return result;
  }
  result.totalRows = rows.length;
  if (!rows.length) {
    result.status = 'failed';
    result.errors.push({ row: 0, message: 'Sheet không có dòng dữ liệu nào.' });
    return result;
  }

  // Tra cứu sẵn danh mục, bộ sưu tập, sản phẩm đã có (cả trong thùng rác), ảnh.
  const base = { pagination: false, depth: 0, overrideAccess: true, locale: 'vi' } as const;
  const codes = [...new Set(rows.map((r) => r.values.code).filter(Boolean) as string[])];
  const imageNames = [...new Set(rows.flatMap((r) => splitList(r.values.images)))];
  const [cats, cols, existing, media] = await Promise.all([
    payload.find({ ...base, collection: 'categories' }),
    payload.find({ ...base, collection: 'product-collections' }),
    codes.length
      ? payload.find({ ...base, collection: 'products', trash: true, draft: true, where: { code: { in: codes } } })
      : Promise.resolve({ docs: [] as any[] }),
    imageNames.length
      ? payload.find({ ...base, collection: 'media', where: { filename: { in: imageNames } } })
      : Promise.resolve({ docs: [] as any[] }),
  ]);
  const lookup = (docs: any[]) => {
    const m = new Map<string, number | string>();
    for (const d of docs) {
      if (d.slug) m.set(norm(d.slug), d.id);
      if (typeof d.title === 'string') m.set(norm(d.title), d.id);
    }
    return m;
  };
  const catMap = lookup(cats.docs);
  const colMap = lookup(cols.docs);
  const productByCode = new Map<string, any>(existing.docs.map((d: any) => [String(d.code).toLowerCase(), d]));
  const mediaByName = new Map<string, number | string>(media.docs.map((d: any) => [String(d.filename).toLowerCase(), d.id]));

  const seen = new Set<string>();
  const usedSlugs = new Set<string>();

  for (const { row, values: v } of rows) {
    const code = (v.code ?? '').trim();
    const fail = (message: string) => {
      result.failed++;
      result.errors.push({ row, code, message });
      result.details.push({ row, code, action: 'failed', message });
    };
    const skip = (message: string) => {
      result.skipped++;
      result.details.push({ row, code, action: 'skipped', message });
    };

    try {
      if (!code) throw new Error('Thiếu "Mã sản phẩm".');
      const key = code.toLowerCase();
      if (seen.has(key)) throw new Error(`Mã "${code}" bị lặp trong file (đã có ở dòng trước).`);
      seen.add(key);

      const found = productByCode.get(key);
      if (found?.deletedAt) throw new Error(`Mã "${code}" đang nằm trong thùng rác. Khôi phục hoặc xoá hẳn sản phẩm đó trước.`);
      if (found && opts.mode === 'create') {
        skip('Mã đã tồn tại (chế độ chỉ tạo mới).');
        continue;
      }
      if (!found && opts.mode === 'update') {
        skip('Mã chưa có (chế độ chỉ cập nhật).');
        continue;
      }
      if (!found && !v.name) throw new Error('Thiếu "Tên sản phẩm" (bắt buộc khi tạo mới).');

      // Dựng dữ liệu – ô trống thì không gửi (giữ nguyên khi cập nhật).
      const data: Record<string, unknown> = { code };
      if (v.name) data.name = v.name;
      const price = parseMoney(v.price, 'Giá');
      if (price !== undefined) data.price = price;
      const salePrice = parseMoney(v.salePrice, 'Giá khuyến mãi');
      if (salePrice !== undefined) data.salePrice = salePrice;
      const finalPrice = price ?? found?.price;
      if (salePrice !== undefined && typeof finalPrice === 'number' && salePrice > finalPrice) {
        throw new Error('Giá khuyến mãi lớn hơn giá gốc.');
      }
      if (v.material) data.material = v.material;
      const materials = parseFacets(v.materials, MATERIALS, 'Nhóm chất liệu');
      if (materials) data.materials = materials;
      const colors = parseFacets(v.colors, COLORS, 'Nhóm màu');
      if (colors) data.colors = colors;
      for (const [k, lbl] of [['lengthCm', 'Dài'], ['widthCm', 'Rộng'], ['heightCm', 'Cao']] as const) {
        const cm = parseCm(v[k], lbl);
        if (cm !== undefined) data[k] = cm;
      }
      if (v.shortDescription) data.shortDescription = v.shortDescription;
      if (v.videoUrl) data.videoUrl = v.videoUrl;
      if (v.availability) {
        const a = AVAILABILITY[norm(v.availability)];
        if (!a) throw new Error(`Tình trạng "${v.availability}" không hợp lệ (Có sẵn | Mới về | Đặt làm).`);
        data.availability = a;
      }
      if (v.featured) {
        const f = norm(v.featured);
        if (YES.has(f)) data.featured = true;
        else if (NO.has(f)) data.featured = false;
        else throw new Error(`Nổi bật "${v.featured}" không hợp lệ (Có / Không).`);
      }
      if (v.sortOrder) {
        const n = Number(v.sortOrder.replace(',', '.'));
        if (!Number.isFinite(n)) throw new Error(`Thứ tự "${v.sortOrder}" không phải số.`);
        data.sortOrder = Math.round(n);
      }
      const resolve = (list: string[], map: Map<string, number | string>, label: string) =>
        list.map((x) => {
          const id = map.get(norm(x));
          if (id == null) throw new Error(`${label} "${x}" không tồn tại.`);
          return id;
        });
      if (v.categories) data.categories = resolve(splitList(v.categories), catMap, 'Danh mục');
      if (v.collections) data.collections = resolve(splitList(v.collections), colMap, 'Bộ sưu tập');
      if (v.images) {
        const ids = splitList(v.images).map((name) => {
          const id = mediaByName.get(name.toLowerCase());
          if (id == null) throw new Error(`Ảnh "${name}" không có trong Thư viện media.`);
          return id;
        });
        data.featuredImage = ids[0];
        data.gallery = ids.slice(1);
      }
      const specs = parseSpecs(v.specs);
      if (specs) data.specs = specs;

      // Slug: giữ slug cũ khi cập nhật; tạo mới thì sinh từ tên, trùng thì thêm mã.
      if (found) {
        data.slug = found.slug;
      } else {
        let s = toSlug(v.name!);
        const taken = usedSlugs.has(s) || (await payload.count({ collection: 'products', trash: true, overrideAccess: true, where: { slug: { equals: s } } })).totalDocs > 0;
        if (taken) s = toSlug(`${v.name}-${code}`);
        usedSlugs.add(s);
        data.slug = s;
      }

      if (opts.dryRun) {
        result.details.push({ row, code, action: found ? 'would-update' : 'would-create', id: found?.id });
        if (found) result.updated++;
        else result.created++;
        continue;
      }

      const common = {
        collection: 'products' as const,
        locale: 'vi' as const,
        overrideAccess: true,
        user: opts.user ?? undefined,
        draft: !opts.publish,
        depth: 0,
      };
      data._status = opts.publish ? 'published' : 'draft';
      const doc: any = found
        ? await payload.update({ ...common, id: found.id, data: data as any })
        : await payload.create({ ...common, data: data as any });
      // Tên tiếng Anh: ghi ở locale "en". Thông số bắt buộc có ở mọi ngôn ngữ → dòng nào chưa có bản EN thì lấy tạm bản VI.
      let warning: string | undefined;
      if (v.nameEn) {
        try {
          const en: any = await payload.findByID({
            collection: 'products',
            id: doc.id,
            locale: 'en',
            fallbackLocale: false,
            draft: true,
            depth: 0,
            overrideAccess: true,
          });
          const viSpecs: any[] = doc.specs ?? [];
          const specsEn = viSpecs.map((s) => {
            const e = (en.specs ?? []).find((x: any) => x.id === s.id) ?? {};
            return { id: s.id, label: e.label || s.label, value: e.value || s.value };
          });
          await payload.update({
            ...common,
            locale: 'en',
            id: doc.id,
            data: { name: v.nameEn, ...(viSpecs.length ? { specs: specsEn } : {}), _status: data._status } as any,
          });
        } catch (e) {
          warning = `Đã lưu sản phẩm nhưng chưa ghi được tên tiếng Anh: ${errMessage(e)}`;
          result.errors.push({ row, code, message: warning });
        }
      }
      productByCode.set(key, doc);
      result.details.push({ row, code, action: found ? 'updated' : 'created', id: doc.id, message: warning });
      if (found) result.updated++;
      else result.created++;
    } catch (e) {
      fail(errMessage(e));
    }
  }

  if (opts.dryRun) result.status = 'checked';
  else if (result.failed === 0) result.status = 'success';
  else if (result.created + result.updated > 0) result.status = 'partial';
  else result.status = 'failed';
  return result;
}
