import { describe, expect, it } from 'vitest';
import { canChangeOrderStatus, canChangePaymentStatus, validateOrderChange } from './status';

describe('trạng thái đơn', () => {
  it('luồng bình thường', () => {
    expect(canChangeOrderStatus('new', 'processing', false)).toBe(true);
    expect(canChangeOrderStatus('processing', 'delivering', false)).toBe(true);
    expect(canChangeOrderStatus('delivering', 'completed', false)).toBe(true);
    expect(canChangeOrderStatus('new', 'completed', false)).toBe(true); // bán tại showroom
  });
  it('đơn đã kết thúc không quay lại (Sale)', () => {
    expect(canChangeOrderStatus('completed', 'new', false)).toBe(false);
    expect(canChangeOrderStatus('cancelled', 'delivering', false)).toBe(false);
    expect(canChangeOrderStatus('cancelled', 'new', false)).toBe(false);
  });
  it('Admin được mở lại đơn huỷ / sửa nhầm Hoàn thành, nhưng không nhảy lung tung', () => {
    expect(canChangeOrderStatus('cancelled', 'new', true)).toBe(true);
    expect(canChangeOrderStatus('completed', 'delivering', true)).toBe(true);
    expect(canChangeOrderStatus('completed', 'cancelled', true)).toBe(false);
    expect(canChangeOrderStatus('cancelled', 'completed', true)).toBe(false);
  });
});

describe('trạng thái thanh toán', () => {
  it('chỉ hoàn tiền khi đã xác nhận', () => {
    expect(canChangePaymentStatus('pending', 'refunded', true)).toBe(false);
    expect(canChangePaymentStatus('confirmed', 'refunded', false)).toBe(true);
    expect(canChangePaymentStatus('refunded', 'confirmed', true)).toBe(false);
  });
  it('bỏ xác nhận nhầm: chỉ Admin', () => {
    expect(canChangePaymentStatus('confirmed', 'pending', false)).toBe(false);
    expect(canChangePaymentStatus('confirmed', 'pending', true)).toBe(true);
  });
});

describe('validateOrderChange', () => {
  it('tạo mới: chặn "Đã hoàn tiền"', () => {
    expect(validateOrderChange(undefined, { paymentStatus: 'refunded' }, true)).toMatch(/hoàn tiền/);
    expect(validateOrderChange(undefined, { status: 'completed', paymentStatus: 'confirmed' }, false)).toBeNull();
  });
  it('cập nhật: trả thông báo dễ hiểu', () => {
    expect(validateOrderChange({ status: 'completed' }, { status: 'new' }, false)).toMatch(/Hoàn thành.*Mới.*Admin/);
    expect(validateOrderChange({ paymentStatus: 'pending' }, { paymentStatus: 'refunded' }, true)).toMatch(/đã xác nhận/);
    expect(validateOrderChange({ status: 'new', paymentStatus: 'pending' }, {}, false)).toBeNull();
  });
});
