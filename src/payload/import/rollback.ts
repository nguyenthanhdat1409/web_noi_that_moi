import { createHash } from 'node:crypto';
import { sql } from '@payloadcms/db-postgres';
import { commitTransaction, createLocalReq, initTransaction, killTransaction, type Endpoint, type Payload, type PayloadRequest } from 'payload';
import { isAdminUser } from '../access';
import type { RowResult } from './productExcel';

type ID = number | string;
type Fields = Record<string, unknown>;
type Snapshot = { vi: Fields; en: Fields; status: 'draft' | 'published' };
type Capture = {
  before?: Snapshot;
  live?: Snapshot;
  publish: boolean;
  unsafe?: boolean;
};
export type ImportUndo = Capture & { id: ID; after: string };

const allowed = new Set([
  'code', 'slug', 'name', 'price', 'salePrice', 'priceFrom', 'priceTo', 'priceType', 'rooms',
  'material', 'materials', 'colors', 'lengthCm', 'widthCm', 'heightCm', 'shortDescription',
  'videoUrl', 'availability', 'featured', 'sortOrder', 'categories', 'collections', 'featuredImage', 'gallery', 'specs',
]);
const localized = new Set(['name', 'material', 'shortDescription', 'specs']);
const metadata = new Set(['updatedAt', 'createdAt', '_status', 'searchText', 'priceMin', 'priceMax', 'hasPrice', 'inStockAny', 'isNew', 'onSale']);

function digest(value: unknown) {
  const json = JSON.stringify(value, (_, v) => v && typeof v === 'object' && !Array.isArray(v)
    ? Object.fromEntries(Object.keys(v).sort().map(k => [k, v[k]])) : v);
  return createHash('sha256').update(json).digest('hex');
}

type Locale = 'vi' | 'en' | 'all';
function read(payload: Payload, id: ID, locale: Locale, draft: true, req?: PayloadRequest): Promise<Fields>;
function read(payload: Payload, id: ID, locale: Locale, draft: false, req?: PayloadRequest): Promise<Fields | null>;
async function read(payload: Payload, id: ID, locale: Locale, draft: boolean, req?: PayloadRequest) {
  // Payload mutates the shared request even on reads. Keep the queue's locale intact.
  const previous = { locale: req?.locale, fallbackLocale: req?.fallbackLocale };
  try {
    const doc = await payload.findByID({
      collection: 'products', id, locale, draft, req, depth: 0, fallbackLocale: false,
      overrideAccess: true, trash: true, disableErrors: !draft,
    });
    if (!draft && doc == null) return null;
    if (!doc?.updatedAt || doc.deletedAt || String(doc.id) !== String(id)) throw new Error('Sản phẩm không còn khả dụng.');
    return doc as unknown as Fields;
  } finally {
    if (req) Object.assign(req, previous);
  }
}

function pick(doc: Fields, keys: string[]) {
  // JSON drops undefined, which would turn clearing an optional field into a no-op.
  return Object.fromEntries(keys.map(k => [k, doc[k] ?? null]));
}

export async function captureUndo(payload: Payload, found: Fields | undefined, data: Fields, nameEn?: string, req?: PayloadRequest): Promise<Capture> {
  const publish = data._status === 'published';
  if (!found) return { publish };
  const id = found.id as ID;
  const keys = Object.keys(data).filter(k => allowed.has(k));
  const enKeys = new Set(keys.filter(k => localized.has(k)));
  if (nameEn) {
    enKeys.add('name');
    if (Array.isArray(found.specs) && found.specs.length) enKeys.add('specs');
  }
  const en = enKeys.size ? await read(payload, id, 'en', true, req) : {};
  const before: Snapshot = {
    vi: pick(found, keys), en: pick(en, [...enKeys]), status: found._status === 'published' ? 'published' : 'draft',
  };
  const undo: Capture = { before, publish };
  if (publish && before.status === 'draft') {
    // Publishing a pending draft can also expose unrelated draft-only changes.
    // Never reconstruct a live document by publishing those changes again.
    const live = await read(payload, id, 'vi', false, req);
    if (live?._status === 'published') {
      const liveEn = await read(payload, id, 'en', false, req);
      if (!liveEn) return { ...undo, unsafe: true };
      const draftEn = enKeys.size ? en : await read(payload, id, 'en', true, req);
      const differs = (a: Fields, b: Fields, touched: string[]) =>
        Object.keys({ ...a, ...b }).some(k => !metadata.has(k) && !touched.includes(k) && digest(a[k] ?? null) !== digest(b[k] ?? null));
      if (differs(found, live, keys) || differs(draftEn, liveEn, [...keys.filter(k => !localized.has(k)), ...enKeys])) {
        undo.unsafe = true;
      } else {
        undo.live = { status: 'published', vi: pick(live, keys), en: pick(liveEn, [...enKeys]) };
      }
    }
  }
  return undo;
}

// Include both heads and all locales. Stock adjustments can bypass updatedAt.
async function fingerprint(payload: Payload, id: ID, req?: PayloadRequest) {
  return digest([await read(payload, id, 'all', true, req), await read(payload, id, 'all', false, req)]);
}

export async function finishUndo(payload: Payload, undo: Capture, id: ID, req?: PayloadRequest): Promise<ImportUndo | undefined> {
  const transactional = !!req?.transactionID;
  try {
    return { ...undo, id, after: await fingerprint(payload, id, req) };
  } catch (error) {
    if (transactional) throw error;
    // The import already committed. Keep its row successful but ineligible for rollback.
    payload.logger?.error(error);
    return undefined;
  }
}

