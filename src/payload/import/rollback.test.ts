import type { Payload, PayloadRequest } from 'payload';
import { describe, expect, it, vi } from 'vitest';
import { captureUndo, finishUndo, rollbackEndpoint } from './rollback';

vi.mock('payload', () => ({
  createLocalReq: async (_: unknown, payload: Payload) => ({ payload }),
  initTransaction: async (req: PayloadRequest) => { req.transactionID = 1; return true; },
  commitTransaction: async (req: PayloadRequest) => req.payload.db.commitTransaction(1),
  killTransaction: async (req: PayloadRequest) => req.payload.db.rollbackTransaction(1),
}));

const updatedAt = '2026-01-01T00:00:00.000Z';
const original = { id: 7, name: 'Ghế', price: 100, stock: 3, updatedAt, _status: 'published' };

async function setup(created = false, publish = false, draft = false) {
  const found = { ...original, _status: draft ? 'draft' : 'published' };
  const current = { ...found, price: 200, _status: publish ? 'published' : 'draft' };
  const details = { results: [] as unknown[], other: 1 };
  const doc = { status: 'partial', dryRun: false, updatedAt, details };
  const db = {
    sessions: { 1: { db: { execute: vi.fn() } } },
    updateOne: vi.fn().mockResolvedValueOnce({ id: 1 }).mockResolvedValue(null),
    commitTransaction: vi.fn(), rollbackTransaction: vi.fn(),
  };
  const update = vi.fn().mockResolvedValue({});
  const payload = {
    db, update, logger: { error: vi.fn() },
    findByID: vi.fn(async ({ collection, locale, draft }) => {
      if (collection === 'product-imports') return doc;
      if (locale === 'all') return current;
      const product = draft ? found : original;
      return locale === 'en' ? { ...product, name: null } : product;
    }),
  } as unknown as Payload;
  const capture = await captureUndo(payload, created ? undefined : found, { price: 200, _status: current._status }, 'Chair');
  const undo = await finishUndo(payload, capture, 7);
  details.results.push({ row: 2, action: created ? 'created' : 'updated', code: 'A', id: 7, undo });
  const run = (role = 'admin', token = updatedAt) => rollbackEndpoint.handler({
    payload, routeParams: { id: '1' }, user: { roles: [role] }, headers: new Headers({ 'x-confirm-import': token }),
  } as unknown as PayloadRequest);
  return { db, update, current, run, doc };
}

describe('Hoàn tác import', () => {
  it('dùng chung giao dịch và giữ locale khi sản phẩm chỉ có bản nháp', async () => {
    const req = { transactionID: 42, locale: 'vi', fallbackLocale: 'vi' } as PayloadRequest;
    const found = { ...original, _status: 'draft' };
    const findByID = vi.fn(async (args: { req: PayloadRequest; draft: boolean; locale: string; disableErrors: boolean }) => {
      expect(args.req).toBe(req);
      expect(args.disableErrors).toBe(!args.draft);
      Object.assign(args.req, { locale: args.locale, fallbackLocale: false });
      return args.draft ? found : null;
    });
    const api = { findByID } as unknown as Payload;
    const capture = await captureUndo(api, found, { name: 'Bàn', _status: 'published' }, undefined, req);
    expect(capture.live).toBeUndefined();
    expect(await finishUndo(api, capture, 7, req)).toMatchObject({ id: 7, after: expect.any(String) });
    expect(findByID.mock.calls.map(([args]) => args.locale)).toEqual(['en', 'vi', 'all', 'all']);
    expect(req).toMatchObject({ transactionID: 42, locale: 'vi', fallbackLocale: 'vi' });
  });

  it('chặn người không có quyền, xác nhận cũ, bản kiểm tra và đợt đã hoàn tác', async () => {
    const { run, db, doc } = await setup();
    expect((await run('sale')).status).toBe(403);
    expect((await run('admin', 'old')).status).toBe(409);
    doc.dryRun = true;
    expect((await run()).status).toBe(409);
    doc.dryRun = false;
    Object.assign(doc.details, { rollback: {} });
    expect((await run()).status).toBe(409);
    expect(db.updateOne).not.toHaveBeenCalled();
  });

  it('chỉ nhận một yêu cầu, khôi phục đúng trường và xoá tên EN trước đó để trống', async () => {
    const { run, update, db } = await setup();
    const responses = await Promise.all([run(), run()]);
    expect(responses.map(r => r.status).sort()).toEqual([200, 409]);
    expect(db.updateOne).toHaveBeenCalledWith(expect.objectContaining({
      options: { atomic: true }, where: expect.objectContaining({ updatedAt: { equals: updatedAt } }),
    }));
    expect(update.mock.calls.map(([arg]) => arg.data)).toEqual([
      { price: 100, _status: 'published' }, { name: null, _status: 'published' },
      { details: expect.objectContaining({ other: 1, rollback: { restored: 1, conflicts: [] } }) },
    ]);
    expect(db.commitTransaction).toHaveBeenCalledOnce();
  });

  it('khôi phục bản đang đăng rồi lưu lại bản nháp', async () => {
    const { run, update } = await setup(false, true, true);
    await run();
    expect(update.mock.calls.slice(0, 4).map(([arg]) => arg.draft)).toEqual([false, false, true, true]);
  });

  it('đưa sản phẩm mới vào thùng rác', async () => {
    const { run, update } = await setup(true);
    await run();
    expect(update.mock.calls[0][0]).toMatchObject({ draft: false, data: { deletedAt: expect.any(String), _status: 'draft' } });
  });

  it('bỏ qua thay đổi tồn kho dù updatedAt giữ nguyên', async () => {
    const { current, run, update } = await setup(true);
    current.stock--;
    expect(await (await run()).json()).toMatchObject({ restored: 0, conflicts: [expect.stringContaining('A')] });
    expect(update).toHaveBeenCalledOnce();
    expect(update.mock.calls[0][0].collection).toBe('product-imports');
  });

  it('huỷ cả giao dịch khi ghi tiếng Anh thất bại', async () => {
    const { run, update, db } = await setup();
    update.mockResolvedValueOnce({}).mockRejectedValueOnce(new Error('EN'));
    expect(await (await run()).json()).toMatchObject({ restored: 0, conflicts: [expect.any(String)] });
    expect(db.rollbackTransaction).toHaveBeenCalledOnce();
    expect(db.commitTransaction).not.toHaveBeenCalled();
  });
});
