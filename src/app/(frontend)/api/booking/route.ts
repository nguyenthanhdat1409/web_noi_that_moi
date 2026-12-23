import { NextResponse } from 'next/server';
import { commitTransaction, createLocalReq, getPayload, initTransaction, killTransaction, type PayloadRequest } from 'payload';
import { z } from 'zod';
import config from '@payload-config';
import { normalizePhone, VN_PHONE } from '@/lib/phone';
import { slotStart } from '@/lib/booking/schedule';

export const dynamic = 'force-dynamic';

const LEAD_TYPES = ['consult', 'quote', 'custom-order', 'showroom-booking'] as const;
type LeadType = (typeof LEAD_TYPES)[number];
const str = (v: unknown, max = 2000) => (typeof v === 'string' ? v.trim().slice(0, max) : '');
const fail = (status: number, error = 'INVALID_INPUT') => NextResponse.json({ ok: false, error }, { status });

export async function GET() {
  try {
    const { availability } = await import('@/lib/booking/availability');
    const days = await availability(await getPayload({ config }));
    return NextResponse.json({ days }, { headers: { 'Cache-Control': 'no-store' } });
  } catch {
    return fail(503, 'UNAVAILABLE');
  }
}

export async function POST(req: Request) {
  const data = await req.json().catch(() => null);
  const phone = normalizePhone(data?.phone);
  if (!data || typeof data.phone !== 'string' || !VN_PHONE.test(phone)) return fail(400);
  if (str(data.website)) return NextResponse.json({ ok: true });

  const type: LeadType = data.type ?? 'showroom-booking';
  if (!LEAD_TYPES.includes(type)) return fail(400);
  const willBook = type === 'showroom-booking';
  const name = str(data.name, 200);
  let product = str(data.product, 300);
  const email = str(data.email);
  const message = str(data.message);
  const language: 'en' | 'vi' = data.locale === 'en' ? 'en' : 'vi';
  if ((email && (email.length > 200 || !z.email().safeParse(email).success)) ||
    (data.email != null && typeof data.email !== 'string')) return fail(400, 'EMAIL');

  const date = str(data.date);
  const time = str(data.time).replace(/^(\d):/, '0$1:');
  const start = slotStart(date, time);
  if (willBook && (!name || !/^\d{4}-\d{2}-\d{2}$/.test(date) || !/^(?:[01]\d|2[0-3]):00$/.test(time) ||
    !Number.isFinite(start) || new Date(date).toISOString().slice(0, 10) !== date)) return fail(400);

  let tx: PayloadRequest | undefined;
  try {
    const payload = await getPayload({ config });
    let productId: number | undefined;
    if ((type === 'quote' || willBook) && data.productId != null) {
      const id = Number(data.productId);
      if (!Number.isSafeInteger(id) || id < 1 || !name) return fail(400);
      const { docs } = await payload.find({
        collection: 'products', overrideAccess: false, depth: 0, limit: 1,
        locale: language, fallbackLocale: 'vi',
        where: { and: [{ id: { equals: id } }, { _status: { equals: 'published' } }] },
        select: { name: true, code: true, variants: true },
      });
      const item = docs[0];
      const variantCode = str(data.variantCode, 200);
      const variant = item?.variants?.find((v) => v.code === variantCode);
      if (!item || (variantCode && !variant)) return fail(400);
      productId = item.id;
      product = [item.name, item.code, variant?.code, variant?.size, variant?.color, variant?.material].filter(Boolean).join(' · ');
    }

    if (willBook) {
      const { canReserve } = await import('@/lib/booking/availability');
      tx = await createLocalReq({ context: { suppressLeadEmails: true, webSlotReserved: true } }, payload);
      if (!await initTransaction(tx)) throw new Error('No booking transaction');
      if (!await canReserve(tx, start, true)) {
        await killTransaction(tx);
        return fail(409, 'SLOT_UNAVAILABLE');
      }
    }

    const contact = {
      language, phone, ...(email ? { email } : {}),
      ...(productId ? { product: productId } : {}), ...(product ? { productText: product } : {}),
    };
    const lead = await payload.create({
      collection: 'leads', req: tx, overrideAccess: true, depth: 0,
      data: {
        ...contact, type, source: 'website', status: 'new', name: name || 'Khách hàng',
        ...(message ? { message } : {}),
        ...(willBook ? { preferredDate: new Date(slotStart(date, '00:00')).toISOString(), preferredTime: time } : {}),
      },
    });
    if (tx) {
      await payload.create({
        collection: 'appointments', req: tx, overrideAccess: true, depth: 0,
        data: { ...contact, lead: lead.id, customerName: name, scheduledAt: new Date(start).toISOString(), status: 'scheduled' },
      });
      await commitTransaction(tx);
    }
    return NextResponse.json({ ok: true });
  } catch {
    if (tx) await killTransaction(tx);
    return fail(500, 'SAVE_FAILED');
  }
}
