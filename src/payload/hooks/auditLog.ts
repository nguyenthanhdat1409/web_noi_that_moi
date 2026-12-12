import type { CollectionAfterChangeHook, CollectionAfterDeleteHook, GlobalAfterChangeHook, PayloadRequest } from 'payload';

// Ghi nhật ký thao tác (ai, lúc nào, sửa gì) vào collection "audit-logs".
// - Lưu không đổi gì (vd. bấm Lưu lại, autosave không có thay đổi) → không ghi.
// - Autosave bản nháp (sản phẩm tự lưu mỗi 1,5 giây) → gộp vào dòng "Sửa" gần nhất của cùng người, cùng bản ghi
//   trong AUTOSAVE_MERGE_MS, thay vì tạo một dòng mới mỗi lần.
// - Giá trị dài (mô tả, danh sách biến thể…) chỉ ghi tóm tắt, không chép nguyên nội dung.
const IGNORE = new Set(['updatedAt', 'createdAt', 'updatedBy', 'id']);
export const MAX_VALUE_CHARS = 300;
export const AUTOSAVE_MERGE_MS = 30 * 60 * 1000;

export type Change = { from: unknown; to: unknown };
export type Changes = Record<string, Change>;

/** Giá trị ngắn giữ nguyên; giá trị dài thay bằng một dòng tóm tắt. */
export function compactValue(v: unknown): unknown {
  const json = JSON.stringify(v ?? null) ?? 'null';
  if (json.length <= MAX_VALUE_CHARS) return v ?? null;
  if (Array.isArray(v)) return `(danh sách ${v.length} mục, đã lược)`;
  return `(nội dung dài ${json.length} ký tự, đã lược)`;
}

const same = (a: unknown, b: unknown) => JSON.stringify(a ?? null) === JSON.stringify(b ?? null);

export function diff(prev: Record<string, unknown> | undefined, next: Record<string, unknown>): Changes | undefined {
  if (!prev) return undefined;
  const changes: Changes = {};
  for (const key of Object.keys(next)) {
    if (IGNORE.has(key)) continue;
    if (!same(prev[key], next[key])) changes[key] = { from: compactValue(prev[key]), to: compactValue(next[key]) };
  }
  return Object.keys(changes).length ? changes : undefined;
}

/** Gộp hai lần sửa liên tiếp: giữ "from" cũ nhất, "to" mới nhất; trường quay về giá trị ban đầu thì bỏ. */
export function mergeChanges(older: Changes | null | undefined, newer: Changes): Changes | undefined {
  const out: Changes = { ...(older ?? {}) };
  for (const [key, c] of Object.entries(newer)) {
    const from = key in out ? out[key].from : c.from;
    if (same(from, c.to)) delete out[key];
    else out[key] = { from, to: c.to };
  }
  return Object.keys(out).length ? out : undefined;
}

const isAutosave = (req: PayloadRequest) => {
  const v = (req.query as Record<string, unknown> | undefined)?.autosave;
  return v === true || v === 'true';
};

const userId = (req: PayloadRequest) => (req.user?.collection === 'users' ? req.user.id : undefined);

async function writeUpdate(req: PayloadRequest, entity: string, docId: string, changes: Changes) {
  const user = userId(req);
  if (isAutosave(req) && user !== undefined) {
    const since = new Date(Date.now() - AUTOSAVE_MERGE_MS).toISOString();
    const { docs } = await req.payload.find({
      collection: 'audit-logs',
      where: {
        and: [
          { entity: { equals: entity } },
          { docId: { equals: docId } },
          { action: { equals: 'update' } },
          { user: { equals: user } },
          { updatedAt: { greater_than_equal: since } },
        ],
      },
      sort: '-updatedAt',
      limit: 1,
      depth: 0,
      overrideAccess: true,
      req,
    });
    const last = docs[0] as { id: number | string; changes?: Changes | null } | undefined;
    if (last) {
      await req.payload.update({
        collection: 'audit-logs',
        id: last.id,
        data: { changes: mergeChanges(last.changes, changes) ?? null },
        depth: 0,
        overrideAccess: true,
        req,
      });
      return;
    }
  }
  await req.payload.create({
    collection: 'audit-logs',
    overrideAccess: true,
    req,
    data: { action: 'update', entity, docId, user, changes },
  });
}

export const auditAfterChange: CollectionAfterChangeHook = async ({ collection, doc, previousDoc, operation, req }) => {
  if (collection.slug === 'audit-logs' || req.context?.skipAudit) return doc;
  if (operation === 'create') {
    await req.payload.create({
      collection: 'audit-logs',
      overrideAccess: true,
      req,
      data: { action: 'create', entity: collection.slug, docId: String(doc.id), user: userId(req) },
    });
    return doc;
  }
  const changes = diff(previousDoc, doc);
  if (changes) await writeUpdate(req, collection.slug, String(doc.id), changes);
  return doc;
};

export const auditAfterDelete: CollectionAfterDeleteHook = async ({ collection, doc, req }) => {
  if (collection.slug === 'audit-logs' || req.context?.skipAudit) return doc;
  await req.payload.create({
    collection: 'audit-logs',
    overrideAccess: true,
    req,
    data: { action: 'delete', entity: collection.slug, docId: String(doc.id), user: userId(req) },
  });
  return doc;
};

export const auditGlobalAfterChange: GlobalAfterChangeHook = async ({ global, doc, previousDoc, req }) => {
  if (req.context?.skipAudit) return doc;
  const changes = diff(previousDoc, doc);
  if (changes) await writeUpdate(req, `global:${global.slug}`, global.slug, changes);
  return doc;
};
