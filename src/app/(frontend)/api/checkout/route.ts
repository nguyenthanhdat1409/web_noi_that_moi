import { revalidatePath } from 'next/cache';
import { getPayload } from 'payload';
import config from '@payload-config';
import { handleCheckout } from '@/lib/checkout/handler';
import { getSiteSettings } from '@/lib/cms';
import { createRateLimiter } from '@/lib/checkout/rateLimit';
import { placeOrder, TooManyOrdersError } from '@/lib/checkout/server';

export const dynamic = 'force-dynamic';

// 5 lần gửi / 10 phút / IP (mỗi instance). Lớp giới hạn theo SĐT nằm trong DB (xem placeOrder).
const limiter = createRateLimiter({ limit: 5, windowMs: 10 * 60_000 });

/** Đặt hàng từ giỏ: validate (zod) → rate limit → server tính lại giá + kiểm tra tồn kho → tạo đơn trong transaction. */
export async function POST(request: Request) {
  return handleCheckout(request, {
    limiter,
    getBank: async (locale) => (await getSiteSettings(locale))?.bankTransfer,
    placeOrder: async (data) => placeOrder(await getPayload({ config }), data),
    revalidate: () => revalidatePath('/', 'layout'),
    isTooManyOrders: (err) => err instanceof TooManyOrdersError,
    logError: (err) => console.error('[checkout] tạo đơn lỗi', err),
  });
}
