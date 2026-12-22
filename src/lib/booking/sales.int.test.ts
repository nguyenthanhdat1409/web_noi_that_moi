// Run only with the migrated integration database. All records share one rolled-back transaction.
import { createLocalReq, getPayload, initTransaction, killTransaction } from 'payload';
import { expect, it } from 'vitest';
import { checkoutLead } from '../orders/checkoutLead';

it('persists appointment transitions, lead joins and checkout matching in one Payload transaction', async () => {
  const payload = await getPayload({ config: (await import('@payload-config')).default });
  const req = await createLocalReq({ context: { skipEmails: true } }, payload);
  if (!await initTransaction(req)) throw new Error('Test requires a rollback transaction');
  try {
    const phone = '09' + String(Date.now()).slice(-8);
    const customer = { name: 'Test', phone, locale: 'en' as const, email: undefined };
    const lead = await checkoutLead(req, customer);
    expect(await checkoutLead(req, { ...customer, phone: '+84' + phone.slice(1) })).toBe(lead);
    const appointment = await payload.create({
      req, collection: 'appointments', depth: 0,
      data: { customerName: customer.name, lead, phone, status: 'scheduled', scheduledAt: '2025-01-01T02:00:00Z' },
    });
    const order = await payload.create({
      req, collection: 'orders', depth: 0,
      data: { lead, customer: { name: customer.name, phone }, items: [{ quantity: 3, unitPrice: 100000 }], status: 'new', paymentStatus: 'pending' },
    });
    expect(order.total).toBe(300000);
    const read = () => payload.findByID({ req, collection: 'leads', id: lead, depth: 0 });
    expect(await read()).toMatchObject({ status: 'booked', appointments: { docs: [appointment.id] }, orders: { docs: [order.id] } });
    const change = (status: 'cancelled' | 'visited') =>
      payload.update({ req, collection: 'appointments', id: appointment.id, depth: 0, data: { status } });
    await change('cancelled');
    expect((await read()).statusHistory?.at(-1)).toMatchObject({ from: 'booked', to: 'contacted' });
    await change('visited');
    expect((await read()).status).toBe('visited');
    await payload.update({ req, collection: 'leads', id: lead, data: { status: 'converted' } });
    await change('cancelled');
    expect((await read()).status).toBe('converted');
  } finally {
    await killTransaction(req);
  }
});
