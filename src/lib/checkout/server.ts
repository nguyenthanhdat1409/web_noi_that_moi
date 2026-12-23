// Chỉ dùng ở server. Báo giá giỏ hàng & tạo đơn từ website: giá + tồn kho luôn đọc lại từ Payload.
/* eslint-disable @typescript-eslint/no-explicit-any */
import { commitTransaction, createLocalReq, initTransaction, killTransaction, type Payload, type PayloadRequest } from 'payload';
import { mediaUrl, type Locale } from '../cms';
import { computeTotals, priceLines, type CartTotals, type LineInput, type PricedLine, type PricingProduct, type PricingVariant } from '../cart/pricing';
import { deductStock, InsufficientStockError, lockProducts, type StockDeduction } from './inventory';
import { shippingFee, shippingZones, type Zone } from './shipping';
import type { CheckoutData } from './schema';
import { checkoutLead } from '../orders/checkoutLead';
import { applyToLedger, type StockChange } from '../orders/stock';

type Doc = Record<string, any>;
type ServerVariant = PricingVariant & { rowId?: string };

const str = (v: unknown) => (typeof v === 'string' && v.trim() ? v.trim() : undefined);
const numOrNull = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) ? v : v === null || v === undefined || v === '' ? null : Number(v));
const isNumericId = (id: string) => /^\d{1,12}$/.test(id);

/** Payload product doc → dữ liệu tính giá. */
export function toPricingProduct(doc: Doc): PricingProduct {
  const name = str(doc.name) || str(doc.code) || `#${doc.id}`;
  const variants: ServerVariant[] = (Array.isArray(doc.variants) ? doc.variants : [])
    .filter((v: Doc) => v && str(v.code))
    .map((v: Doc) => ({
      rowId: str(v.id),
      code: str(v.code)!,
      size: str(v.size),
      color: str(v.color),
      material: str(v.material),
      price: numOrNull(v.price),
      salePrice: numOrNull(v.salePrice),
      inStock: v.inStock !== false,
      stock: numOrNull(v.stock),
      image: mediaUrl(v.image, 'thumbnail') || undefined,
    }));
  return {
    id: String(doc.id),
    name,
    slug: str(doc.slug) || '',
    code: str(doc.code) || '',
    availability: doc.availability, priceType: doc.priceType, priceFrom: numOrNull(doc.priceFrom), priceTo: numOrNull(doc.priceTo),
    price: numOrNull(doc.price),
    salePrice: numOrNull(doc.salePrice),
    stock: numOrNull(doc.stock),
    image: mediaUrl(doc.featuredImage, 'thumbnail') || mediaUrl(Array.isArray(doc.gallery) ? doc.gallery[0] : null, 'thumbnail') || undefined,
    variants,
  };
}

/** Đọc sản phẩm ĐÃ XUẤT BẢN theo id (bỏ qua id không hợp lệ). Truyền `req` để đọc trong transaction. */
export async function loadPricingProducts(payload: Payload, ids: string[], locale: Locale, req?: PayloadRequest): Promise<Map<string, PricingProduct>> {
  const numeric = [...new Set(ids.filter(isNumericId))].map(Number);
  const map = new Map<string, PricingProduct>();
  if (!numeric.length) return map;
  const res = await payload.find({
    collection: 'products',
    where: { and: [{ id: { in: numeric } }, { _status: { equals: 'published' } }] },
    locale,
    fallbackLocale: 'vi',
    depth: 1,
    limit: numeric.length,
    pagination: false,
    draft: false,
    overrideAccess: true,
    req,
    select: { name: true, slug: true, code: true, availability: true, priceType: true, priceFrom: true, priceTo: true, price: true, salePrice: true, stock: true, featuredImage: true, gallery: true, variants: true },
  } as any);
  for (const doc of res.docs as Doc[]) map.set(String(doc.id), toPricingProduct(doc));
  return map;
}

