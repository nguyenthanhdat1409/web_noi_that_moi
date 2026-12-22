import { APIError, type CollectionAfterChangeHook, type CollectionAfterDeleteHook, type CollectionBeforeChangeHook, type PayloadRequest } from 'payload';
import { isAdminUser } from '../access';
import { lockLead } from '../../lib/booking/locks';

type Id = string | number;
const relId = (value: unknown) => (value && typeof value === 'object' && 'id' in value ? value.id : value) as Id | null | undefined;

// Do not let a manually supplied relationship ID bypass assigned-only access.
export const checkLeadScope: CollectionBeforeChangeHook = async ({ req, data, originalDoc }) => {
  const id = relId(data.lead);
  if (!id || !req.user || isAdminUser(req) || String(id) === String(relId(originalDoc?.lead))) return data;
  const lead = await req.payload.findByID({
    collection: 'leads', id, req, depth: 0, overrideAccess: false, disableErrors: true, select: { status: true },
  });
  if (!lead) throw new APIError(req.i18n.language === 'en' ? 'Lead unavailable' : 'Không có quyền chọn khách hàng này', 403, undefined, true);
  return data;
};

async function sync(req: PayloadRequest, id: Id, event: string) {
  await lockLead(req, id);
  const overrideAccess = !req.user;
  const lead = await req.payload.findByID({
    collection: 'leads', req, id, depth: 0, overrideAccess, disableErrors: true, select: { status: true },
  });
  if (!lead || lead.status === 'converted') return;
  let status: 'booked' | 'visited' | 'contacted';
  if (event === 'visited') status = 'visited';
  else if (event === 'scheduled' || event === 'confirmed') status = 'booked';
  else {
    if (event === 'unlink' && lead.status !== 'booked') return;
    // Cancelling one of several bookings must not clear another active visit.
    const { totalDocs } = await req.payload.count({
      collection: 'appointments', req, overrideAccess: true,
      where: { and: [{ lead: { equals: id } }, { status: { in: ['scheduled', 'confirmed'] } }] },
    });
    status = totalDocs ? 'booked' : 'contacted';
  }
  if (status !== lead.status) {
    // Go through Leads.beforeChange for statusHistory, actor and audit.
    await req.payload.update({ collection: 'leads', id, req, overrideAccess, depth: 0, data: { status } });
  }
}

export const syncAppointmentLead: CollectionAfterChangeHook = async ({ doc, previousDoc, req }) => {
  const id = relId(doc.lead);
  const old = relId(previousDoc?.lead);
  const changed = String(old) !== String(id);
  if (changed && old) await sync(req, old, 'unlink');
  if (id && (changed || previousDoc?.status !== doc.status)) await sync(req, id, doc.status);
  return doc;
};

export const detachAppointmentLead: CollectionAfterDeleteHook = async ({ doc, req }) => {
  const id = relId(doc.lead);
  if (id) await sync(req, id, 'unlink');
  return doc;
};
