import type { CollectionAfterChangeHook, PayloadRequest } from 'payload';
import type { EmailLocale } from '../../emails/types';
import { approvedBank } from '../../lib/checkout/bankTransfer';
import {
  adminUrl,
  APPOINTMENT_STATUS,
  eventText,
  formatDate,
  formatDateTime,
  getBrand,
  getSite,
  isEventEnabled,
  L,
  LEAD_TYPE,
  lineItems,
  money,
  ORDER_STATUS,
  PAYMENT_METHOD,
  rows,
  fill,
  type OrderItemDoc,
} from './build';
import { queueEmail, type RelatedDoc } from './queue';
import { getEmailSettings, type EmailSettingsDoc } from './settings';

type Id = number | string;
type UserDoc = { id: Id; name?: string | null; email?: string | null; roles?: string[] | null };

const relId = (v: unknown): Id | null =>
  v && typeof v === 'object' && 'id' in v ? (v as { id: Id }).id : ((v as Id | null | undefined) ?? null);
const sameId = (a: unknown, b: unknown) => String(relId(a) ?? '') === String(relId(b) ?? '');
const langOf = (v: unknown): EmailLocale => (v === 'en' ? 'en' : 'vi');
const STAFF_LOCALE: EmailLocale = 'vi';

async function getUser(req: PayloadRequest, id: Id | null): Promise<UserDoc | null> {
  if (!id) return null;
  try {
    return (await req.payload.findByID({ collection: 'users', id, depth: 0, overrideAccess: true, req })) as unknown as UserDoc;
  } catch {
    return null;
  }
}

async function productName(req: PayloadRequest, id: Id | null): Promise<string | null> {
  if (!id) return null;
  try {
    const p = (await req.payload.findByID({ collection: 'products', id, depth: 0, overrideAccess: true, req, locale: 'vi' })) as unknown as { name?: string };
    return p.name ?? null;
  } catch {
    return null;
  }
}

// Người nhận thông báo nội bộ: danh sách trong cấu hình (lọc theo loại) + mọi Admin (tuỳ chọn) + Sale phụ trách (tuỳ chọn).
async function staffRecipients(req: PayloadRequest, settings: EmailSettingsDoc, category: 'order' | 'lead' | 'appointment', assignee: UserDoc | null) {
  const list = (settings.staffRecipients ?? [])
    .filter((r) => !r.events?.length || r.events.includes(category))
    .map((r) => r.email);
  if (settings.notifyAdmins) {
    const admins = await req.payload.find({
      collection: 'users',
      where: { roles: { contains: 'admin' } },
      limit: 50,
      depth: 0,
      overrideAccess: true,
      req,
    });
    list.push(...admins.docs.map((u) => (u as unknown as UserDoc).email ?? ''));
  }
  if (settings.notifyAssignee !== false && assignee?.email) list.push(assignee.email);
  return list;
}

// Hook không bao giờ làm hỏng thao tác lưu: lỗi email chỉ ghi log.
const safe =
  (name: string, fn: CollectionAfterChangeHook): CollectionAfterChangeHook =>
  async (args) => {
    if (args.req.context?.skipEmails) return args.doc;
    try {
      await fn(args);
    } catch (err) {
      args.req.payload.logger.error({ err, msg: `[email] hook ${name} lỗi` });
    }
    return args.doc;
  };

