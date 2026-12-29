import type { Endpoint, PayloadRequest, Where } from 'payload';
import type { Product } from '../../payload-types';
import { ROOM_GROUPS } from '../../data/catalog';
import { COLORS, MATERIALS } from '../../lib/catalog/facets';
import { priceMode } from '../../lib/priceMode';
import { isAdminUser } from '../access';
import { COLUMNS, MAX_ROWS, SHEET_NAME, type RawRow } from './productExcel';

type Kind = 'price' | 'images' | 'full' | 'create' | 'update';
type Key = (typeof COLUMNS)[number]['key'];
type Line = Partial<Record<Key | 'source' | 'error', string | number | null>>;
const base = { locale: 'vi', depth: 0, overrideAccess: true } as const;
const noStore = { 'Cache-Control': 'no-store' };
const problem = (message: string, status = 400) => Response.json({ message }, { status, headers: noStore });

function admin(path: string, handler: Endpoint['handler']): Endpoint {
  return { path, method: 'get', handler: req => isAdminUser(req) ? handler(req) : Promise.resolve(problem('Không có quyền.', 403)) };
}

const instructions = {
  price: 'Chọn “Chỉ cập nhật”. Nhập giá bằng đồng, không kèm ký hiệu tiền tệ. Chỉ điền giá khuyến mãi cho giá cụ thể.',
  images: 'Chọn “Chỉ cập nhật”. Tải ảnh lên Thư viện media trước. Ghi tên tệp đầu tiên làm ảnh đại diện, sau đó là các ảnh trong bộ ảnh.',
  create: 'Chọn “Chỉ tạo mới”. Mỗi sản phẩm cần một mã mới và tên tiếng Việt.',
  update: 'Chọn “Chỉ cập nhật”. Giữ nguyên mã sản phẩm, chỉ điền những cột cần sửa.',
  full: 'Mã mới cần tên tiếng Việt. Mã đã có có thể được cập nhật theo chế độ nhập đã chọn.',
};

