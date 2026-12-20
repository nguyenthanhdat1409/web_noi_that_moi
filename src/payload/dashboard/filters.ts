import type { Where } from 'payload';
import { stringify } from 'qs-esm';

// Đơn chờ thanh toán còn hiệu lực (bỏ đơn đã huỷ).
export const PENDING_WHERE: Where = { and: [{ paymentStatus: { equals: 'pending' } }, { status: { not_equals: 'cancelled' } }] };

// Tạo liên kết từ chính điều kiện dùng để đếm trên server.
export function listHref(collection: string, where: Where, sort?: string) {
  return `/admin/collections/${collection}?${stringify({ where, sort }, { encodeValuesOnly: true })}`;
}

export function appointmentWhere(start: string, end: string, status: 'today' | 'upcoming'): Where {
  return {
    and: [
      { scheduledAt: { greater_than_equal: start } },
      { scheduledAt: { less_than: end } },
      { status: status === 'today' ? { not_equals: 'cancelled' } : { in: ['scheduled', 'confirmed'] } },
    ],
  };
}
