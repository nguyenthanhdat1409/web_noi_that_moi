import ExcelJS from 'exceljs';
import type { Payload, PayloadRequest } from 'payload';
import { describe, expect, it, vi } from 'vitest';
import { ProductImports } from '../collections/ProductImports';
import { buildTemplate, runProductImport } from './productExcel';

async function workbook(...rows: (string | number)[][]) {
  const wb = new ExcelJS.Workbook();
  wb.addWorksheet('SanPham').addRows(rows);
  return Buffer.from(await wb.xlsx.writeBuffer());
}

function mockPayload(products: Record<string, unknown>[] = []) {
  const lookup: Record<string, unknown[]> = {
    products, categories: [{ id: 5, slug: 'ghe-an' }], media: [{ id: 6, filename: 'chair.webp' }],
  };
  const payload = {
    find: vi.fn(async ({ collection }: { collection: string }) => ({ docs: lookup[collection] ?? [] })),
    count: vi.fn(async () => ({ totalDocs: 0 })),
    findByID: vi.fn(),
    db: { updateOne: vi.fn().mockResolvedValue({ id: 1 }) },
    update: vi.fn().mockResolvedValue({ id: 8 }),
    create: vi.fn().mockResolvedValue({ id: 9 }),
  };
  return { ...payload, api: payload as unknown as Payload };
}

const dry = { mode: 'upsert', publish: false, dryRun: true } as const;
const user = { id: 2, roles: ['admin'], collection: 'users' };
const existing = { id: 8, code: 'A', priceType: 'fixed', price: 1000000, slug: 'chair', updatedAt: '2026-01-01' };

async function preview(payload: ReturnType<typeof mockPayload>, buffer: Buffer, data = {}) {
  const hook = ProductImports.hooks!.beforeChange![0];
  const doc = await hook({
    operation: 'create', data, req: { payload: payload.api, file: { name: 'test.xlsx', data: buffer }, user },
  } as Parameters<typeof hook>[0]);
  payload.findByID.mockImplementation(async ({ collection, id }) => collection === 'products'
    ? { id, updatedAt: '2026-01-01', _status: 'published' }
    : JSON.parse(JSON.stringify({ ...doc, id: 1, updatedAt: 'stamp' })));
  return doc;
}

function confirm(payload: ReturnType<typeof mockPayload>, stamp = 'stamp', roles = ['admin']) {
  const endpoints = ProductImports.endpoints || [];
  const endpoint = endpoints.find(e => e.path === '/:id/confirm')!;
  return endpoint.handler({
    user: { ...user, roles }, payload: payload.api, routeParams: { id: '1' },
    headers: new Headers({ 'x-confirm-import': stamp }),
  } as unknown as PayloadRequest);
}

