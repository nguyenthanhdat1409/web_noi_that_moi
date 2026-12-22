import { productFixture } from '@/payload/products/testFixture';
let fixture: Awaited<ReturnType<typeof productFixture>>;
// Test tích hợp: tồn kho theo đơn hàng, quy tắc trạng thái, tự giao Sale. Payload + Postgres thật.
// Chạy: npm run test:int (DATABASE_URL trỏ tới DB test đã migrate – KHÔNG chạy với DB production).
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { Payload } from 'payload';

try {
  process.loadEnvFile('.env');
} catch {
  /* dùng biến môi trường sẵn có */
}

type Doc = Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any
let payload: Payload;
const RUN = `O${Date.now().toString(36)}`;
const ids = { products: [] as (number | string)[], orders: [] as (number | string)[], users: [] as (number | string)[], leads: [] as (number | string)[], appts: [] as (number | string)[] };
let admin: Doc;
let saleA: Doc;
let saleB: Doc;
let simpleId: number;
let variantProductId: number;
const VCODE = `${RUN}-V16`;

const stock = async () => {
  const p = (await payload.findByID({ collection: 'products', id: simpleId, depth: 0, overrideAccess: true })) as Doc;
  const v = (await payload.findByID({ collection: 'products', id: variantProductId, depth: 0, overrideAccess: true })) as Doc;
  return { simple: p.stock as number, variant: (v.variants as Doc[]).find((x) => x.code === VCODE)!.stock as number };
};
const phone = () => `09${String(Math.floor(Math.random() * 1e8)).padStart(8, '0')}`;

async function adminOrder(items: Doc[], extra: Doc = {}) {
  const o = (await payload.create({
    collection: 'orders',
    user: admin,
    overrideAccess: false,
    data: { customer: { name: 'Khách showroom', phone: phone() }, items, ...extra } as never,
  })) as Doc;
  ids.orders.push(o.id);
  return o;
}
const update = (id: number | string, data: Doc, user: Doc = admin) =>
  payload.update({ collection: 'orders', id, user, overrideAccess: false, data: data as never }) as Promise<Doc>;

beforeAll(async () => {
  const { getPayload } = await import('payload');
  payload = await getPayload({ config: (await import('@payload-config')).default });
  fixture = await productFixture(payload, RUN);

  const mk = async (email: string, roles: string[]) => {
    const u = (await payload.create({ collection: 'users', overrideAccess: true, data: { email, password: `Pw-${RUN}-x1`, name: email, roles } as never })) as Doc;
    ids.users.push(u.id);
    return u;
  };
  admin = await mk(`admin-${RUN}@test.local`, ['admin']);
  saleA = await mk(`salea-${RUN}@test.local`, ['sale']);
  saleB = await mk(`saleb-${RUN}@test.local`, ['sale']);

  const simple = (await payload.create({
    collection: 'products',
    overrideAccess: true,
    data: { code: `${RUN}-S`, name: `Ghế ${RUN}`, slug: `ghe-${RUN}`.toLowerCase(), price: 1_000_000, stock: 5, _status: 'published', ...fixture.fields } as never,
  })) as Doc;
  const withV = (await payload.create({
    collection: 'products',
    overrideAccess: true,
    data: {
      code: `${RUN}-V`, name: `Giường ${RUN}`, slug: `giuong-${RUN}`.toLowerCase(), price: 10_000_000, _status: 'published', ...fixture.fields,
      variants: [{ code: VCODE, size: '1m6', price: 10_000_000, stock: 2, inStock: true }],
    } as never,
  })) as Doc;
  simpleId = Number(simple.id);
  variantProductId = Number(withV.id);
  ids.products.push(simple.id, withV.id);
});

afterAll(async () => {
  if (!payload) return;
  for (const id of ids.orders) await payload.delete({ collection: 'orders', id, overrideAccess: true }).catch(() => {});
  for (const id of ids.appts) await payload.delete({ collection: 'appointments', id, overrideAccess: true }).catch(() => {});
  for (const id of ids.leads) await payload.delete({ collection: 'leads', id, overrideAccess: true }).catch(() => {});
  for (const id of ids.products) await payload.delete({ collection: 'products', id, overrideAccess: true, trash: false } as never).catch(() => {});
  for (const id of ids.users) await payload.delete({ collection: 'users', id, overrideAccess: true }).catch(() => {});
  await fixture?.cleanup();
});