// Báo cho người vừa được giao phụ trách (không báo nếu tự giao cho mình).
async function notifyAssignment(
  req: PayloadRequest,
  settings: EmailSettingsDoc,
  collection: RelatedDoc['relationTo'],
  doc: { id: Id; assignedTo?: unknown },
  previousDoc: { assignedTo?: unknown } | undefined,
  name: string,
  detailRows: { label: string; value: string }[],
) {
  if (!isEventEnabled(settings, 'assignedStaff')) return;
  if (!doc.assignedTo || sameId(doc.assignedTo, previousDoc?.assignedTo)) return;
  if (req.user && sameId(doc.assignedTo, req.user.id)) return;
  const assignee = await getUser(req, relId(doc.assignedTo));
  if (!assignee?.email) return;
  const brand = await getBrand(req, STAFF_LOCALE);
  const entity = L[STAFF_LOCALE].entity[collection];
  const { subject, intro } = eventText(settings, 'assignedStaff', STAFF_LOCALE, { entity, name });
  await queueEmail({
    req,
    event: 'assigned.staff',
    to: [assignee.email],
    locale: STAFF_LOCALE,
    subject,
    template: 'StaffNotification',
    props: {
      locale: STAFF_LOCALE,
      brand,
      preview: subject,
      heading: subject,
      intro: `Chào ${assignee.name || assignee.email},\n\n${intro}`,
      rows: [...detailRows, ...(req.user ? [{ label: 'Giao bởi', value: String((req.user as unknown as UserDoc).name || req.user.email || '') }] : [])],
      cta: { label: L[STAFF_LOCALE].openAdmin, url: adminUrl(collection, doc.id) },
    },
    related: { relationTo: collection, value: doc.id },
  });
}

/* ------------------------------- Đơn hàng ------------------------------- */

type OrderDoc = {
  id: Id;
  orderNumber?: string | null;
  customer?: { name?: string | null; phone?: string | null; email?: string | null; address?: string | null } | null;
  items?: OrderItemDoc[] | null;
  shippingFee?: number | null;
  discount?: number | null;
  total?: number | null;
  paymentMethod?: string | null;
  paymentStatus?: string | null;
  transferReference?: string | null;
  status?: string | null;
  assignedTo?: unknown;
  notes?: string | null;
  language?: string | null;
};

const orderTotals = (o: OrderDoc, locale: EmailLocale) => {
  const t = L[locale];
  return rows(
    [t.shipping, o.shippingFee === null
      ? (locale === 'vi' ? 'Showroom sẽ gọi báo phí' : 'The showroom will call with a quote')
      : money(o.shippingFee, locale)],
    ...(o.discount ? ([[t.discount, `-${money(o.discount, locale)}`]] as [string, unknown][]) : []),
    [o.shippingFee === null ? (locale === 'vi' ? 'Tạm tính' : 'Subtotal') : t.total, money(o.total, locale)],
  );
};

