import { HOURS } from '@/data/site';
import type { SiteSetting } from '@/payload-types';

export type BookingSettings = Pick<SiteSetting, 'openingHours'> & {
  bookingCapacity?: number | null;
  bookingClosures?: { date: string }[] | null;
};
export type BookingDay = { iso: string; dow: number; slots: { time: string; full: boolean }[] };
export const SLOT_HOURS = [9, 10, 11, 14, 15, 16, 17, 18];
const HOUR = 3600000;
const DAY = 24 * HOUR;
export const slotStart = (iso: string, time: string) => Date.parse(`${iso}T${time}:00+07:00`);
export const slotHour = (ms: number) => Math.floor(ms / HOUR) * HOUR;
export const vnDay = (ms: number) => new Date(ms + 7 * HOUR).toISOString().slice(0, 10);
export const capacity = (s: BookingSettings) => Number.isInteger(s.bookingCapacity) && (s.bookingCapacity ?? 0) > 0 ? s.bookingCapacity! : 1;

export function schedule(settings: BookingSettings, now: number, appointments: { scheduledAt: string }[] = []): BookingDay[] {
  const hours = { ...HOURS };
  for (const row of settings.openingHours ?? []) {
    const day = Number(row.dayOfWeek);
    if (row.closed) hours[day] = null;
    else if (row.open != null && row.close != null) hours[day] = { open: row.open, close: row.close };
  }
  const closed = new Set(settings.bookingClosures?.map((row) => row.date));
  const taken = new Map<number, number>();
  for (const { scheduledAt } of appointments) {
    const key = slotHour(Date.parse(scheduledAt));
    taken.set(key, (taken.get(key) ?? 0) + 1);
  }
  return Array.from({ length: 30 }, (_, i) => {
    const iso = vnDay(now + i * DAY);
    const dow = new Date(iso).getUTCDay();
    const window = hours[dow];
    const slots = !window || closed.has(iso) ? [] : SLOT_HOURS
      .filter((hour) => hour >= window.open && hour + 1 <= window.close)
      .map((hour) => `${String(hour).padStart(2, '0')}:00`)
      .filter((time) => slotStart(iso, time) > now)
      .map((time) => ({ time, full: (taken.get(slotStart(iso, time)) ?? 0) >= capacity(settings) }));
    return { iso, dow, slots };
  });
}