type Session = { db: { execute(query: ReturnType<typeof sql>): Promise<unknown> } };

async function restore(payload: Payload, user: PayloadRequest['user'], undo: ImportUndo) {
  const { id, before, live, publish } = undo;
  const req = await createLocalReq({ user: user ?? undefined }, payload);
  if (!await initTransaction(req)) throw new Error('Không thể mở giao dịch.');
  try {
    const sessions = (payload.db as unknown as { sessions: Record<ID, Session> }).sessions;
    const { db } = sessions[await req.transactionID!];
    await db.execute(sql`SELECT id FROM products WHERE id = ${id} FOR UPDATE`);
    await db.execute(sql`SELECT id FROM "_products_v" WHERE parent_id = ${id} AND latest FOR UPDATE`);
    if (await fingerprint(payload, id, req) !== undo.after) {
      await killTransaction(req);
      return false;
    }
    const common = { collection: 'products', id, req, depth: 0, overrideAccess: true, overrideLock: false, fallbackLocale: false } as const;
    async function write(snapshot: Snapshot, draft: boolean) {
      const { vi, en, status } = snapshot;
      if (!['draft', 'published'].includes(status) || Object.keys(vi).some(k => !allowed.has(k)) ||
          Object.keys(en).some(k => !localized.has(k))) throw new Error('Dữ liệu hoàn tác không hợp lệ.');
      await payload.update({ ...common, locale: 'vi', draft, data: { ...vi, _status: status } });
      if (Object.keys(en).length) {
        await payload.update({ ...common, locale: 'en', draft, data: { ...en, _status: status } });
      }
    }
    if (!before) {
      // Local API delete permanently removes the row. Soft-delete through the normal hooks.
      await payload.update({ ...common, locale: 'vi', draft: false, data: { deletedAt: new Date().toISOString(), _status: 'draft' } });
    } else {
      if (live) await write(live, false);
      // draft:false + _status:draft unpublishes a previously draft-only product.
      await write(before, before.status === 'draft' && (!publish || !!live));
    }
    await commitTransaction(req);
    return true;
  } catch (error) {
    await killTransaction(req);
    throw error;
  }
}

const collection = 'product-imports';
const conflict = () => Response.json({ message: 'Không thể hoàn tác đợt import này. Hãy tải lại trang để xem kết quả.' }, { status: 409 });

export const rollbackEndpoint: Endpoint = {
  method: 'post',
  path: '/:id/rollback',
  handler: async req => {
    if (!isAdminUser(req)) return Response.json({ message: 'Không có quyền hoàn tác.' }, { status: 403 });
    const id = Number(req.routeParams?.id);
    if (!Number.isSafeInteger(id) || id <= 0) return Response.json({ message: 'Mã đợt không hợp lệ.' }, { status: 400 });
    const { payload } = req;
    const doc = await payload.findByID({ collection, id, depth: 0, disableErrors: true });
    if (!doc) return Response.json({ message: 'Không tìm thấy đợt import.' }, { status: 404 });
    const details = doc.details as (Fields & { results: (RowResult & { undo?: ImportUndo })[] }) | null;
    if (doc.dryRun !== false || !['success', 'partial'].includes(doc.status ?? '') ||
        req.headers.get('x-confirm-import') !== doc.updatedAt || !Array.isArray(details?.results) ||
        'rollback' in details || 'rollbackStartedAt' in details) return conflict();
    const rows = details.results.filter(r => r?.action === 'created' || r?.action === 'updated');
    if (!rows.some(r => r.undo)) return conflict();

    // Compare-and-swap on the main table. Leave the marker on interruption to prevent replay.
    const started = new Date(Math.max(Date.now(), Date.parse(doc.updatedAt) + 1)).toISOString();
    const claimed = await payload.db.updateOne({
      collection, options: { atomic: true },
      where: { id: { equals: id }, updatedAt: { equals: doc.updatedAt }, status: { equals: doc.status }, dryRun: { equals: false } },
      data: { updatedAt: started, details: { ...details, rollbackStartedAt: started } },
    });
    if (!claimed) return conflict();

    const rollback = { restored: 0, conflicts: [] as string[] };
    for (const row of rows.reverse()) {
      const label = `Dòng ${row.row} (${row.code})`;
      const undo = row.undo;
      if (!undo?.after || undo.unsafe || row.id == null || undo.id !== row.id ||
          typeof undo.publish !== 'boolean' || !!undo.before !== (row.action === 'updated')) {
        rollback.conflicts.push(`${label}: Không đủ dữ liệu để hoàn tác an toàn.`);
        continue;
      }
      try {
        if (await restore(payload, req.user, undo)) rollback.restored++;
        else rollback.conflicts.push(`${label}: Sản phẩm đã thay đổi sau khi import.`);
      } catch (error) {
        payload.logger.error(error);
        rollback.conflicts.push(`${label}: Không thể hoàn tác. Hãy kiểm tra sản phẩm và lịch sử chỉnh sửa.`);
      }
    }
    await payload.update({
      collection, id, depth: 0, overrideAccess: true,
      data: { details: { ...details, rollback } as typeof doc.details },
    });
    return Response.json(rollback);
  },
};
