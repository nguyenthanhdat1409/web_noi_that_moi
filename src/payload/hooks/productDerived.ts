// Tính sẵn các field phục vụ lọc / sắp xếp / tìm kiếm trên website mỗi lần lưu sản phẩm
// (admin sửa, nhập Excel, sửa hàng loạt). Xem src/lib/catalog/derived.ts.
/* eslint-disable @typescript-eslint/no-explicit-any */
import type { CollectionBeforeChangeHook } from 'payload';
import { buildSearchText, computeDerived } from '../../lib/catalog/derived';

const idOf = (v: unknown): string | number | null =>
  v == null ? null : typeof v === 'object' ? ((v as { id?: string | number }).id ?? null) : (v as string | number);

const localizedValues = (v: unknown, skip?: string): string[] =>
  v && typeof v === 'object' && !Array.isArray(v)
    ? Object.entries(v as Record<string, unknown>).filter(([k, x]) => k !== skip && typeof x === 'string').map(([, x]) => x as string)
    : typeof v === 'string'
      ? [v]
      : [];

/**
 * Chạy truy vấn đọc (locale: 'all') trên CHÍNH req của thao tác lưu rồi trả lại locale cũ.
 * Local API của Payload ghi đè req.locale / req.fallbackLocale bằng locale của truy vấn; nếu không trả lại,
 * phần lưu sản phẩm phía sau chạy với locale 'all' → hiểu sai field song ngữ: tên bị mất,
 * mô tả richText bị coi là map ngôn ngữ ("root") → lỗi ghi DB. Vẫn truyền req để đọc trong cùng transaction.
 */
async function keepReqLocale<T>(req: Parameters<CollectionBeforeChangeHook>[0]['req'], fn: () => Promise<T>): Promise<T> {
  const { locale, fallbackLocale } = req;
  try {
    return await fn();
  } finally {
    req.locale = locale;
    req.fallbackLocale = fallbackLocale;
  }
}

export const productDerivedBeforeChange: CollectionBeforeChangeHook = async ({ data, originalDoc, req, operation }) => {
  const src: Record<string, any> = { ...(originalDoc ?? {}), ...data };
  Object.assign(data, computeDerived(src));

  // Tên ở MỌI ngôn ngữ (bản đang sửa + bản đã lưu của ngôn ngữ khác) để tìm được bằng cả tiếng Việt lẫn tiếng Anh.
  const names: string[] = typeof src.name === 'string' ? [src.name] : localizedValues(src.name);
  if (operation === 'update' && originalDoc?.id != null) {
    try {
      const all = (await keepReqLocale(req, () =>
        req.payload.findByID({
          collection: 'products',
          id: originalDoc.id,
          locale: 'all' as any,
          depth: 0,
          draft: true,
          overrideAccess: true,
          req,
          select: { name: true },
        } as any),
      )) as Record<string, any> | null;
      names.push(...localizedValues(all?.name, req.locale ?? undefined));
    } catch {
      /* bỏ qua: vẫn còn tên của ngôn ngữ đang sửa */
    }
  }

  let categoryTitles: string[] = [];
  const catIds = (Array.isArray(src.categories) ? src.categories : []).map(idOf).filter((x: unknown): x is string | number => x != null);
  if (catIds.length) {
    try {
      const res = await keepReqLocale(req, () =>
        req.payload.find({
          collection: 'categories',
          where: { id: { in: catIds } },
          locale: 'all' as any,
          depth: 0,
          limit: catIds.length,
          overrideAccess: true,
          req,
          select: { title: true },
        } as any),
      );
      categoryTitles = (res.docs as Record<string, any>[]).flatMap((c) => localizedValues(c.title));
    } catch {
      /* bỏ qua */
    }
  }

  const variants: Record<string, any>[] = Array.isArray(src.variants) ? src.variants : [];
  data.searchText = buildSearchText({
    names,
    codes: [src.code, ...variants.map((v) => v.code)],
    categoryTitles,
    materials: [...(Array.isArray(src.materials) ? src.materials : []), ...variants.map((v) => v.materialType).filter(Boolean)],
    colors: [...(Array.isArray(src.colors) ? src.colors : []), ...variants.map((v) => v.colorFamily).filter(Boolean)],
  });
  return data;
};
