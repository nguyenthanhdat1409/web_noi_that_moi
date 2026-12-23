// Xử lý request POST /api/checkout – tách khỏi route để test được (truyền deps giả).
import type { PlaceOrderResult } from './server';
import { approvedBank, type BankInfo } from './bankTransfer';
import { checkoutSchema, fieldErrors, type CheckoutData } from './schema';
import { clientIp, type RateLimiter } from './rateLimit';

export type CheckoutErrorCode =
  | 'RATE_LIMITED'
  | 'TOO_MANY_ORDERS'
  | 'INVALID_JSON'
  | 'VALIDATION'
  | 'INVALID_LINES'
  | 'PRICE_CHANGED'
  | 'SERVER_ERROR';

export type CheckoutDeps = {
  getBank: (locale: CheckoutData['locale']) => Promise<BankInfo | null | undefined>;
  placeOrder: (data: CheckoutData) => Promise<PlaceOrderResult>;
  limiter: RateLimiter;
  /** Làm mới cache ISR trang sản phẩm vừa bán (tồn kho đổi). */
  revalidate?: (slugs: string[]) => void;
  isTooManyOrders?: (err: unknown) => boolean;
  logError?: (err: unknown) => void;
};

const MAX_BODY = 32_000;

const json = (body: unknown, status: number, headers?: Record<string, string>) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store', ...headers } });

const fail = (code: CheckoutErrorCode, status: number, extra: Record<string, unknown> = {}, headers?: Record<string, string>) =>
  json({ ok: false, code, ...extra }, status, headers);

export async function handleCheckout(request: Request, deps: CheckoutDeps): Promise<Response> {
  const limit = deps.limiter.hit(clientIp(request.headers));
  if (!limit.ok) return fail('RATE_LIMITED', 429, { retryAfter: limit.retryAfter }, { 'Retry-After': String(limit.retryAfter) });

  const raw = await request.text().catch(() => '');
  if (!raw || raw.length > MAX_BODY) return fail('INVALID_JSON', 400);
  let body: unknown;
  try {
    body = JSON.parse(raw);
  } catch {
    return fail('INVALID_JSON', 400);
  }

  const parsed = checkoutSchema.safeParse(body);
  if (!parsed.success) return fail('VALIDATION', 400, { fields: fieldErrors(parsed.error) });
  const data = parsed.data;

  // Honeypot: bot điền ô ẩn → giả vờ thành công, không tạo đơn.
  if (data.website) return json({ ok: true, orderNumber: '', total: 0, paymentMethod: data.paymentMethod }, 201);

  try {
    if (data.paymentMethod === 'bank-transfer' && !approvedBank(await deps.getBank(data.locale))) {
      return fail('VALIDATION', 400, { fields: { paymentMethod: 'payment' } });
    }
    const result = await deps.placeOrder(data);
    if (!result.ok) return fail(result.code, 409, { quote: result.quote });
    if (!result.duplicate && result.slugs.length) {
      try {
        deps.revalidate?.(result.slugs);
      } catch {
        // Không làm hỏng đơn đã tạo vì lỗi làm mới cache.
      }
    }
    return json({ ok: true, orderNumber: result.orderNumber, total: result.total, shippingFee: result.shippingFee, paymentMethod: result.paymentMethod, duplicate: result.duplicate }, result.duplicate ? 200 : 201);
  } catch (err) {
    if (deps.isTooManyOrders?.(err)) return fail('TOO_MANY_ORDERS', 429);
    deps.logError?.(err);
    return fail('SERVER_ERROR', 500);
  }
}