async function download(req: PayloadRequest, kind: Kind, rows: Line[], filename: string, notice = '', headers: Record<string, string> = {}) {
  const { Workbook } = (await import('exceljs')).default;
  const wb = new Workbook();
  const errors = rows.some(row => row.error != null);
  const keys = kind === 'price' ? ['code', 'name', 'priceType', 'price', 'salePrice', 'priceFrom', 'priceTo']
    : kind === 'images' ? ['code', 'name', 'images'] : null;
  const columns = COLUMNS.filter(c => !keys || keys.includes(c.key));
  const sheet = wb.addWorksheet(SHEET_NAME, { views: [{ state: 'frozen', ySplit: 1, xSplit: 1 }] });
  sheet.columns = [
    ...columns.map(({ key, header, width }) => ({ key, header, width: Math.max(width, 16) })),
    ...(errors ? [{ key: 'source', header: 'Dòng gốc', width: 14 }, { key: 'error', header: 'Lỗi cần sửa', width: 65 }] : []),
  ];
  sheet.getColumn('code').numFmt = '@';
  for (const c of columns) {
    if (['price', 'salePrice', 'priceFrom', 'priceTo'].includes(c.key)) sheet.getColumn(c.key).numFmt = '#,##0';
  }
  sheet.addRows(rows);
  sheet.autoFilter = { from: 'A1', to: { row: rows.length + 1, column: sheet.columnCount } };
  const guide = wb.addWorksheet('HuongDan');
  guide.columns = [{ width: 30 }, { width: 95 }, { width: 38 }];
  guide.addRow(['Cột', 'Cách điền', 'Ví dụ']);
  if (notice) guide.addRow(['Lưu ý', notice]);
  guide.addRow(['Cách nhập', instructions[kind]]);
  guide.addRow(['SanPham', 'Điền từ dòng 2. Khi cập nhật, ô trống giữ nguyên dữ liệu cũ. Kiểm tra kết quả trước khi xác nhận.']);
  for (const c of columns) guide.addRow([c.header, c.note, c.example]);
  guide.eachRow(row => {
    row.alignment = { wrapText: true, vertical: 'middle' };
    row.height = 45;
  });
  if (!keys) {
    const ref = wb.addWorksheet('DanhMuc');
    const [cats, collections] = await Promise.all([categories(req), collectionOptions(req)]);
    const lists = [
      ['Danh mục (slug)', ...cats.map(c => c.slug)],
      ['Tên danh mục', ...cats.map(c => c.title)],
      ['Bộ sưu tập (slug)', ...collections.docs.map(c => c.slug)],
      ['Nhóm chất liệu', ...MATERIALS.map(m => m.vi)],
      ['Nhóm màu', ...COLORS.map(c => c.vi)],
      ['Phòng', ...ROOM_GROUPS.map(r => r.title)],
      ['Phòng (slug)', ...ROOM_GROUPS.map(r => r.slug)],
    ];
    lists.forEach((values, i) => {
      const column = ref.getColumn(i + 1);
      column.width = 30;
      column.values = values;
    });
  }
  for (const ws of wb.worksheets) {
    const head = ws.getRow(1);
    head.height = 34;
    head.font = { bold: true, color: { argb: 'FFFFFFFF' } };
    head.alignment = { wrapText: true, vertical: 'middle' };
    head.eachCell(cell => { cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF285349' } }; });
  }
  return new Response(new Uint8Array(await wb.xlsx.writeBuffer()), { headers: {
    ...noStore, ...headers,
    'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    'Content-Disposition': `attachment; filename="${filename}.xlsx"`,
  } });
}

async function categories(req: PayloadRequest) {
  return (await req.payload.find({
    ...base, collection: 'categories', pagination: false, sort: 'title', select: { title: true, slug: true },
  })).docs;
}

function collectionOptions(req: PayloadRequest) {
  return req.payload.find({ ...base, collection: 'product-collections', pagination: false, select: { slug: true } });
}

function images(p: Product) {
  return p.featuredImage == null ? [] : [p.featuredImage, ...p.gallery ?? []];
}

async function productRows(req: PayloadRequest, products: Product[], kind: Kind) {
  const files = new Map<number, string>();
  const names = new Map<number, string>();
  const slugs = new Map<number, string>();
  const groups = new Map<number, string>();
  if (kind === 'full' && products.length) {
    const [en, cats, collections] = await Promise.all([
      req.payload.find({ ...base, collection: 'products', locale: 'en', fallbackLocale: false, draft: true,
        pagination: false, where: { id: { in: products.map(p => p.id) } }, select: { name: true } }),
      categories(req),
      collectionOptions(req),
    ]);
    for (const p of en.docs) names.set(p.id, p.name);
    for (const c of cats) if (c.slug) slugs.set(c.id, c.slug);
    for (const c of collections.docs) if (c.slug) groups.set(c.id, c.slug);
  }
  if (kind !== 'price') {
    const ids = [...new Set(products.flatMap(images).filter(id => typeof id === 'number'))];
    for (let i = 0; i < ids.length; i += 500) {
      const media = await req.payload.find({ ...base, collection: 'media', pagination: false,
        where: { id: { in: ids.slice(i, i + 500) } }, select: { filename: true } });
      for (const m of media.docs) if (m.filename) files.set(m.id, m.filename);
    }
  }
  return products.map((p): Line => {
    const mode = priceMode(p);
    const row: Line = { code: p.code, name: p.name };
    if (kind !== 'images') {
      row.priceType = { fixed: 'Giá cụ thể', contact: 'Liên hệ', range: 'Khoảng giá' }[mode];
      if (mode === 'fixed') Object.assign(row, { price: p.price, salePrice: p.salePrice });
      if (mode === 'range') Object.assign(row, { priceFrom: p.priceFrom, priceTo: p.priceTo });
    }
    if (kind !== 'price') {
      const filenames = images(p).map(m => typeof m === 'number' ? files.get(m) : m.filename);
      if (filenames.some(f => !f || /[,;\n]/.test(f)) || (!p.featuredImage && p.gallery?.length)) {
        throw new ExportError(`Không thể xuất đúng thứ tự ảnh của mã ${p.code}. Hãy kiểm tra ảnh đại diện và tên tệp.`);
      }
      row.images = filenames.join(', ');
    }
    if (kind !== 'full') return row;
    const list = (refs: (number | { slug?: string | null })[] | null | undefined, lookup: Map<number, string>) =>
      refs?.map(ref => {
        const slug = typeof ref === 'number' ? lookup.get(ref) : ref.slug;
        if (!slug) throw new ExportError(`Thiếu slug danh mục hoặc bộ sưu tập của mã ${p.code}.`);
        return slug;
      }).join(', ');
    return {
      ...row, nameEn: names.get(p.id), material: p.material, materials: p.materials?.join(', '),
      colors: p.colors?.join(', '), rooms: p.rooms?.join(', '), shortDescription: p.shortDescription,
      lengthCm: p.lengthCm, widthCm: p.widthCm, heightCm: p.heightCm,
      categories: list(p.categories, slugs), collections: list(p.collections, groups),
      availability: { 'in-stock': 'Có sẵn', new: 'Mới về', 'made-to-order': 'Đặt làm' }[p.availability],
      featured: p.featured ? 'Có' : 'Không', sortOrder: p.sortOrder, videoUrl: p.videoUrl,
      specs: p.specs?.map(s => `${s.label}: ${s.value}`).join('; '),
    };
  });
}

class ExportError extends Error {}

const query = (req: PayloadRequest) => new URL(req.url ?? '/', 'http://localhost').searchParams;

export const exportEndpoints: Endpoint[] = [
  admin('/export-options', async req => Response.json({
    categories: (await categories(req)).flatMap(({ slug, title }) => slug ? [{ slug, title: title || slug }] : []),
  }, { headers: noStore })),
  admin('/sample', async req => {
    const kind = query(req).get('kind') ?? 'full';
    if (!Object.hasOwn(instructions, kind)) return problem('Loại file mẫu không hợp lệ.');
    return download(req, kind as Kind, [], `mau-${kind}`);
  }),
  admin('/export', async req => {
    const params = query(req);
    const kind = params.get('kind') ?? 'full';
    if (kind !== 'full' && kind !== 'images' && kind !== 'price') return problem('Loại file xuất không hợp lệ.');
    const raw = params.get('page') ?? '1';
    const page = Number(raw);
    if (!/^[1-9]\d*$/.test(raw) || !Number.isSafeInteger(page * MAX_ROWS)) return problem('Số trang không hợp lệ.');
    const and: Where[] = [];
    const category = params.get('category')?.trim();
    const q = params.get('q')?.trim();
    if (category) {
      const cat = (await categories(req)).find(c => c.slug === category);
      if (!cat) return problem('Không tìm thấy danh mục.', 404);
      and.push({ categories: { in: [cat.id] } });
    }
    if (q) and.push({ or: [{ code: { contains: q } }, { name: { contains: q } }] });
    const result = await req.payload.find({
      ...base, collection: 'products', draft: true, sort: 'id', page, limit: MAX_ROWS,
      where: and.length ? { and } : {},
    });
    if (!result.docs.length) return problem('Trang này không có sản phẩm phù hợp.', 404);
    const pages = result.totalPages;
    try {
      const rows = await productRows(req, result.docs, kind);
      return download(req, kind, rows, `san-pham-${kind}-trang-${page}-tren-${pages}`,
        `Trang ${page}/${pages}, gồm ${rows.length} trong tổng số ${result.totalDocs} sản phẩm. Tải từng trang để lấy đủ dữ liệu.`,
        { 'X-Page': String(page), 'X-Total-Pages': String(pages), 'X-Total-Count': String(result.totalDocs) });
    } catch (error) {
      if (error instanceof ExportError) return problem(error.message, 422);
      throw error;
    }
  }),
  admin('/:id/errors', async req => {
    const id = Number(req.routeParams?.id);
    if (!Number.isSafeInteger(id) || id <= 0) return problem('Mã đợt không hợp lệ.');
    const doc = await req.payload.findByID({ collection: 'product-imports', id, depth: 0, disableErrors: true });
    if (!doc) return problem('Không tìm thấy đợt nhập.', 404);
    const rows = (doc.details as { rows?: RawRow[] } | null)?.rows;
    if (!doc.rowErrors?.length) return problem('Không có lỗi để tải.', 404);
    const originals = new Map(Array.isArray(rows) ? rows.map(r => [r.row, r.values]) : []);
    const lines = new Map<number, Line>();
    for (const e of doc.rowErrors) {
      const source = e.row ?? 0;
      const line = lines.get(source) ?? { source, code: e.code, ...originals.get(source) };
      line.error = [line.error, e.message || 'Lỗi không xác định'].filter(Boolean).join('\n');
      lines.set(source, line);
    }
    return download(req, 'full', [...lines.values()], `loi-nhap-${id}`,
      'Sửa các dòng lỗi rồi tải lại. Hai cột cuối chỉ để đối chiếu. Dòng 0 là lỗi toàn tệp. Nếu thiếu dữ liệu, hãy đối chiếu tệp gốc.');
  }),
];
