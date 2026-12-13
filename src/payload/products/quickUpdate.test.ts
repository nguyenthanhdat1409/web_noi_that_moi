import { describe, expect, it, vi } from 'vitest';
import type { Payload, PayloadRequest } from 'payload';
import { quickUpdateProduct, validateQuickData } from './quickUpdate';

type Version = { version: { _status: 'draft' | 'published' } };

/* eslint-disable @typescript-eslint/no-unused-vars */
function fakePayload(main: Record<string, unknown>, latest?: Version) {
  return {
    findByID: vi.fn(async () => main),
    findVersions: vi.fn(async () => ({ docs: latest ? [latest] : [] })),
    update: vi.fn(async (_args: Record<string, unknown>) => ({})),
    db: { updateOne: vi.fn(async (_args: { data: Record<string, unknown> }) => ({})) },
  };
}
const req = { user: { id: 7, collection: 'users', roles: ['admin'] } } as unknown as PayloadRequest;
const published = { id: 1, _status: 'published', price: 38500000, variants: [{ code: 'GD', price: 38500000 }, { code: 'CX', price: 34800000 }] };

describe('validateQuickData', () => {
  it('chỉ nhận field sửa nhanh', () => {
    expect(validateQuickData({ featured: true }, false)).toEqual({ featured: true });
    expect(() => validateQuickData({ name: 'x' }, true)).toThrow(/Không sửa nhanh/);
    expect(() => validateQuickData({}, true)).toThrow(/Không có thay đổi/);
  });
  it('giá / thùng rác chỉ admin', () => {
    expect(() => validateQuickData({ price: 1 }, false)).toThrow(/quyền/);
    expect(() => validateQuickData({ deletedAt: '2026-01-01' }, false)).toThrow(/quyền/);
    expect(validateQuickData({ price: 1 }, true)).toEqual({ price: 1 });
  });
});

describe('quickUpdateProduct', () => {
  it('không có bản nháp dở → lưu bình thường qua Payload', async () => {
    const p = fakePayload(published, { version: { _status: 'published' } });
    await quickUpdateProduct(p as unknown as Payload, req, 1, { featured: false }, 'vi');
    expect(p.update).toHaveBeenCalledTimes(1);
    expect(p.update.mock.calls[0][0]).toMatchObject({ id: 1, data: { featured: false }, overrideAccess: false });
    expect(p.update.mock.calls[0][0].draft).toBeUndefined();
    expect(p.db.updateOne).not.toHaveBeenCalled();
  });

  it('sản phẩm chưa xuất bản → lưu bình thường', async () => {
    const p = fakePayload({ ...published, _status: 'draft' }, { version: { _status: 'draft' } });
    await quickUpdateProduct(p as unknown as Payload, req, 1, { featured: true }, 'vi');
    expect(p.update).toHaveBeenCalledTimes(1);
    expect(p.db.updateOne).not.toHaveBeenCalled();
  });

  it('đang bán + có bản nháp dở → ghi thẳng bản đang bán (giữ xuất bản) rồi áp vào bản nháp', async () => {
    const p = fakePayload(published, { version: { _status: 'draft' } });
    await quickUpdateProduct(p as unknown as Payload, req, 1, { availability: 'new', price: 40000000 }, 'vi');
    expect(p.db.updateOne).toHaveBeenCalledTimes(1);
    const written = p.db.updateOne.mock.calls[0][0].data;
    expect(written).toMatchObject({ availability: 'new', price: 40000000, isNew: true, priceMax: 38500000, priceMin: 34800000, updatedBy: 7 });
    expect(written).not.toHaveProperty('_status');
    expect(p.update).toHaveBeenCalledTimes(1);
    expect(p.update.mock.calls[0][0]).toMatchObject({ data: { availability: 'new', price: 40000000 }, draft: true });
  });

  it('bỏ vào thùng rác khi có bản nháp dở → chỉ ghi bản chính', async () => {
    const p = fakePayload(published, { version: { _status: 'draft' } });
    await quickUpdateProduct(p as unknown as Payload, req, 1, { deletedAt: '2026-12-13T00:00:00.000Z' }, 'vi');
    expect(p.db.updateOne).toHaveBeenCalledTimes(1);
    expect(p.update).not.toHaveBeenCalled();
  });
});
