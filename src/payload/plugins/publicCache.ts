import { revalidatePath } from 'next/cache.js';
import type { CollectionAfterChangeHook, CollectionAfterDeleteHook, GlobalAfterChangeHook, PayloadRequest, Plugin } from 'payload';

const publicCollections = new Set(['products', 'product-collections', 'categories', 'media', 'pages', 'posts']);
const publicGlobals = new Set(['shipping', 'reviews', 'homepage', 'navigation', 'footer', 'room-images', 'site-settings']);

export function refresh(req: PayloadRequest, slug: string) {
  try {
    if (slug === 'homepage') {
      // Middleware viết lại / thành /vi. Bản tiếng Anh có thể dùng nội dung dự phòng tiếng Việt.
      for (const path of ['/', '/vi', '/en']) revalidatePath(path);
    } else {
      // Nội dung dùng chung có thể xuất hiện ở nhiều khối, menu và cả URL cũ khi đổi slug.
      // Next chỉ tạo lại các trang khi có lượt truy cập tiếp theo.
      revalidatePath('/', 'layout');
    }
  } catch (error) {
    // Payload CLI, seed và migration không có request context của Next. Giữ ISR định kỳ làm dự phòng.
    if (req.payloadAPI === 'local' && (error as { __NEXT_ERROR_CODE?: string })?.__NEXT_ERROR_CODE === 'E263') return;
    req.payload.logger.warn({ err: error, msg: `Không thể làm mới cache website cho ${slug}` });
  }
}

function changesPublicContent(req: PayloadRequest, doc: { _status?: string }, previous?: { _status?: string }) {
  if (doc._status !== 'draft') return true;
  // Khi bỏ xuất bản, Payload cũng trả về _status=draft nhưng không có cờ lưu nháp.
  const flag = (value: unknown) => value === true || value === 'true';
  return previous?._status === 'published' && !flag(req.query?.draft) && !flag(req.query?.autosave);
}

const onChange: CollectionAfterChangeHook = ({ collection, doc, previousDoc, req }) => {
  if (changesPublicContent(req, doc, previousDoc)) refresh(req, collection.slug);
  return doc;
};
const onDelete: CollectionAfterDeleteHook = ({ collection, doc, req }) => {
  refresh(req, collection.slug);
  return doc;
};
const onGlobalChange: GlobalAfterChangeHook = ({ global, doc, previousDoc, req }) => {
  if (changesPublicContent(req, doc, previousDoc)) refresh(req, global.slug);
  return doc;
};

export const publicCache: Plugin = (config) => ({
  ...config,
  collections: config.collections?.map((collection) => {
    if (!publicCollections.has(collection.slug)) return collection;
    const hooks = collection.hooks;
    return {
      ...collection,
      hooks: {
        ...hooks,
        afterChange: [...(hooks?.afterChange ?? []), onChange],
        afterDelete: [...(hooks?.afterDelete ?? []), onDelete],
      },
    };
  }),
  globals: config.globals?.map((global) => {
    if (!publicGlobals.has(global.slug)) return global;
    return { ...global, hooks: { ...global.hooks, afterChange: [...(global.hooks?.afterChange ?? []), onGlobalChange] } };
  }),
});