describe('Excel sản phẩm', () => {
  it('file mẫu có cột mới, không import dòng ví dụ', async () => {
    const { api } = mockPayload();
    const template = await buildTemplate(api);
    const wb = new ExcelJS.Workbook();
    await wb.xlsx.load(new Uint8Array(template).buffer);
    expect(wb.getWorksheet('SanPham')!.getRow(1).values).toEqual(expect.arrayContaining(['KieuGia', 'GiaTu', 'GiaDen', 'Phong']));
    expect(await runProductImport(api, template, dry)).toMatchObject({ status: 'failed', failed: 1 });
  });

  it('kiểm tra giá gốc, khuyến mãi, biến thể và phòng theo dòng, dùng cả dữ liệu cũ', async () => {
    const p = mockPayload([
      { ...existing, salePrice: 900000 },
      { ...existing, code: 'B', variants: [{ price: 100, salePrice: 101 }] },
    ]);
    const file = await workbook(
      ['code', 'name', 'price', 'salePrice', 'KieuGia', 'GiaTu', 'GiaDen', 'Phong'],
      ['A', '', 800000], ['B'], ['C', 'C', 1000000, 2000000], ['D', 'D', 100, 100],
      ['E', 'E', 100, 0], ['F', 'F', 100, -10], ['G', 'G', '', '', 'range', 100, 99],
      ['H', 'H', '', '', 'xyz'], ['I', 'I', '', '', 'contact', '', '', 'Bếp'],
      ['J', 'J', 100, 90], ['K', 'K', '', '', 'fixed'],
    );
    const result = await runProductImport(p.api, file, dry);
    expect(result.errors.map(e => e.row)).toEqual([2,3,4,5,6,7,8,9,10,12]);
    expect(result.errors[1].message).toMatch(/Biến thể/);
    expect(result.created).toBe(1);
    expect(p.create).not.toHaveBeenCalled();
    expect(p.update).not.toHaveBeenCalled();
  });

  it('xuất bản cần ảnh và danh mục, bản nháp được thiếu', async () => {
    const p = mockPayload([{ ...existing, featuredImage: 6, categories: [5] }]);
    const file = await workbook(['code', 'name', 'images', 'categories'], ['A'], ['B','B'], ['C','C','chair.webp'], ['D','D','','ghe-an'], ['E','E','chair.webp','ghe-an']);
    expect((await runProductImport(p.api, file, dry)).failed).toBe(0);
    const doc = await preview(p, file, { publishMode: 'published' });
    expect(doc).toMatchObject({ created: 1, updated: 1, failed: 3 });
    expect(doc.rowErrors[0].message).toMatch(/ảnh đại diện.*danh mục/);
    expect((await confirm(p)).status).toBe(409);
    expect(p.db.updateOne).not.toHaveBeenCalled();
  });

  it('Lưu luôn kiểm tra, chỉ admin xác nhận một lần trên dữ liệu đã kiểm tra', async () => {
    const p = mockPayload([{ ...existing, salePrice: 800000, rooms: ['phong-ngu'], gallery: [7] }]);
    const file = await workbook(
      ['code','name','KieuGia','GiaTu','GiaDen','Phong','images','price'],
      ['A','','Liên hệ','','','','chair.webp'],
      ['B','Kệ','Khoảng giá','1.000','2.000','Phòng ngủ, phong-lam-viec, ngủ'],
      ['C','Ghế','','','','','','1.000.000'],
    );
    const doc = await preview(p, file, { dryRun: false, details: {}, status: 'success' });
    expect(doc).toMatchObject({ dryRun: true, publishMode: 'draft', status: 'checked', created: 2, updated: 1 });
    expect(p.update).not.toHaveBeenCalled();
    expect(p.create).not.toHaveBeenCalled();
    expect((await confirm(p, 'stamp', ['sale'])).status).toBe(403);
    expect((await confirm(p, 'old')).status).toBe(409);
    expect((await confirm(p)).status).toBe(200);
    expect(p.create.mock.calls[0][0]).toMatchObject({ draft: true, data: {
      priceType: 'range', priceFrom: 1000, priceTo: 2000, rooms: ['phong-ngu', 'phong-lam-viec'], _status: 'draft',
    } });
    expect(p.create.mock.calls[1][0].data).toMatchObject({ priceType: 'fixed', price: 1000000 });
    expect(p.update.mock.calls[0][0].data).toEqual({ code: 'A', slug: 'chair', priceType: 'contact', featuredImage: 6, _status: 'draft' });
    expect(p.update.mock.calls[1][0].data).toMatchObject({ status: 'success', dryRun: false });
    p.db.updateOne.mockResolvedValueOnce(null);
    expect((await confirm(p)).status).toBe(409);
    expect(p.create).toHaveBeenCalledTimes(2);
  });

  it('chỉ xuất bản dòng được duyệt và giữ nguyên giá, phòng, ảnh, danh mục khi ô trống', async () => {
    const p = mockPayload([{ ...existing, rooms: ['phong-ngu'], featuredImage: 6, categories: [5], primaryCategory: 5 }]);
    const file = await workbook(['code', 'name', 'KieuGia', 'Phong', 'price'], ['A', 'Ghế mới'], ['B', 'B']);
    const doc = await preview(p, file, { mode: 'update', publishMode: 'published' });
    expect(doc).toMatchObject({ created: 0, updated: 1, skipped: 1, failed: 0 });
    expect((await confirm(p)).status).toBe(200);
    expect(p.create).not.toHaveBeenCalled();
    expect(p.update.mock.calls[0][0].draft).toBe(false);
    expect(p.update.mock.calls[0][0].data).toEqual({ code: 'A', slug: 'chair', name: 'Ghế mới', _status: 'published' });
  });

  it('không đổi từ tạo mới thành ghi đè khi mã vừa xuất hiện', async () => {
    const products: Record<string, unknown>[] = [];
    const p = mockPayload(products);
    const file = await workbook(['code', 'name'], ['A', 'Ghế']);
    await preview(p, file);
    products.push(existing);
    expect((await (await confirm(p)).json()).status).toBe('failed');
    expect(p.create).not.toHaveBeenCalled();
    expect(p.update).toHaveBeenCalledTimes(1);
    expect(p.update.mock.calls[0][0].collection).toBe('product-imports');
  });

  it('dừng cả đợt khi sản phẩm đã sửa sau kiểm tra', async () => {
    const product = { ...existing };
    const p = mockPayload([product]);
    await preview(p, await workbook(['code','name'], ['B','B'], ['A','Ghế']));
    product.updatedAt = '2026-01-02';
    expect((await (await confirm(p)).json()).status).toBe('failed');
    expect(p.create).not.toHaveBeenCalled();
    expect(p.update).toHaveBeenCalledTimes(1);
    expect(p.update.mock.calls[0][0].collection).toBe('product-imports');
  });
});
