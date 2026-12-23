import { productFixture } from '@/payload/products/testFixture';
let fixture: Awaited<ReturnType<typeof productFixture>>;
// Test tích hợp: Payload + Postgres thật (DATABASE_URL trong .env, đã chạy `npm run migrate`).
// Chạy: npm run test:int
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { Payload } from 'payload';
import type { CheckoutData } from './schema';

try {
  process.loadEnvFile('.env');
} catch {
  // Không có .env → dùng biến môi trường sẵn có.
}

let payload: Payload;
let placeOrder: typeof import('./server').placeOrder;
let quoteCart: typeof import('./server').quoteCart;
const RUN = `T${Date.now().toString(36)}`;
const created: { products: (number | string)[] } = { products: [] };
let simpleId = '';
let variantId = '';

const base = (over: Partial<CheckoutData> = {}): CheckoutData => ({
  name: 'Khách Test',
  phone: `09${String(Math.floor(Math.random() * 1e8)).padStart(8, '0')}`,
  email: 'test@example.com',
  address: '67 Xuân Thủy, Thảo Điền',
  note: undefined,
  paymentMethod: 'cod',
  locale: 'vi',
  checkoutKey: `${RUN}${Math.random().toString(36).slice(2)}`.padEnd(20, 'x'),
  expectedTotal: 0,
  website: undefined,
  lines: [],
  ...over,
});

async function stockOf(id: string) {
  const doc = (await payload.findByID({ collection: 'products', id, depth: 0, overrideAccess: true })) as unknown as {
    stock?: number | null;
    variants?: { code: string; stock?: number | null }[];
  };
  return doc;
}

beforeAll(async () => {
  const { getPayload } = await import('payload');
  const config = (await import('@payload-config')).default;
  payload = await getPayload({ config });
  fixture = await productFixture(payload, RUN);
  ({ placeOrder, quoteCart } = await import('./server'));

  const simple = await payload.create({
    collection: 'products',
    overrideAccess: true,
    context: { skipEmails: true },
    data: { code: `${RUN}-S`, name: `Ghế test ${RUN}`, slug: `ghe-test-${RUN}`.toLowerCase(), price: 2_000_000, salePrice: 1_500_000, stock: 3, _status: 'published', ...fixture.fields } as never,
  });
  const withVariants = await payload.create({
    collection: 'products',
    overrideAccess: true,
    data: {
      code: `${RUN}-V`,
      name: `Giường test ${RUN}`,
      slug: `giuong-test-${RUN}`.toLowerCase(),
      price: 10_000_000,
      _status: 'published', ...fixture.fields,
      variants: [
        { code: `${RUN}-V16`, size: '1m6', price: 10_000_000, stock: 1, inStock: true },
        { code: `${RUN}-V18`, size: '1m8', price: 12_000_000, inStock: true },
        { code: `${RUN}-V20`, size: '2m', price: 14_000_000, stock: 5, inStock: false },
      ],
    } as never,
  });
  simpleId = String(simple.id);
  variantId = String(withVariants.id);
  created.products.push(simple.id, withVariants.id);
});

afterAll(async () => {
  if (!payload) return;
  await payload.delete({ collection: 'orders', where: { checkoutKey: { like: RUN } }, overrideAccess: true }).catch(() => {});
  for (const id of created.products) await payload.delete({ collection: 'products', id, overrideAccess: true, trash: false } as never).catch(() => {});
  await fixture?.cleanup();
});

