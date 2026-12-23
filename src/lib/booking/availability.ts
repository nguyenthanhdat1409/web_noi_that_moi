import type { Payload, PayloadRequest, Where } from 'payload';
import { capacity, schedule, slotHour, slotStart, vnDay } from './schedule';
import { lockKey } from './locks';

const activeBetween = (start: number, end: number): Where => ({
  and: [
    { status: { in: ['scheduled', 'confirmed'] } },
    { scheduledAt: { greater_than_equal: new Date(start).toISOString() } },
    { scheduledAt: { less_than: new Date(end).toISOString() } },
  ],
});

export async function availability(payload: Payload) {
  const now = Date.now();
  const [settings, visits] = await Promise.all([
    payload.findGlobal({ slug: 'site-settings', depth: 0 }),
    payload.find({
      collection: 'appointments', depth: 0, overrideAccess: true, pagination: false,
      where: activeBetween(now, slotStart(vnDay(now + 30 * 86400000), '00:00')),
      select: { scheduledAt: true },
    }),
  ]);
  return schedule(settings, now, visits.docs);
}

// Lock before counting, including when no appointment exists yet.
export async function canReserve(req: PayloadRequest, start: number, web: boolean, excludeId?: number) {
  const hour = slotHour(start);
  await lockKey(req, `showroom:${hour}`);
  const settings = await req.payload.findGlobal({ slug: 'site-settings', req, depth: 0 });
  if (web && !schedule(settings, Date.now()).some((day) =>
    day.slots.some(({ time }) => slotStart(day.iso, time) === start))) return false;
  const where = activeBetween(hour, hour + 3600000);
  if (excludeId) where.and!.push({ id: { not_equals: excludeId } });
  const { totalDocs } = await req.payload.count({ collection: 'appointments', where, req, overrideAccess: true });
  return totalDocs < capacity(settings);
}
