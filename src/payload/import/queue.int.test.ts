import { expect, it } from 'vitest';
import { randomUUID } from 'node:crypto';
import ExcelJS from 'exceljs';
import { createLocalReq, getPayload } from 'payload';
import { ProductImports } from '../collections/ProductImports';

// Only run against a new disposable Unix-socket database (see docs).
it.skipIf(process.env.LF_DISPOSABLE_DB !== 'true' || !process.env.DATABASE_URL?.includes('host=/tmp/lf-import-pg.'))('imports selected rows via durable jobs and rolls them back', async () => {
  const payload = await getPayload({ config: (await import('@payload-config')).default });
  const admin = await payload.create({ collection: 'users', data: {
    name: 'Import test', email: 'import@example.invalid', password: randomUUID(), roles: ['admin'],
  } });
  const user = { ...admin, collection: 'users' as const };
  const book = new ExcelJS.Workbook();
  const sheet = book.addWorksheet('SanPham');
  sheet.addRow(['code', 'name', 'price']);
  for (let i = 1; i <= 12; i++) sheet.addRow(['TEST' + i, 'Ghế ' + i, i === 12 ? -1 : 500000]);
  const data = Buffer.from(await book.xlsx.writeBuffer());
  const doc = await payload.create({
    collection: 'product-imports', user, overrideAccess: false, depth: 0,
    data: { mode: 'create', publishMode: 'draft' },
    file: { name: 'test.xlsx', data, size: data.length, mimetype: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' },
  });
  expect(doc.created).toBe(11);
  expect(doc.failed).toBe(1);
  async function post(path: string, stamp: string, rows?: number[], id = doc.id) {
    const req = await createLocalReq({ user }, payload);
    req.routeParams = { id: String(id) };
    req.headers = new Headers({ 'content-type': 'application/json', 'x-confirm-import': stamp });
    req.json = async () => ({ rows });
    const endpoints = ProductImports.endpoints || [];
    return endpoints.find(e => e.path === '/:id/' + path)!.handler(req);
  }
  const selected = Array.from({ length: 11 }, (_, i) => i + 2);
  expect((await post('confirm', doc.updatedAt, [13])).status).toBe(409);
  expect((await post('confirm', doc.updatedAt, selected)).status).toBe(202);
  expect((await post('confirm', doc.updatedAt, selected)).status).toBe(409);
  const read = () => payload.findByID({ collection: 'product-imports', id: doc.id, depth: 0 });
  for (let i = 0; i < 2; i++) {
    const state = (await read()).details as {nextJob: number};
    expect(state.nextJob).toBeTruthy();
    await payload.jobs.runByID({ id: state.nextJob });
  }
  const result = await read();
  expect(result.status).toBe('partial');
  expect(result.created).toBe(11);
  const products = await payload.find({ collection: 'products', draft: true, pagination: false });
  expect(products.docs).toHaveLength(11);
  await payload.update({ collection: 'products', id: products.docs[0].id, draft: true, data: { name: 'Sửa sau nhập' } });
  const existing = products.docs[0];
  const prices = new ExcelJS.Workbook();
  prices.addWorksheet('SanPham').addRows([
    ['code','price','name'], [existing.code, 650000, 'Không đổi tên'], [products.docs[1].code, 500000, 'Không đổi tên'],
  ]);
  const bytes = Buffer.from(await prices.xlsx.writeBuffer());
  const priceCheck = await payload.create({
    collection: 'product-imports', user, overrideAccess: false, depth: 0,
    data: { mode: 'upsert', operation: 'price', publishMode: 'draft' },
    file: { name: 'prices.xlsx', data: bytes, size: bytes.length, mimetype: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' },
  });
  expect(priceCheck.mode).toBe('update');
  expect(priceCheck.skipped).toBe(1);
  expect(priceCheck.updated).toBe(1);
  expect((await post('confirm',priceCheck.updatedAt,[2],priceCheck.id)).status).toBe(202);
  const getPrices = () => payload.findByID({ collection:'product-imports',id:priceCheck.id });
  const readProduct = () => payload.findByID({collection:'products',id:existing.id,draft:true,locale:'vi'});
  await payload.jobs.runByID({id:((await getPrices()).details as {nextJob:number}).nextJob});
  expect(await readProduct()).toMatchObject({price:650000,name:'Sửa sau nhập'});
  expect((await post('rollback',(await getPrices()).updatedAt,undefined,priceCheck.id)).status).toBe(200);
  expect(await readProduct()).toMatchObject({price:500000,name:'Sửa sau nhập'});
  const response = await post('rollback', result.updatedAt);
  expect(response.status).toBe(200);
  const undo = (await read()).details as {rollback:{restored:number;conflicts:string[]}};
  expect(undo.rollback.restored).toBe(10);
  expect(undo.rollback.conflicts).toHaveLength(1);
}, 120000);