describe('tồn kho theo đơn hàng tạo trong admin', () => {
  let orderId: number | string;

  it('tạo đơn → trừ kho (cả biến thể), ghi sổ', async () => {
    const o = await adminOrder([{ product: simpleId, quantity: 2 }, { product: variantProductId, variantCode: VCODE, quantity: 1 }]);
    orderId = o.id;
    expect(await stock()).toEqual({ simple: 3, variant: 1 });
    expect(o.stockLedger).toHaveLength(2);
  });

  it('tra cứu cần đúng cả số điện thoại và mã đơn, ẩn thông tin cá nhân và giới hạn lượt', async () => {
    const { POST } = await import('@/app/(frontend)/api/order-lookup/route');
    const order = await payload.findByID({ collection: 'orders', id: orderId, depth: 0 });
    const lookup = (phone: string) => POST(new Request('http://localhost/api/order-lookup', {
      method: 'POST', headers: { 'Content-Type': 'application/json', 'x-real-ip': RUN },
      body: JSON.stringify({ orderNumber: order.orderNumber, phone }),
    }));
    const other = order.customer.phone === '0900000001' ? '0900000002' : '0900000001';
    expect((await lookup(other)).status).toBe(404);
    const result = await lookup(order.customer.phone);
    expect(result.status).toBe(200);
    expect(result.headers.get('cache-control')).toContain('no-store');
    expect(await result.json()).toEqual({
      status: 'new', paymentStatus: 'pending',
      items: [{ name: 'Ghế ' + RUN, quantity: 2 }, { name: 'Giường ' + RUN, quantity: 1 }],
    });
    for (let n = 0; n < 6; n++) expect((await lookup(other)).status).toBe(404);
    expect((await lookup(other)).status).toBe(429);
  });

  it('sửa số lượng → trừ / hoàn phần chênh lệch', async () => {
    await update(orderId, { items: [{ product: simpleId, quantity: 4 }] }); // bỏ dòng giường
    expect(await stock()).toEqual({ simple: 1, variant: 2 });
  });

  it('không đủ hàng → báo lỗi, không lưu, kho giữ nguyên', async () => {
    await expect(update(orderId, { items: [{ product: simpleId, quantity: 9 }] })).rejects.toThrow(/Không đủ tồn kho.*còn 1/);
    expect(await stock()).toEqual({ simple: 1, variant: 2 });
    const o = (await payload.findByID({ collection: 'orders', id: orderId, overrideAccess: true, depth: 0 })) as Doc;
    expect(o.items[0].quantity).toBe(4);
  });

  it('cập nhật một phần (chỉ trạng thái) giữ nguyên dòng hàng và tồn kho', async () => {
    const o = await update(orderId, { status: 'processing' });
    expect(o.items).toHaveLength(1);
    expect(o.total).toBe(4_000_000);
    expect(await stock()).toEqual({ simple: 1, variant: 2 });
  });

  it('huỷ đơn → hoàn kho; Sale không mở lại được; Admin mở lại → trừ lại', async () => {
    await update(orderId, { status: 'cancelled' });
    expect(await stock()).toEqual({ simple: 5, variant: 2 });
    await payload.update({ collection: 'orders', id: orderId, overrideAccess: true, data: { assignedTo: saleA.id } as never });
    await expect(update(orderId, { status: 'new' }, saleA)).rejects.toThrow(/Đã huỷ/);
    await update(orderId, { status: 'new' });
    expect(await stock()).toEqual({ simple: 1, variant: 2 });
  });

  it('xoá đơn → hoàn phần đang giữ', async () => {
    await payload.delete({ collection: 'orders', id: orderId, user: admin, overrideAccess: false });
    ids.orders = ids.orders.filter((x) => x !== orderId);
    expect(await stock()).toEqual({ simple: 5, variant: 2 });
  });
});

