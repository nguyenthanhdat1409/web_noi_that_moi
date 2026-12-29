import ExcelJS from 'exceljs';
import type { PayloadRequest } from 'payload';
import { describe, expect, it, vi } from 'vitest';
import { exportEndpoints } from './exportExcel';
import { MAX_ROWS, readRows, runProductImport } from './productExcel';

function fixture() {
  const product = {
    id: 7, code: '0012', name: 'Ghế', priceType: 'fixed', price: 250000, categories: [2],
    featuredImage: 9, gallery: [8], rooms: ['phong-an'], specs: [{ label: 'Cao', value: '50 cm' }],
  };
  const docs: Record<string, unknown[]> = {
    products: [product], categories: [{ id: 2, slug: 'ghe', title: 'Ghế' }],
    media: [{ id: 8, filename: 'b.jpg' }, { id: 9, filename: 'a.jpg' }],
  };
  const payload = {
    find: vi.fn(async ({ collection, locale }: { collection: string; locale: string }) => ({
      docs: locale === 'en' ? [{ id: 7, name: 'Chair' }] : docs[collection] ?? [],
      totalDocs: MAX_ROWS + 1, totalPages: 2,
    })),
    findByID: vi.fn(),
  };
  const get = (path: string, search = '', role = 'admin') => exportEndpoints.find(e => e.path === path)!.handler({
    url: 'http://localhost' + path + search, routeParams: { id: '3' }, user: { roles: [role] }, payload,
  } as unknown as PayloadRequest);
  return { payload, get };
}

describe('Xuất Excel sản phẩm', () => {
  it('chặn sale trước khi đọc dữ liệu', async () => {
    const { get, payload } = fixture();
    for (const { path } of exportEndpoints) expect((await get(path, '', 'sale')).status).toBe(403);
    expect(payload.find).not.toHaveBeenCalled();
    expect(payload.findByID).not.toHaveBeenCalled();
  });

  it('lọc, phân trang và kiểm tra lại bằng trình nhập', async () => {
    const { get, payload } = fixture();
    const res = await get('/export', '?kind=full&category=ghe&q=Gh&page=2');
    expect(res.headers.get('X-Total-Pages')).toBe('2');
    expect(payload.find).toHaveBeenCalledWith(expect.objectContaining({
      limit: MAX_ROWS, page: 2, sort: 'id',
      where: { and: [{ categories: { in: [2] } }, { or: [{ code: { contains: 'Gh' } }, { name: { contains: 'Gh' } }] }] },
    }));
    const result = await runProductImport(payload as unknown as PayloadRequest['payload'], Buffer.from(await res.arrayBuffer()),
      { dryRun: true, mode: 'update', publish: true });
    expect(result.errors).toEqual([]);
    expect(result.updated).toBe(1);
    expect(result.rows[0].values).toMatchObject({
      code: '0012', nameEn: 'Chair', images: 'a.jpg, b.jpg', categories: 'ghe', specs: 'Cao: 50 cm', price: '250000',
    });
  });

  it('giới hạn cột và kiểm tra tham số', async () => {
    const { get } = fixture();
    expect(await (await get('/export-options')).json()).toEqual({ categories: [{ slug: 'ghe', title: 'Ghế' }] });
    for (const query of ['?page=0', '?page=1.2', '?kind=create']) expect((await get('/export', query)).status).toBe(400);
    for (const kind of ['images', 'price']) {
      const rows = await readRows(Buffer.from(await (await get('/export', '?kind=' + kind)).arrayBuffer()));
      expect(rows[0].values).toEqual({ code: '0012', name: 'Ghế', ...(kind === 'images'
        ? { images: 'a.jpg, b.jpg' } : { priceType: 'Giá cụ thể', price: '250000' }) });
    }
  });

  it.each(['price', 'images', 'create', 'update', 'full'])('mẫu %s không nhập nhầm ví dụ', async kind => {
    const res = await fixture().get('/sample', '?kind=' + kind);
    expect(await readRows(Buffer.from(await res.arrayBuffer()))).toEqual([]);
  });

  it.each(['checked', 'partial'])('giữ nguyên dòng lỗi sau bước %s', async status => {
    const { get, payload } = fixture();
    payload.findByID.mockResolvedValue({
      status, details: { rows: [{ row: 4, values: { code: '007', price: '-1' } }, { row: 5, values: { code: 'OK' } }] },
      rowErrors: [{ row: 4, message: 'Sai giá' }, { row: 4, message: 'Kiểm tra' }],
    });
    const bytes = Buffer.from(await (await get('/:id/errors')).arrayBuffer());
    expect(await readRows(bytes)).toEqual([{ row: 2, values: { code: '007', price: '-1' } }]);
    const wb = new ExcelJS.Workbook();
    await wb.xlsx.load(new Uint8Array(bytes).buffer);
    expect(wb.worksheets[0].getRow(2).values).toContain('Sai giá\nKiểm tra');
  });
});