async function loadZones(payload: Payload, req?: PayloadRequest) {
  const config = await payload.findGlobal({ slug: 'shipping', depth: 0, overrideAccess: true, req });
  return shippingZones(config);
}

export type Quote = { zones?: Zone[]; lines: PricedLine[]; totals: CartTotals };

export async function quoteCart(payload: Payload, lines: LineInput[], locale: Locale): Promise<Quote> {
  const products = await loadPricingProducts(payload, lines.map((l) => l.productId), locale);
  const priced = priceLines(lines, products);
  return { lines: priced, totals: computeTotals(priced), zones: await loadZones(payload) };
}

// ---------------------------------------------------------------------------
// Đặt hàng
// ---------------------------------------------------------------------------

export type PlaceOrderResult =
  | { ok: true; shippingFee?: number | null; orderId: number | string; orderNumber: string; total: number; paymentMethod: string; duplicate: boolean; slugs: string[] }
  | { ok: false; code: 'INVALID_LINES' | 'PRICE_CHANGED'; quote: Quote };

export class TooManyOrdersError extends Error {
  constructor() {
    super('Quá nhiều đơn từ cùng số điện thoại');
    this.name = 'TooManyOrdersError';
  }
}

/** Số đơn web tối đa cho một SĐT trong cửa sổ thời gian (lớp rate limit lưu trong DB, đúng cả khi nhiều instance). */
export const PHONE_LIMIT = { max: 3, windowMs: 10 * 60_000 };

async function findByCheckoutKey(payload: Payload, checkoutKey: string, req?: PayloadRequest) {
  const res = await payload.find({
    collection: 'orders',
    where: { checkoutKey: { equals: checkoutKey } },
    limit: 1,
    depth: 0,
    overrideAccess: true,
    req,
  });
  return res.docs[0] as Doc | undefined;
}

const isUniqueViolation = (err: unknown) => {
  const e = err as { code?: string; cause?: { code?: string }; message?: string } | null;
  return e?.code === '23505' || e?.cause?.code === '23505' || /checkout_key|unique/i.test(e?.message ?? '');
};

const duplicateResult = (doc: Doc): PlaceOrderResult => ({
  ok: true,
  orderId: doc.id,
  shippingFee: doc.shippingFee ?? null,
  orderNumber: String(doc.orderNumber),
  total: Number(doc.total) || 0,
  paymentMethod: String(doc.paymentMethod),
  duplicate: true,
  slugs: [],
});

/**
 * Tạo đơn trong MỘT transaction: khoá sản phẩm → đọc lại giá/tồn kho → kiểm tra → trừ kho → tạo order
 * (hook của Orders sinh mã đơn, audit log và xếp email Resend vào hàng đợi – cùng transaction).
 * Lỗi bất kỳ → rollback toàn bộ (không trừ kho, không có đơn, không có email).
 */