describe('quy tắc trạng thái', () => {
  it('chặn Hoàn thành → Mới và hoàn tiền khi chưa xác nhận', async () => {
    const o = await adminOrder([{ product: simpleId, quantity: 1 }], { status: 'completed' });
    await expect(update(o.id, { status: 'new' })).rejects.toThrow(/Hoàn thành/);
    await expect(update(o.id, { paymentStatus: 'refunded' })).rejects.toThrow(/đã xác nhận/);
    await update(o.id, { paymentStatus: 'confirmed' });
    const r = await update(o.id, { paymentStatus: 'refunded' });
    expect(r.paymentStatus).toBe('refunded');
  });
});

describe('đơn website (giỏ hàng)', () => {
  it('đặt hàng trừ kho một lần; huỷ trong admin hoàn đúng một lần', async () => {
    const before = await stock();
    const { placeOrder } = await import('../checkout/server');
    const res = await placeOrder(payload, {
      name: 'Khách web', phone: phone(), email: undefined, address: 'Thảo Điền', note: undefined, paymentMethod: 'cod', locale: 'vi',
      checkoutKey: `${RUN}web${Math.random().toString(36).slice(2)}`.padEnd(20, 'x'), expectedTotal: 2_000_000, website: undefined,
      lines: [{ productId: String(simpleId), variantCode: null, qty: 2 }],
    } as never);
    expect(res.ok).toBe(true);
    if (!res.ok) return;
    ids.orders.push(res.orderId);
    expect((await stock()).simple).toBe(before.simple - 2);
    await update(res.orderId, { status: 'cancelled' });
    expect((await stock()).simple).toBe(before.simple);
  });
});

describe('tự giao Sale cho yêu cầu từ website', () => {
  it('lead mới → Sale ít việc nhất; lịch hẹn & đơn cùng khách → cùng Sale', async () => {
    // saleA đang có 1 đơn mở (từ test trên đã xoá) → giao cho saleA thêm 1 lead mở để saleB ít việc hơn
    const busy = (await payload.create({ collection: 'leads', overrideAccess: true, data: { name: 'Bận', phone: phone(), type: 'consult', source: 'website', status: 'new', assignedTo: saleA.id } as never })) as Doc;
    ids.leads.push(busy.id);

    const p = phone();
    const lead = (await payload.create({ collection: 'leads', overrideAccess: true, data: { name: 'Khách mới', phone: p, type: 'showroom-booking', source: 'website', status: 'new' } as never })) as Doc;
    ids.leads.push(lead.id);
    const assigned = String((lead.assignedTo as Doc)?.id ?? lead.assignedTo);
    expect([String(saleA.id), String(saleB.id)]).toContain(assigned);
    expect(assigned).toBe(String(saleB.id));

    const appt = (await payload.create({ collection: 'appointments', overrideAccess: true, data: { lead: lead.id, customerName: 'Khách mới', phone: p, scheduledAt: new Date(Date.now() + 86_400_000).toISOString(), status: 'scheduled' } as never })) as Doc;
    ids.appts.push(appt.id);
    expect(String((appt.assignedTo as Doc)?.id ?? appt.assignedTo)).toBe(assigned);

    const order = (await payload.create({ collection: 'orders', overrideAccess: true, data: { source: 'website', customer: { name: 'Khách mới', phone: p }, items: [{ product: simpleId, quantity: 1 }] } as never })) as Doc;
    ids.orders.push(order.id);
    expect(String((order.assignedTo as Doc)?.id ?? order.assignedTo)).toBe(assigned);
  });

  it('tạo trong admin bởi Sale → vẫn giao cho chính Sale đó', async () => {
    const o = (await payload.create({ collection: 'leads', user: saleA, overrideAccess: false, data: { name: 'Sale tạo', phone: phone(), type: 'consult', status: 'new' } as never })) as Doc;
    ids.leads.push(o.id);
    expect(String((o.assignedTo as Doc)?.id ?? o.assignedTo)).toBe(String(saleA.id));
  });
});
