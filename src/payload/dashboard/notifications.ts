// GET /api/admin-notifications → dữ liệu chuông thông báo ở thanh trên admin, gộp trong MỘT request
// (trước đây trình duyệt gọi 3 API riêng: leads, orders, appointments → 3 lần xác thực + 3 lượt mạng).
// Đọc với overrideAccess:false nên vẫn tuân theo phân quyền Admin / Sale như cũ.
import { appointmentWhere, listHref, PENDING_WHERE } from './filters';
import type { Endpoint, PayloadRequest, Where } from 'payload';

const TZ = 'Asia/Ho_Chi_Minh';
const LIMIT = 4;

/** Đầu / cuối ngày hôm nay theo giờ Việt Nam (UTC+7, không có giờ mùa hè). */
export function vnTodayRange(now = new Date()) {
  const ymd = new Intl.DateTimeFormat('en-CA', { timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit' }).format(now);
  const start = new Date(`${ymd}T00:00:00+07:00`);
  return { start: start.toISOString(), end: new Date(start.getTime() + 86_400_000).toISOString() };
}

type List = { docs: Record<string, unknown>[]; totalDocs: number; href: string };
export type AdminNotifications = { leads: List; orders: List; appointments: List };

async function list(req: PayloadRequest, collection: 'leads' | 'orders' | 'appointments', where: Where, sort: string, select: Record<string, true>): Promise<List> {
  const href = listHref(collection, where, sort);
  try {
    const res = await req.payload.find({ collection, where, sort, limit: LIMIT, depth: 0, select, overrideAccess: false, user: req.user, req });
    return { href, docs: res.docs as unknown as Record<string, unknown>[], totalDocs: res.totalDocs };
  } catch {
    // Không có quyền đọc collection này (hoặc lỗi tạm thời): mục đó trống, các mục khác vẫn hiện.
    return { href, docs: [], totalDocs: 0 };
  }
}

export async function getAdminNotifications(req: PayloadRequest): Promise<AdminNotifications> {
  const { start, end } = vnTodayRange();
  const [leads, orders, appointments] = await Promise.all([
    list(req, 'leads', { status: { equals: 'new' } }, '-createdAt', { name: true, phone: true, createdAt: true }),
    list(req, 'orders', PENDING_WHERE, '-createdAt', { orderNumber: true, customer: true, total: true, createdAt: true }),
    list(
      req,
      'appointments',
      appointmentWhere(start, end, 'today'),
      'scheduledAt',
      { customerName: true, phone: true, scheduledAt: true },
    ),
  ]);
  return { leads, orders, appointments };
}

export const notificationsEndpoint: Endpoint = {
  path: '/admin-notifications',
  method: 'get',
  handler: async (req) => {
    if (!req.user) return Response.json({ message: 'Bạn cần đăng nhập.' }, { status: 401 });
    return Response.json(await getAdminNotifications(req), { headers: { 'Cache-Control': 'no-store' } });
  },
};