export async function placeOrder(payload: Payload, data: CheckoutData): Promise<PlaceOrderResult> {
  // 1) Chống gửi trùng: cùng checkoutKey → trả lại đơn đã tạo.
  const existing = await findByCheckoutKey(payload, data.checkoutKey);
  if (existing) return duplicateResult(existing);

  // 2) Giới hạn theo SĐT.
  const recent = await payload.count({
    collection: 'orders',
    where: {
      and: [
        { 'customer.phone': { equals: data.phone } },
        { source: { equals: 'website' } },
        { createdAt: { greater_than: new Date(Date.now() - PHONE_LIMIT.windowMs).toISOString() } },
      ],
    },
    overrideAccess: true,
  });
  if (recent.totalDocs >= PHONE_LIMIT.max) throw new TooManyOrdersError();

  const req = await createLocalReq({ context: { checkout: true } }, payload);
  const started = await initTransaction(req);
  try {
    const ids = [...new Set(data.lines.map((l) => l.productId).filter(isNumericId))].map(Number);
    await lockProducts(payload, req, ids);

    const products = await loadPricingProducts(payload, data.lines.map((l) => l.productId), data.locale, req);
    const priced = priceLines(data.lines, products);
    const zones = data.destination ? await loadZones(payload, req) : [];
    const fee = data.destination ? shippingFee(zones, data.destination, computeTotals(priced).subtotal) : null;
    const totals = computeTotals(priced, fee ?? 0);
    const quote = { lines: priced, totals };

    if (priced.some((l) => l.error)) {
      if (started) await killTransaction(req);
      return { ok: false, code: 'INVALID_LINES', quote };
    }
    if (totals.total !== data.expectedTotal || (data.expectedShippingFee !== undefined && fee !== data.expectedShippingFee)) {
      if (started) await killTransaction(req);
      return { ok: false, code: 'PRICE_CHANGED', quote };
    }

    // 3) Trừ kho (chỉ dòng có theo dõi số lượng).
    const deductions: StockDeduction[] = [];
    // Sổ tồn kho của đơn (= đúng phần đã trừ) → huỷ / xoá đơn trong admin sẽ hoàn lại chính xác.
    const applied: StockChange[] = [];
    for (const line of priced) {
      const product = products.get(line.productId)!;
      if (line.variantCode) {
        const v = product.variants.find((x) => x.code === line.variantCode) as ServerVariant | undefined;
        if (v && typeof v.stock === 'number' && v.rowId) {
          deductions.push({ productId: Number(product.id), variantRowId: v.rowId, qty: line.qty });
          applied.push({ productId: Number(product.id), variantCode: line.variantCode, delta: line.qty });
        }
      } else if (typeof product.stock === 'number') {
        deductions.push({ productId: Number(product.id), qty: line.qty });
        applied.push({ productId: Number(product.id), variantCode: null, delta: line.qty });
      }
    }
    await deductStock(payload, req, deductions);

    // 4) Tạo đơn (trạng thái "Mới", chờ thanh toán). Đơn giá do server tính, truyền thẳng để hook không tính lại.
    const lead = await checkoutLead(req, data);
    const order = (await payload.create({
      collection: 'orders',
      req,
      overrideAccess: true,
      depth: 0,
      data: {
        source: 'website',
        lead,
        checkoutKey: data.checkoutKey,
        status: 'new',
        paymentStatus: 'pending',
        paymentMethod: data.paymentMethod,
        language: data.locale,
        customer: {
          name: data.name,
          phone: data.phone,
          ...(data.email ? { email: data.email } : {}),
          address: data.address,
        },
        items: priced.map((l) => ({
          product: Number(l.productId),
          variantCode: l.variantCode,
          description: [l.name, l.variantLabel ? `(${l.variantLabel})` : '', l.code ? `– ${l.code}` : ''].filter(Boolean).join(' '),
          quantity: l.qty,
          unitPrice: l.unitPrice,
        })),
        shippingFee: fee,
        discount: 0,
        stockLedger: applyToLedger([], applied),
        ...(data.note ? { notes: data.note } : {}),
      } as any,
    })) as Doc;

    if (started) await commitTransaction(req);
    return {
      ok: true,
      orderId: order.id,
      shippingFee: fee,
      orderNumber: String(order.orderNumber),
      total: Number(order.total) || totals.total,
      paymentMethod: data.paymentMethod,
      duplicate: false,
      slugs: [...new Set(priced.map((l) => l.slug).filter(Boolean))],
    };
  } catch (err) {
    if (started) await killTransaction(req);
    // Hai request cùng checkoutKey chạy song song: request thua gặp lỗi unique → trả đơn của request thắng.
    if (isUniqueViolation(err)) {
      const dup = await findByCheckoutKey(payload, data.checkoutKey);
      if (dup) return duplicateResult(dup);
    }
    if (err instanceof InsufficientStockError) {
      const quote = await quoteCart(payload, data.lines, data.locale);
      return { ok: false, code: 'INVALID_LINES', quote };
    }
    throw err;
  }
}
