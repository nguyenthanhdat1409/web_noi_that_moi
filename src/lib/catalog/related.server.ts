// Chỉ dùng ở server. Sản phẩm liên quan: ưu tiên danh sách admin chọn (field relatedProducts),
// trống thì tự gợi ý bằng pickRelated (cùng danh mục / bộ sưu tập / chất liệu, giá gần, bỏ hết hàng).
/* eslint-disable @typescript-eslint/no-explicit-any */
import { getPayloadClient, mapProductCard, warn } from '../cms';
import type { Locale } from '../i18n/config';
import type { CardProduct } from '../product';
import { RELATED_LIMIT, pickRelated, type RelatedCandidate } from './related';
import { CARD_SELECT } from './search';

type Doc = Record<string, any>;
const ids = (v: unknown): string[] =>
  (Array.isArray(v) ? v : []).map((x) => (x && typeof x === 'object' ? (x as Doc).id : x)).filter((x) => x != null).map(String);

export const toCandidate = (d: Doc): RelatedCandidate => ({
  id: String(d.id),
  categoryIds: ids(d.categories),
  collectionIds: ids(d.collections),
  materials: [...(Array.isArray(d.materials) ? d.materials : []), ...(Array.isArray(d.variants) ? d.variants.map((v: Doc) => v.materialType).filter(Boolean) : [])],
  priceMin: typeof d.priceMin === 'number' ? d.priceMin : null,
  inStock: d.inStockAny !== false,
  popularity: typeof d.popularity === 'number' ? d.popularity : 0,
});

export async function getRelatedProducts(doc: Doc, locale: Locale, draft = false): Promise<CardProduct[]> {
  const chosen = (Array.isArray(doc.relatedProducts) ? doc.relatedProducts : [])
    .filter((p: unknown): p is Doc => !!p && typeof p === 'object')
    .filter((p: Doc) => draft || p._status !== 'draft')
    .map(mapProductCard)
    .filter((x: CardProduct | null): x is CardProduct => !!x);
  if (chosen.length) return chosen.slice(0, 8);

  const base = toCandidate(doc);
  const or: Doc[] = [];
  if (base.categoryIds.length) or.push({ categories: { in: base.categoryIds.map(Number) } });
  if (base.collectionIds.length) or.push({ collections: { in: base.collectionIds.map(Number) } });
  if (base.materials.length) or.push({ materials: { in: base.materials } });
  if (!or.length) return [];
  try {
    const payload = await getPayloadClient();
    const res = await payload.find({
      collection: 'products' as any,
      locale,
      fallbackLocale: false,
      depth: 1,
      limit: 60,
      sort: ['-popularity', 'sortOrder'],
      where: { and: [{ _status: { equals: 'published' } }, { id: { not_equals: doc.id } }, { inStockAny: { not_equals: false } }, { or }] },
      overrideAccess: false,
      select: { ...CARD_SELECT, popularity: true },
    } as any);
    const docs = res.docs as Doc[];
    const picked = pickRelated(base, docs.map(toCandidate), RELATED_LIMIT);
    return picked.map((id) => mapProductCard(docs.find((d) => String(d.id) === id)!)).filter((x): x is CardProduct => !!x);
  } catch (err) {
    warn('getRelatedProducts', err);
    return [];
  }
}