export const orderEmails = safe('orders', async ({ doc, previousDoc, operation, req }) => {
  const o = doc as OrderDoc;
  const prev = previousDoc as OrderDoc | undefined;
  const settings = await getEmailSettings(req, STAFF_LOCALE);
  const related: RelatedDoc = { relationTo: 'orders', value: o.id };
  const customerLocale = langOf(o.language);
  const name = o.customer?.name || '';
  const vars = { orderNumber: o.orderNumber, name };
  const assignee = await getUser(req, relId(o.assignedTo));

  if (operation === 'create') {
    // 1) Báo nội bộ
    if (isEventEnabled(settings, 'orderCreatedStaff')) {
      const t = L[STAFF_LOCALE];
      const brand = await getBrand(req, STAFF_LOCALE);
      const { subject, intro } = eventText(settings, 'orderCreatedStaff', STAFF_LOCALE, vars);
      await queueEmail({
        req,
        event: 'order.created.staff',
        to: await staffRecipients(req, settings, 'order', assignee),
        locale: STAFF_LOCALE,
        subject,
        template: 'StaffNotification',
        props: {
          locale: STAFF_LOCALE,
          brand,
          preview: `${subject} – ${money(o.total)}`,
          heading: subject,
          intro,
          rows: rows(
            [t.customer, name],
            [t.phone, o.customer?.phone],
            [t.email, o.customer?.email],
            [t.address, o.customer?.address],
            [t.payment, PAYMENT_METHOD.vi[o.paymentMethod ?? ''] ?? o.paymentMethod],
            [t.assignee, assignee?.name || assignee?.email],
            [t.note, o.notes],
          ),
          items: lineItems(o.items, STAFF_LOCALE),
          totals: orderTotals(o, STAFF_LOCALE),
          cta: { label: t.openAdmin, url: adminUrl('orders', o.id) },
        },
        related,
      });
    }

    // 2) Xác nhận cho khách
    if (o.customer?.email && isEventEnabled(settings, 'orderCreatedCustomer')) {
      const locale = customerLocale;
      const t = L[locale];
      const cs = await getEmailSettings(req, locale);
      const [brand, site] = await Promise.all([getBrand(req, locale), getSite(req, locale)]);
      const { subject, intro } = eventText(cs, 'orderCreatedCustomer', locale, vars);
      const bank = approvedBank(site.bankTransfer);
      const payment =
        o.paymentMethod === 'bank-transfer' && o.shippingFee !== null && bank
          ? {
              title: t.bankTitle,
              rows: rows([t.bank, bank.bankName], [t.account, bank.accountNumber], [t.accountName, bank.accountName]),
              note: bank.transferNote ? fill(bank.transferNote, { orderNumber: o.orderNumber }) : null,
            }
          : null;
      await queueEmail({
        req,
        event: 'order.created.customer',
        to: [o.customer.email],
        locale,
        subject,
        template: 'OrderConfirmation',
        props: {
          locale,
          brand,
          preview: subject,
          heading: subject,
          intro,
          rows: rows([t.orderNumber, o.orderNumber], [t.address, o.customer?.address], [t.payment, PAYMENT_METHOD[locale][o.paymentMethod ?? ''] ?? o.paymentMethod]),
          items: lineItems(o.items, locale),
          totals: orderTotals(o, locale),
          payment,
          cta: {
            label: locale === 'en' ? 'Track your order' : 'Tra cứu đơn hàng',
            url: new URL(locale === 'en' ? '/en/order-tracking' : '/tra-cuu-don-hang', brand.siteUrl).href,
          },
          footerNote: t.footer,
        },
        related,
      });
    }
    return;
  }

  // ---- Cập nhật ----
  const customerEmail = o.customer?.email;
  if (customerEmail && o.status && o.status !== prev?.status && isEventEnabled(settings, 'orderStatusCustomer')) {
    const allowed = settings.orderStatusCustomer?.statuses?.length ? settings.orderStatusCustomer.statuses : ['delivering', 'completed', 'cancelled'];
    if (allowed.includes(o.status)) {
      const locale = customerLocale;
      const t = L[locale];
      const cs = await getEmailSettings(req, locale);
      const status = ORDER_STATUS[locale][o.status] ?? o.status;
      const { subject, intro } = eventText(cs, 'orderStatusCustomer', locale, { ...vars, status });
      await queueEmail({
        req,
        event: 'order.status.customer',
        to: [customerEmail],
        locale,
        subject,
        template: 'CustomerNotification',
        props: {
          locale,
          brand: await getBrand(req, locale),
          preview: subject,
          heading: subject,
          intro,
          rows: rows([t.orderNumber, o.orderNumber], [t.status, status], [t.total, money(o.total, locale)]),
          footerNote: t.footer,
        },
        related,
      });
    }
  }

  if (customerEmail && o.paymentStatus === 'confirmed' && prev?.paymentStatus !== 'confirmed' && isEventEnabled(settings, 'orderPaymentCustomer')) {
    const locale = customerLocale;
    const t = L[locale];
    const cs = await getEmailSettings(req, locale);
    const { subject, intro } = eventText(cs, 'orderPaymentCustomer', locale, vars);
    await queueEmail({
      req,
      event: 'order.payment.customer',
      to: [customerEmail],
      locale,
      subject,
      template: 'CustomerNotification',
      props: {
        locale,
        brand: await getBrand(req, locale),
        preview: subject,
        heading: subject,
        intro,
        rows: rows([t.orderNumber, o.orderNumber], [t.total, money(o.total, locale)]),
        footerNote: t.footer,
      },
      related,
    });
  }

  const t = L[STAFF_LOCALE];
  await notifyAssignment(req, settings, 'orders', o, prev, o.orderNumber || `#${o.id}`, rows(
    [t.orderNumber, o.orderNumber],
    [t.customer, name],
    [t.phone, o.customer?.phone],
    [t.total, money(o.total)],
  ));
});

/* --------------------------------- Lead --------------------------------- */

