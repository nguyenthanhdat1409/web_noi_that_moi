import type { PayloadRequest } from 'payload';
import { normalizePhone } from '../phone';
import { lockKey } from '../booking/locks';
import type { CheckoutData } from '../checkout/schema';

export async function checkoutLead(req: PayloadRequest, customer: Pick<CheckoutData, 'phone' | 'name' | 'email' | 'locale'>) {
  const phone = normalizePhone(customer.phone);
  // Two checkouts can share a phone even when they lock different products.
  await lockKey(req, `checkout-lead:${phone}`);
  const { docs } = await req.payload.find({
    collection: 'leads', req, depth: 0, overrideAccess: true,
    where: { phone: { equals: phone } }, sort: '-id', limit: 1, select: { status: true },
  });
  if (docs[0]) return docs[0].id;
  const lead = await req.payload.create({
    collection: 'leads', req, overrideAccess: true, depth: 0,
    context: { suppressLeadEmails: true },
    data: {
      type: 'consult', source: 'website', status: 'new', phone,
      name: customer.name, language: customer.locale, ...(customer.email ? { email: customer.email } : {}),
    },
  });
  return lead.id;
}
