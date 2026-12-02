// Tự giao người phụ trách cho lead / lịch hẹn / đơn hàng ĐẾN TỪ WEBSITE (không có người đăng nhập).
// Tạo trong admin thì giữ nguyên quy tắc cũ (Sale tạo → tự giao cho mình; Admin tự chọn).
// Quy tắc chọn người: src/lib/assign/pick.ts. Email "bạn được giao" gửi qua hook email sẵn có.
import type { CollectionBeforeChangeHook, PayloadRequest, Where } from 'payload';
import { normalizePhone } from '../../lib/phone';
import { pickAssignee, type StaffLoad } from '../../lib/assign/pick';

type Slug = 'leads' | 'orders' | 'appointments';
type Id = number | string;

const relId = (v: unknown): Id | null =>
  v && typeof v === 'object' && 'id' in v ? (v as { id: Id }).id : ((v as Id | null | undefined) ?? null);

const PHONE_FIELD: Record<Slug, string> = { leads: 'phone', orders: 'customer.phone', appointments: 'phone' };
/** Việc còn "mở" của mỗi loại (đếm để chia đều). */
const OPEN: Record<Slug, Where> = {
  leads: { status: { in: ['new', 'contacted', 'booked'] } },
  orders: { status: { in: ['new', 'processing', 'delivering'] } },
  appointments: { status: { in: ['scheduled', 'confirmed'] } },
};
const SLUGS: Slug[] = ['leads', 'orders', 'appointments'];

async function previousOwners(req: PayloadRequest, phone: string | null, leadId: Id | null): Promise<Id[]> {
  const out: Id[] = [];
  if (leadId) {
    try {
      const lead = await req.payload.findByID({ collection: 'leads', id: leadId, depth: 0, overrideAccess: true, req });
      const a = relId((lead as { assignedTo?: unknown }).assignedTo);
      if (a) out.push(a);
    } catch {
      /* lead đã bị xoá */
    }
  }
  if (!phone) return out;
  const found = await Promise.all(
    SLUGS.map((collection) =>
      req.payload.find({
        collection,
        where: { and: [{ [PHONE_FIELD[collection]]: { equals: phone } }, { assignedTo: { exists: true } }] },
        sort: '-createdAt',
        limit: 1,
        depth: 0,
        overrideAccess: true,
        req,
        select: { assignedTo: true, createdAt: true },
      } as Parameters<typeof req.payload.find>[0]),
    ),
  );
  const latest = found
    .map((r) => r.docs[0] as { assignedTo?: unknown; createdAt?: string } | undefined)
    .filter((d): d is { assignedTo?: unknown; createdAt?: string } => !!d)
    .sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));
  for (const d of latest) {
    const a = relId(d.assignedTo);
    if (a) out.push(a);
  }
  return out;
}

async function salesLoad(req: PayloadRequest): Promise<{ staffIds: Id[]; sales: StaffLoad[] }> {
  const users = await req.payload.find({
    collection: 'users',
    where: { roles: { in: ['sale', 'admin'] } },
    limit: 200,
    depth: 0,
    overrideAccess: true,
    req,
    select: { roles: true },
  } as Parameters<typeof req.payload.find>[0]);
  const docs = users.docs as unknown as { id: Id; roles?: string[] | null }[];
  const saleIds = docs.filter((u) => u.roles?.includes('sale') && !u.roles?.includes('admin')).map((u) => u.id);
  const sales = await Promise.all(
    saleIds.map(async (id): Promise<StaffLoad> => {
      const counts = await Promise.all(
        SLUGS.map((collection) => req.payload.count({ collection, where: { and: [{ assignedTo: { equals: id } }, OPEN[collection]] }, overrideAccess: true, req })),
      );
      const last = await Promise.all(
        SLUGS.map((collection) =>
          req.payload.find({ collection, where: { assignedTo: { equals: id } }, sort: '-createdAt', limit: 1, depth: 0, overrideAccess: true, req, select: { createdAt: true } } as Parameters<typeof req.payload.find>[0]),
        ),
      );
      const lastAssignedAt = last.map((r) => String((r.docs[0] as { createdAt?: string } | undefined)?.createdAt ?? '')).sort().pop() || null;
      return { id, open: counts.reduce((n, c) => n + c.totalDocs, 0), lastAssignedAt };
    }),
  );
  return { staffIds: docs.map((u) => u.id), sales };
}

export const autoAssignBeforeChange =
  (collection: Slug): CollectionBeforeChangeHook =>
  async ({ data, operation, req }) => {
    if (operation !== 'create' || data.assignedTo || req.user) return data;
    try {
      const rawPhone = collection === 'orders' ? data.customer?.phone : data.phone;
      const phone = rawPhone ? normalizePhone(String(rawPhone)) : null;
      const leadId = collection === 'leads' ? null : relId(data.lead);
      const [previous, load] = await Promise.all([previousOwners(req, phone, leadId), salesLoad(req)]);
      const assignee = pickAssignee({ previous, ...load });
      if (assignee !== null) data.assignedTo = assignee;
    } catch (err) {
      // Không chặn khách đặt hàng / đặt lịch chỉ vì không giao được người: Admin vẫn thấy và giao tay.
      req.payload.logger.warn({ err, msg: `autoAssign(${collection}) thất bại` });
    }
    return data;
  };
