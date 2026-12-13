import { describe, expect, it } from 'vitest';
import { flashTitle, pickNewOrders } from './newOrders';

describe('pickNewOrders', () => {
  it('chỉ báo đơn có id lớn hơn mốc đã thấy, theo thứ tự tạo', () => {
    const r = pickNewOrders(
      [
        {
          id: 12,
          orderNumber: 'DH-12',
          total: 5_000_000,
          source: 'website',
          customer: { name: 'An' },
        },
        { id: 10, orderNumber: 'DH-10' },
        { id: 11, orderNumber: 'DH-11', customer: { name: 'Bình' } },
      ],
      10,
      7,
    );
    expect(r.lastId).toBe(12);
    expect(r.alerts.map((a) => a.id)).toEqual([11, 12]);
    expect(r.alerts[1]).toMatchObject({
      title: 'Đơn hàng mới DH-12',
      body: 'An · 5.000.000 ₫ · từ website',
      href: '/admin/collections/orders/12',
    });
  });

  it('không báo đơn chính mình vừa tạo trong admin, nhưng vẫn dời mốc', () => {
    const r = pickNewOrders(
      [
        { id: 5, source: 'admin', updatedBy: 7 },
        { id: 6, source: 'admin', updatedBy: { id: 9 } },
      ],
      4,
      7,
    );
    expect(r.lastId).toBe(6);
    expect(r.alerts.map((a) => a.id)).toEqual([6]);
  });

  it('không có đơn mới → giữ mốc', () => {
    expect(pickNewOrders([], 3, 1)).toEqual({ lastId: 3, alerts: [] });
  });
});

describe('flashTitle', () => {
  it('thêm / bỏ tiền tố số đơn chưa xem', () => {
    const t = flashTitle('Tổng quan - Admin', 2);
    expect(t).toBe('(2) Đơn hàng mới · Tổng quan - Admin');
    expect(flashTitle(t, 3)).toBe('(3) Đơn hàng mới · Tổng quan - Admin');
    expect(flashTitle(t, 0)).toBe('Tổng quan - Admin');
  });
});