type LeadDoc = {
  id: Id;
  type?: string | null;
  name?: string | null;
  phone?: string | null;
  email?: string | null;
  message?: string | null;
  product?: unknown;
  productText?: string | null;
  preferredDate?: string | null;
  preferredTime?: string | null;
  source?: string | null;
  assignedTo?: unknown;
  language?: string | null;
};

export const leadEmails = safe('leads', async ({ doc, previousDoc, operation, req }) => {
  const lead = doc as LeadDoc;
  const settings = await getEmailSettings(req, STAFF_LOCALE);
  const related: RelatedDoc = { relationTo: 'leads', value: lead.id };
  const t = L[STAFF_LOCALE];
  const product = lead.productText || (await productName(req, relId(lead.product)));
  const preferred = [lead.preferredTime, formatDate(lead.preferredDate)].filter(Boolean).join(' ');

  if (operation === 'create') {
    // Form đặt lịch showroom tạo lead + lịch hẹn: chỉ gửi email theo lịch hẹn để tránh trùng.
    if (req.context?.suppressLeadEmails) return;
    const assignee = await getUser(req, relId(lead.assignedTo));

    if (isEventEnabled(settings, 'leadCreatedStaff')) {
      const type = LEAD_TYPE.vi[lead.type ?? ''] ?? lead.type ?? '';
      const { subject, intro } = eventText(settings, 'leadCreatedStaff', STAFF_LOCALE, { name: lead.name, type });
      await queueEmail({
        req,
        event: 'lead.created.staff',
        to: await staffRecipients(req, settings, 'lead', assignee),
        locale: STAFF_LOCALE,
        subject,
        template: 'StaffNotification',
        props: {
          locale: STAFF_LOCALE,
          brand: await getBrand(req, STAFF_LOCALE),
          preview: `${subject} – ${lead.phone ?? ''}`,
          heading: subject,
          intro,
          rows: rows(
            [t.customer, lead.name],
            [t.phone, lead.phone],
            [t.email, lead.email],
            [t.type, type],
            [t.product, product],
            [t.preferred, preferred],
            [t.message, lead.message],
            [t.source, lead.source],
            [t.assignee, assignee?.name || assignee?.email],
          ),
          cta: { label: t.openAdmin, url: adminUrl('leads', lead.id) },
        },
        related,
      });
    }

    if (lead.email && isEventEnabled(settings, 'leadCreatedCustomer')) {
      const locale = langOf(lead.language);
      const lt = L[locale];
      const cs = await getEmailSettings(req, locale);
      const type = LEAD_TYPE[locale][lead.type ?? ''] ?? lead.type ?? '';
      const { subject, intro } = eventText(cs, 'leadCreatedCustomer', locale, { name: lead.name, type });
      await queueEmail({
        req,
        event: 'lead.created.customer',
        to: [lead.email],
        locale,
        subject,
        template: 'CustomerNotification',
        props: {
          locale,
          brand: await getBrand(req, locale),
          preview: subject,
          heading: subject,
          intro,
          rows: rows([lt.type, type], [lt.product, product], [lt.message, lead.message]),
          footerNote: lt.footer,
        },
        related,
      });
    }
    return;
  }

  await notifyAssignment(req, settings, 'leads', lead, previousDoc as LeadDoc | undefined, lead.name || `#${lead.id}`, rows(
    [t.customer, lead.name],
    [t.phone, lead.phone],
    [t.type, LEAD_TYPE.vi[lead.type ?? ''] ?? lead.type],
    [t.product, product],
    [t.message, lead.message],
  ));
});

/* ------------------------------- Lịch hẹn ------------------------------- */

type AppointmentDoc = {
  id: Id;
  lead?: unknown;
  customerName?: string | null;
  phone?: string | null;
  email?: string | null;
  scheduledAt?: string | null;
  product?: unknown;
  productText?: string | null;
  status?: string | null;
  assignedTo?: unknown;
  note?: string | null;
  language?: string | null;
};

