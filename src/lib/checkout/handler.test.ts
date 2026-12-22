import { beforeEach, describe, expect, it, vi } from 'vitest';
import { handleCheckout, type CheckoutDeps } from './handler';
import { createRateLimiter } from './rateLimit';
import type { PlaceOrderResult } from './server';

const body = {
  name: 'Nguyễn Văn A',
  phone: '0912345678',
  email: 'a@example.com',
  address: '67 Xuân Thủy, Thảo Điền',
  paymentMethod: 'bank-transfer',
  checkoutKey: 'k'.repeat(32),
  expectedTotal: 20_000_000,
  lines: [{ productId: '1', variantCode: 'V1', qty: 2 }],
};

const req = (data: unknown, ip = '1.1.1.1') =>
  new Request('http://localhost/api/checkout', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-forwarded-for': `${ip}, 10.0.0.1` },
    body: typeof data === 'string' ? data : JSON.stringify(data),
  });

const okResult: PlaceOrderResult = { ok: true, orderId: 7, orderNumber: 'LF-261201-AB12', total: 20_000_000, paymentMethod: 'bank-transfer', duplicate: false, slugs: ['giuong'] };

let deps: CheckoutDeps & { placeOrder: ReturnType<typeof vi.fn>; revalidate: ReturnType<typeof vi.fn> };
beforeEach(() => {
  deps = {
    getBank: vi.fn(async () => ({ approved: true, bankName: 'VCB', accountName: 'NGUYEN VAN A', accountNumber: '0135792468' })),
    limiter: createRateLimiter({ limit: 5, windowMs: 60_000 }),
    placeOrder: vi.fn(async () => okResult),
    revalidate: vi.fn(),
    isTooManyOrders: (err) => (err as Error)?.name === 'TooManyOrdersError',
    logError: vi.fn(),
  };
});

describe('POST /api/checkout', () => {
  it('từ chối chuyển khoản dù request tự khai tài khoản đã duyệt, không tạo đơn hoặc trừ kho', async () => {
    deps.getBank = async () => ({ approved: true, bankName: 'VCB', accountName: 'NGUYEN VAN A', accountNumber: '0000 0000 0000 (demo)' });
    const res = await handleCheckout(req({ ...body, bankAvailable: true, approved: true }), deps);
    expect(res.status).toBe(400);
    expect(await res.json()).toEqual({ ok: false, code: 'VALIDATION', fields: { paymentMethod: 'payment' } });
    expect(deps.placeOrder).not.toHaveBeenCalled();
  });

  it('thiếu cấu hình chặn chuyển khoản, vẫn đặt COD', async () => {
    deps.getBank = vi.fn(async () => null);
    expect((await handleCheckout(req(body), deps)).status).toBe(400);
    deps.placeOrder.mockResolvedValueOnce({ ...okResult, paymentMethod: 'cod' });
    expect((await handleCheckout(req({ ...body, paymentMethod: 'cod' }), deps)).status).toBe(201);
    expect(deps.getBank).toHaveBeenCalledOnce();
    expect(deps.placeOrder).toHaveBeenCalledOnce();
  });

  it('201 + mã đơn; dữ liệu đã chuẩn hoá được chuyển cho placeOrder', async () => {
    const res = await handleCheckout(req({ ...body, phone: '+84 912 345 678' }), deps);
    expect(res.status).toBe(201);
    expect(await res.json()).toEqual({ ok: true, orderNumber: 'LF-261201-AB12', total: 20_000_000, paymentMethod: 'bank-transfer', duplicate: false });
    expect(deps.placeOrder).toHaveBeenCalledOnce();
    expect(deps.placeOrder.mock.calls[0][0]).toMatchObject({ phone: '0912345678', locale: 'vi', lines: [{ productId: '1', variantCode: 'V1', qty: 2 }] });
    expect(deps.revalidate).toHaveBeenCalledWith(['giuong']);
  });

  it('gửi trùng (cùng checkoutKey) → 200 với đơn cũ, không làm mới cache', async () => {
    deps.placeOrder.mockResolvedValueOnce({ ...okResult, duplicate: true, slugs: [] });
    const res = await handleCheckout(req(body), deps);
    expect(res.status).toBe(200);
    expect((await res.json()).duplicate).toBe(true);
    expect(deps.revalidate).not.toHaveBeenCalled();
  });

  it('400 VALIDATION kèm lỗi từng trường, không gọi placeOrder', async () => {
    const res = await handleCheckout(req({ ...body, phone: '123', email: 'x' }), deps);
    expect(res.status).toBe(400);
    expect(await res.json()).toEqual({ ok: false, code: 'VALIDATION', fields: { phone: 'phone', email: 'email' } });
    expect(deps.placeOrder).not.toHaveBeenCalled();
  });

  it('400 INVALID_JSON với body hỏng / quá lớn', async () => {
    expect((await handleCheckout(req('{bad'), deps)).status).toBe(400);
    expect((await handleCheckout(req({ ...body, note: 'x'.repeat(40_000) }), deps)).status).toBe(400);
  });

  it('409 khi giá đổi / hết hàng, trả báo giá mới', async () => {
    const quote = { lines: [], totals: { itemCount: 0, subtotal: 0, shippingFee: 0, total: 0 } };
    deps.placeOrder.mockResolvedValueOnce({ ok: false, code: 'PRICE_CHANGED', quote });
    const res = await handleCheckout(req(body), deps);
    expect(res.status).toBe(409);
    expect(await res.json()).toEqual({ ok: false, code: 'PRICE_CHANGED', quote });
  });

  it('honeypot → giả vờ thành công, không tạo đơn', async () => {
    const res = await handleCheckout(req({ ...body, website: 'http://spam' }), deps);
    expect(res.status).toBe(201);
    expect(deps.placeOrder).not.toHaveBeenCalled();
  });

  it('rate limit theo IP: lần thứ 6 trong cửa sổ → 429 + Retry-After', async () => {
    for (let i = 0; i < 5; i++) expect((await handleCheckout(req(body, '9.9.9.9'), deps)).status).toBe(201);
    const res = await handleCheckout(req(body, '9.9.9.9'), deps);
    expect(res.status).toBe(429);
    expect(res.headers.get('Retry-After')).toBeTruthy();
    expect((await res.json()).code).toBe('RATE_LIMITED');
    // IP khác không bị ảnh hưởng.
    expect((await handleCheckout(req(body, '8.8.8.8'), deps)).status).toBe(201);
  });

  it('429 TOO_MANY_ORDERS khi SĐT đặt quá nhiều', async () => {
    const err = Object.assign(new Error('x'), { name: 'TooManyOrdersError' });
    deps.placeOrder.mockRejectedValueOnce(err);
    const res = await handleCheckout(req(body), deps);
    expect(res.status).toBe(429);
    expect((await res.json()).code).toBe('TOO_MANY_ORDERS');
  });

  it('500 khi lỗi hệ thống (không lộ chi tiết lỗi)', async () => {
    deps.placeOrder.mockRejectedValueOnce(new Error('db down: password=secret'));
    const res = await handleCheckout(req(body), deps);
    expect(res.status).toBe(500);
    expect(await res.json()).toEqual({ ok: false, code: 'SERVER_ERROR' });
    expect(deps.logError).toHaveBeenCalled();
  });
});
