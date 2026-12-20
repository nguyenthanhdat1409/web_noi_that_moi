import { afterEach, describe, expect, it, vi } from 'vitest';
import { parse } from 'qs-esm';
import type { Payload, PayloadRequest, TypedUser } from 'payload';
import { getAdminNotifications, vnTodayRange } from './notifications';
import { getDashboardStats, parseDashboardQuery } from './stats';

const filters = (href: string) => parse(href.split('?')[1], { depth: 10 }).where;
const pending = { and: [{ paymentStatus: { equals: 'pending' } }, { status: { not_equals: 'cancelled' } }] };

describe('Bộ lọc danh sách admin', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it('chuông bỏ đơn huỷ và dùng cùng bộ lọc cho liên kết Xem', async () => {
    const find = vi.fn(async (_args: { collection: string; where: unknown }) => ({ docs: [], totalDocs: 1 }));
    const data = await getAdminNotifications({ payload: { find } } as unknown as PayloadRequest);
    expect(find.mock.calls.find(([q]) => q.collection === 'orders')?.[0].where).toEqual(pending);
    expect(filters(data.orders.href)).toEqual(pending);
  });

  it('Xem lịch hôm nay giữ đúng mốc giờ Việt Nam và bỏ lịch huỷ', async () => {
    vi.useFakeTimers().setSystemTime(new Date('2026-12-18T18:00:00Z'));
    const { start, end } = vnTodayRange(new Date());
    const find = vi.fn(async (_args: { collection: string; where: unknown }) => ({ docs: [], totalDocs: 1 }));
    const data = await getAdminNotifications({ payload: { find } } as unknown as PayloadRequest);
    const expected = { and: [{ scheduledAt: { greater_than_equal: start } }, { scheduledAt: { less_than: end } }, { status: { not_equals: 'cancelled' } }] };
    expect(find.mock.calls.find(([q]) => q.collection === 'appointments')?.[0].where).toEqual(expected);
    expect(filters(data.appointments.href)).toEqual(expected);
  });

  it('cảnh báo 24 giờ chỉ mở lịch đã đặt hoặc đã xác nhận', async () => {
    const payload = { count: async () => ({ totalDocs: 1 }), find: async () => ({ docs: [], totalDocs: 0 }) };
    const stats = await getDashboardStats(payload as unknown as Payload, { roles: ['admin'] } as TypedUser, parseDashboardQuery({}), new Date('2026-12-18T18:00:00Z'));
    expect(filters(stats.alerts.find((a) => a.key === 'upcomingAppointments')!.href)).toEqual({
      and: [
        { scheduledAt: { greater_than_equal: '2026-12-18T18:00:00.000Z' } },
        { scheduledAt: { less_than: '2026-12-19T18:00:00.000Z' } },
        { status: { in: ['scheduled', 'confirmed'] } },
      ],
    });
  });
});