async function appointmentContact(req: PayloadRequest, a: AppointmentDoc) {
  if (a.email) return { email: a.email, language: a.language };
  const leadId = relId(a.lead);
  if (!leadId) return { email: null, language: a.language };
  try {
    const lead = (await req.payload.findByID({ collection: 'leads', id: leadId, depth: 0, overrideAccess: true, req })) as unknown as LeadDoc;
    return { email: lead.email ?? null, language: a.language || lead.language };
  } catch {
    return { email: null, language: a.language };
  }
}

export const appointmentEmails = safe('appointments', async ({ doc, previousDoc, operation, req }) => {
  const a = doc as AppointmentDoc;
  const prev = previousDoc as AppointmentDoc | undefined;
  const settings = await getEmailSettings(req, STAFF_LOCALE);
  const related: RelatedDoc = { relationTo: 'appointments', value: a.id };
  const t = L[STAFF_LOCALE];
  const product = a.productText || (await productName(req, relId(a.product)));
  const contact = await appointmentContact(req, a);
  const locale = langOf(contact.language);

  const customerEmail = async (key: 'appointmentCreatedCustomer' | 'appointmentStatusCustomer', event: string, status?: string) => {
    if (!contact.email || !isEventEnabled(settings, key)) return;
    const ct = L[locale];
    const cs = await getEmailSettings(req, locale);
    const [brand, site] = await Promise.all([getBrand(req, locale), getSite(req, locale)]);
    const time = formatDateTime(a.scheduledAt, locale);
    const { subject, intro } = eventText(cs, key, locale, { name: a.customerName, time, status });
    await queueEmail({
      req,
      event,
      to: [contact.email],
      locale,
      subject,
      template: 'CustomerNotification',
      props: {
        locale,
        brand,
        preview: subject,
        heading: subject,
        intro,
        rows: rows([ct.time, time], [ct.place, site.address], [ct.product, product], ...(status ? ([[ct.status, status]] as [string, unknown][]) : [])),
        cta: site.maps && status !== APPOINTMENT_STATUS[locale].cancelled ? { label: ct.directions, url: site.maps } : null,
        footerNote: ct.footer,
      },
      related,
    });
  };

  if (operation === 'create') {
    const assignee = await getUser(req, relId(a.assignedTo));
    if (isEventEnabled(settings, 'appointmentCreatedStaff')) {
      const time = formatDateTime(a.scheduledAt, STAFF_LOCALE);
      const { subject, intro } = eventText(settings, 'appointmentCreatedStaff', STAFF_LOCALE, { name: a.customerName, time });
      await queueEmail({
        req,
        event: 'appointment.created.staff',
        to: await staffRecipients(req, settings, 'appointment', assignee),
        locale: STAFF_LOCALE,
        subject,
        template: 'StaffNotification',
        props: {
          locale: STAFF_LOCALE,
          brand: await getBrand(req, STAFF_LOCALE),
          preview: subject,
          heading: subject,
          intro,
          rows: rows(
            [t.customer, a.customerName],
            [t.phone, a.phone],
            [t.email, contact.email],
            [t.time, time],
            [t.product, product],
            [t.note, a.note],
            [t.assignee, assignee?.name || assignee?.email],
          ),
          cta: { label: t.openAdmin, url: adminUrl('appointments', a.id) },
        },
        related,
      });
    }
    await customerEmail('appointmentCreatedCustomer', 'appointment.created.customer');
    return;
  }

  if (a.status && a.status !== prev?.status) {
    const allowed = settings.appointmentStatusCustomer?.statuses?.length ? settings.appointmentStatusCustomer.statuses : ['confirmed', 'cancelled'];
    if (allowed.includes(a.status)) {
      await customerEmail('appointmentStatusCustomer', 'appointment.status.customer', APPOINTMENT_STATUS[locale][a.status] ?? a.status);
    }
  }

  await notifyAssignment(req, settings, 'appointments', a, prev, a.customerName || `#${a.id}`, rows(
    [t.customer, a.customerName],
    [t.phone, a.phone],
    [t.time, formatDateTime(a.scheduledAt, STAFF_LOCALE)],
    [t.product, product],
  ));
});
