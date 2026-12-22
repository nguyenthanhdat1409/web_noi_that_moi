import { describe, expect, it, vi } from 'vitest';
import type { FormState, PayloadRequest } from 'payload';
import { schedule, slotStart } from './schedule';
import { calendarFile } from './calendar';
import { checkoutLead } from '../orders/checkoutLead';
import { liveAmount } from '../orders/totals';
import { checkLeadScope, syncAppointmentLead } from '@/payload/hooks/appointmentLead';
import { Leads } from '@/payload/collections/Leads';
import { Orders } from '@/payload/collections/Orders';

vi.mock('./locks', () => ({ lockKey: vi.fn(), lockLead: vi.fn() }));

describe('Showroom slots', () => {
  it('uses VN days, closures, full hours and a 30-day window over New Year', () => {
    const days = schedule({
      bookingCapacity: 2,
      openingHours: [{ dayOfWeek: '5', closed: true }, { dayOfWeek: '6', open: 9.5, close: 11.5 }],
      bookingClosures: [{ date: '2027-01-03' }],
    }, slotStart('2026-12-31', '09:00'), [
      { scheduledAt: '2026-12-31T03:00:00Z' }, { scheduledAt: '2026-12-31T03:20:00Z' }, { scheduledAt: '2026-12-31T04:00:00Z' },
    ]);
    expect(days).toHaveLength(30);
    expect(days[29].iso).toBe('2027-01-29');
    expect(days[0].slots.slice(0, 2)).toEqual([{ time: '10:00', full: true }, { time: '11:00', full: false }]);
    expect(days[1].slots).toEqual([]);
    expect(days[2].slots).toEqual([{ time: '10:00', full: false }]);
    expect(days[3].slots).toEqual([]);
    expect(schedule({}, Date.parse('2026-12-31T17:00Z'))[0].iso).toBe('2027-01-01');
  });
  it('creates an escaped one-hour UTC calendar event', () => {
    const ics = calendarFile(slotStart('2027-01-02', '09:00'), 'Xem showroom', 'A, B', 'Ghế\r\nEND:VEVENT;' + 'Đ'.repeat(100));
    expect(ics).toContain('DTSTART:20270102T020000Z\r\nDTEND:20270102T030000Z');
    expect(ics).toContain('LOCATION:A\\, B');
    expect(ics).toContain('Ghế\\nEND:VEVENT\\;');
    expect(ics.split('\r\n').every((line) => Buffer.byteLength(line) <= 75)).toBe(true);
  });
});

describe('Orders', () => {
  const form = {
    items: { rows: [{}, {}] }, 'items.0.quantity': { value: 3 }, 'items.0.unitPrice': { value: 100000 },
    'items.1.quantity': { value: 2 }, 'items.1.unitPrice': { value: 20000 },
    shippingFee: { value: 5000 }, discount: { value: 10000 },
  } as unknown as FormState;
  it('uses the current form, clamps discounts, and recalculates tampered values on save', async () => {
    expect(liveAmount(form, 'items.0.lineTotal')).toBe(300000);
    expect(liveAmount(form, 'total')).toBe(335000);
    expect(liveAmount({ ...form, discount: { value: 999999 } }, 'total')).toBe(0);
    const data = await Orders.hooks!.beforeChange![1]({
      req: {}, operation: 'update', originalDoc: { shippingFee: 5000 },
      data: { total: 1, discount: 10000, items: [{ quantity: 3, unitPrice: 100000, lineTotal: 1 }] },
    } as never);
    expect(data).toMatchObject({ total: 295000, items: [{ lineTotal: 300000 }] });
  });
  it.each(['completed', 'cancelled'])('blocks changes to %s items, even on a reopen', async (status) => {
    await expect(Orders.hooks!.beforeChange![1]({
      req: { i18n: { language: 'en' } }, operation: 'update', originalDoc: { status, items: [{ quantity: 2 }] },
      data: { status: 'new', items: [{ quantity: 3 }] },
    } as never)).rejects.toThrow(/locked/);
  });
  it('looks up the normalized phone first, then creates only when absent', async () => {
    const find = vi.fn().mockResolvedValueOnce({ docs: [{ id: 42 }] }).mockResolvedValue({ docs: [] });
    const create = vi.fn().mockResolvedValue({ id: 43 });
    const req = { payload: { find, create } } as unknown as PayloadRequest;
    const input = { name: 'An', phone: '+84 901 234 567', locale: 'en' as const, email: undefined };
    expect(await checkoutLead(req, input)).toBe(42);
    expect(find.mock.calls[0][0].where.phone.equals).toBe('0901234567');
    expect(create).not.toHaveBeenCalled();
    expect(await checkoutLead(req, input)).toBe(43);
    expect(create).toHaveBeenCalledWith(expect.objectContaining({
      req, context: { suppressLeadEmails: true }, data: expect.objectContaining({ source: 'website', language: 'en', phone: '0901234567' }),
    }));
  });
});

describe('Appointment hooks', () => {
  it('syncs through the actual lead history hook and preserves converted leads', async () => {
    let lead = { status: 'new', statusHistory: [] };
    const req = { user: { id: 3, roles: ['sale'] }, payload: {
      findByID: vi.fn(async () => lead),
      count: vi.fn().mockResolvedValueOnce({ totalDocs: 1 }).mockResolvedValue({ totalDocs: 0 }),
      update: vi.fn(async ({ data }) => {
        lead = await Leads.hooks!.beforeChange![0]({ originalDoc: lead, operation: 'update', req, data } as never);
      }),
    } };
    const change = (status: string) => syncAppointmentLead({ req, doc: { status, lead: { id: 5 } } } as never);
    await change('scheduled');
    await change('confirmed');
    await change('cancelled');
    expect(lead.status).toBe('booked');
    await change('cancelled');
    await change('visited');
    expect(lead.statusHistory).toMatchObject([
      { from: 'new', to: 'booked', by: 3 }, { from: 'booked', to: 'contacted' }, { from: 'contacted', to: 'visited' },
    ]);
    lead.status = 'converted';
    for (const status of ['scheduled', 'visited', 'cancelled']) await change(status);
    expect(req.payload.update).toHaveBeenCalledTimes(3);
    expect(req.payload.update).toHaveBeenCalledWith(expect.objectContaining({ overrideAccess: false }));
  });
  it('rejects attaching a lead outside the assigned scope', async () => {
    const req = { user: { id: 3, roles: ['sale'] }, i18n: { language: 'en' }, payload: { findByID: vi.fn().mockResolvedValue(null) } };
    await expect(checkLeadScope({ req, data: { lead: 4 } } as never)).rejects.toThrow('Lead unavailable');
    expect(req.payload.findByID).toHaveBeenCalledWith(expect.objectContaining({ overrideAccess: false }));
  });
});