describe('placeOrder (Payload + Postgres)', () => {
  it('tạo đơn với giá server tính, trừ tồn kho, xếp email xác nhận', async () => {
    const res = await placeOrder(
      payload,
      base({
        paymentMethod: 'bank-transfer',
        expectedTotal: 1_500_000 * 2 + 12_000_000,
        lines: [
          { productId: simpleId, variantCode: null, qty: 2 },
          { productId: variantId, variantCode: `${RUN}-V18`, qty: 1 },
        ],
      }),
    );
    expect(res.ok).toBe(true);
    if (!res.ok) return;
    expect(res.orderNumber).toMatch(/^LF-\d{6}-[A-Z0-9]{4}$/);

    const order = (await payload.findByID({ collection: 'orders', id: res.orderId, depth: 0, overrideAccess: true })) as unknown as Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any
    expect(order).toMatchObject({ status: 'new', paymentStatus: 'pending', paymentMethod: 'bank-transfer', source: 'website', total: 15_000_000, language: 'vi' });
    expect(order.items.map((i: { unitPrice: number; quantity: number }) => [i.unitPrice, i.quantity])).toEqual([[1_500_000, 2], [12_000_000, 1]]);

    expect((await stockOf(simpleId)).stock).toBe(1);
    // Biến thể không theo dõi tồn kho → giữ nguyên (null).
    expect((await stockOf(variantId)).variants?.find((v) => v.code === `${RUN}-V18`)?.stock ?? null).toBeNull();

    const logs = await payload.find({ collection: 'email-logs', where: { 'related.value': { equals: res.orderId } }, overrideAccess: true, depth: 0 });
    expect(logs.docs.map((d) => (d as unknown as { event: string }).event)).toContain('order.created.customer');
  });

  it('recalculates delivery and rejects a stale fee before saving', async () => {
    const destination = { province: 'TP.HCM', district: 'Quận 12', ward: 'An Phú Đông', street: '10 Nguyễn Văn Quá' };
    const data = base({
      destination, expectedTotal: 12_000_000, expectedShippingFee: 0,
      lines: [{ productId: variantId, variantCode: `${RUN}-V18`, qty: 1 }],
    });
    const stale = await placeOrder(payload, { ...data, expectedShippingFee: null });
    expect(stale).toMatchObject({ ok: false, code: 'PRICE_CHANGED' });
    const free = await placeOrder(payload, data);
    expect(free).toMatchObject({ ok: true, total: 12_000_000, shippingFee: 0 });
    const outside = await placeOrder(payload, base({
      destination: { ...destination, district: 'Hóc Môn' }, expectedShippingFee: null,
      expectedTotal: 12_000_000, lines: data.lines,
    }));
    expect(outside).toMatchObject({ ok: true, shippingFee: null });
    if (outside.ok) {
      const order = await payload.findByID({ collection: 'orders', id: outside.orderId, depth: 0 });
      expect(order.shippingFee).toBeNull();
    }
  });

  it('không tin giá client: expectedTotal sai → PRICE_CHANGED, không tạo đơn, không trừ kho', async () => {
    const before = (await stockOf(simpleId)).stock;
    const res = await placeOrder(payload, base({ expectedTotal: 1, lines: [{ productId: simpleId, variantCode: null, qty: 1 }] }));
    expect(res).toMatchObject({ ok: false, code: 'PRICE_CHANGED' });
    if (!res.ok) expect(res.quote.totals.total).toBe(1_500_000);
    expect((await stockOf(simpleId)).stock).toBe(before);
  });

  it('hết hàng / vượt tồn kho / biến thể tắt → INVALID_LINES, rollback', async () => {
    const r1 = await placeOrder(payload, base({ expectedTotal: 3_000_000, lines: [{ productId: simpleId, variantCode: null, qty: 2 }] }));
    expect(r1).toMatchObject({ ok: false, code: 'INVALID_LINES' });
    const r2 = await placeOrder(payload, base({ expectedTotal: 14_000_000, lines: [{ productId: variantId, variantCode: `${RUN}-V20`, qty: 1 }] }));
    expect(r2).toMatchObject({ ok: false, code: 'INVALID_LINES' });
    if (!r2.ok) expect(r2.quote.lines[0].error).toBe('out-of-stock');
    expect((await stockOf(simpleId)).stock).toBe(1);
  });

  it('cùng checkoutKey gửi 2 lần → chỉ 1 đơn', async () => {
    const data = base({ expectedTotal: 1_500_000, lines: [{ productId: simpleId, variantCode: null, qty: 1 }] });
    const [a, b] = [await placeOrder(payload, data), await placeOrder(payload, data)];
    expect(a.ok && b.ok).toBe(true);
    if (a.ok && b.ok) {
      expect(b.duplicate).toBe(true);
      expect(b.orderNumber).toBe(a.orderNumber);
    }
    expect((await stockOf(simpleId)).stock).toBe(0);
  });

  it('2 khách cùng mua món cuối cùng (song song) → chỉ 1 đơn thành công, tồn kho không âm', async () => {
    const line = [{ productId: variantId, variantCode: `${RUN}-V16`, qty: 1 }];
    const results = await Promise.all([
      placeOrder(payload, base({ expectedTotal: 10_000_000, lines: line })),
      placeOrder(payload, base({ expectedTotal: 10_000_000, lines: line })),
    ]);
    expect(results.filter((r) => r.ok)).toHaveLength(1);
    expect(results.filter((r) => !r.ok)).toHaveLength(1);
    const v = (await stockOf(variantId)).variants?.find((x) => x.code === `${RUN}-V16`);
    expect(v?.stock).toBe(0);
  });

  it('quoteCart trả tồn kho mới sau khi bán', async () => {
    const q = await quoteCart(payload, [{ productId: simpleId, variantCode: null, qty: 1 }], 'vi');
    expect(q.lines[0]).toMatchObject({ error: 'out-of-stock', maxQty: 0 });
  });
});
