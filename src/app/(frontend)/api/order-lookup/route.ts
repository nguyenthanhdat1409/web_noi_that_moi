import { createHmac } from 'node:crypto';
import { getPayloadClient } from '@/lib/cms';
import { clientIp, createRateLimiter } from '@/lib/checkout/rateLimit';
import { lookupInput, publicOrder } from '@/lib/orders/lookup';

const limiter = createRateLimiter({ limit: 12, windowMs: 60_000 });
const reply = (status: number, result: unknown = null) =>
  Response.json(result, { status, headers: { 'Cache-Control': 'private, no-store' } });

export async function POST(request: Request) {
  const ip = clientIp(request.headers);
  if (!limiter.hit(ip).ok) return reply(429);
  if (!request.headers.get('content-type')?.startsWith('application/json') || Number(request.headers.get('content-length')) > 1024) return reply(400);
  const input = lookupInput(await request.json().catch(() => null));
  if (!input) return reply(404);
  try {
    const payload = await getPayloadClient();
    // All instances share these ten-minute counters. Store only opaque, temporary keys.
    const key = (s: string) => createHmac('sha256', payload.secret).update('lookup:' + s).digest('hex');
    const counts = await payload.db.pool.query(
      `WITH cleanup AS (DELETE FROM order_lookup_limits WHERE expires_at < now() - interval '10 minutes')
       INSERT INTO order_lookup_limits AS l (key, hits, expires_at)
       VALUES ($1,1,now()+interval '10 minutes'), ($2,1,now()+interval '10 minutes')
       ON CONFLICT (key) DO UPDATE SET
         hits = CASE WHEN l.expires_at < now() THEN 1 ELSE l.hits+1 END,
         expires_at = CASE WHEN l.expires_at < now() THEN excluded.expires_at ELSE l.expires_at END
       RETURNING key, hits`, [key('ip:' + ip), key('order:' + input.orderNumber)]);
    if (counts.rows.some(row => row.hits > (row.key === key('ip:' + ip) ? 35 : 8))) return reply(429);
    const { docs } = await payload.find({
      collection: 'orders', overrideAccess: true, limit: 1, depth: 1,
      locale: request.headers.get('accept-language') === 'en' ? 'en' : 'vi',
      where: { orderNumber: { equals: input.orderNumber } },
      select: { customer: { phone: true }, orderNumber: true, status: true, paymentStatus: true, items: { product: true, quantity: true } },
      populate: { products: { name: true, code: true } },
    });
    const result = publicOrder(docs[0], input);
    return result ? reply(200, result) : reply(404);
  } catch {
    return reply(503);
  }
}
