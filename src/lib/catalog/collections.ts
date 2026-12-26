// Chỉ dùng ở server. Bộ sưu tập (collection "product-collections" trong CMS) cho /bo-suu-tap và /bo-suu-tap/<slug>.
/* eslint-disable @typescript-eslint/no-explicit-any */
import { cache } from 'react';
import { getPayloadClient, mediaAlt, mediaUrl, obj, str, warn, type Locale } from '../cms';
import type { CardProduct } from '../product';
import { getPublishedMembership } from './membership';
import { getCardsByIds } from './search';

type Doc = Record<string, any>;

export type CollectionSummary = { slug: string; title: string; kicker: string; img: string; alt: string; lead: string };
/** Bộ sưu tập con – hiện như một bài viết trong trang bộ sưu tập cha. */
export type ChildCollection = CollectionSummary & { description: unknown; products: CardProduct[] };
export type CollectionPage = CollectionSummary & {
  description: unknown;
  seo: Doc | null;
  products: CardProduct[];
  children: ChildCollection[];
  /** Bộ sưu tập cha (đã xuất bản) cho breadcrumb, nếu có. */
  parent: { slug: string; title: string } | null;
};

const MAX_CHILDREN = 12;
const PUBLISHED = { _status: { equals: 'published' } };

const idOf = (v: unknown) => (v == null ? null : typeof v === 'object' ? (obj(v)?.id != null ? String(obj(v)!.id) : null) : String(v));

// Only fill blanks and replace the original seed text. Subsequent CMS edits win.
const COPY: Record<string, { vi: string; en: string; legacy: string }> = {
  'giuong-go-dong-duong': {
    vi: 'Gỗ trầm, dáng thấp, mặt giường thoáng gió cho những đêm Sài Gòn. Có cỡ 1m6, 1m8 và nhận làm theo nệm của bạn.',
    en: 'Dark wood, a low frame and an airy bed base for Saigon nights. Available in 1.6 m and 1.8 m widths or made to fit your mattress.',
    legacy: 'Giường gỗ tự nhiên phong cách Đông Dương: gỗ trầm màu, đường chạm tiết chế, phản nan thoáng khí hợp khí hậu Sài Gòn. Mỗi mẫu có hai kích thước 1m6 và 1m8, nhận đặt làm theo nệm sẵn có; mền gối nhung may đi kèm theo kích thước giường.',
  },
  'tu-son-mau': {
    vi: 'Một chiếc tủ, cả căn phòng sáng lên. Sơn nhiều lớp, chà tay, pha đúng màu bạn mang tới.',
    en: 'One cabinet brightens the whole room. We build up the finish in layers, sand it by hand and match the colour you bring us.',
    legacy: 'Tủ gỗ sơn màu làm điểm nhấn cho phòng khách, phòng ngủ – sơn nhiều lớp, chà tay, nhận sơn theo mẫu màu yêu cầu. Đi cùng là những món nhỏ giúp góc tủ hoàn chỉnh: đèn gốm men lam, bàn console gỗ hương.',
  },
  'phan-nan': {
    vi: 'Những thanh gỗ đặt thưa, nệm thoáng, giấc ngủ mát.',
    en: 'Spaced wooden slats let air flow beneath the mattress for a cooler night’s sleep.',
    legacy: 'Đầu giường, mặt tủ ghép từ những thanh nan gỗ thẳng – thoáng, nhẹ mắt và hợp khí hậu Sài Gòn.',
  },
  'tay-nam-dong': {
    vi: 'Chi tiết nhỏ nhất, cũng là thứ bạn chạm vào nhiều nhất.',
    en: 'The smallest detail is the one you touch most often.',
    legacy: 'Tay nắm đồng thau tròn – điểm nhấn kim loại duy nhất, lên màu đẹp hơn theo năm tháng.',
  },
};

function descriptionFor(d: Doc, locale: Locale): string | undefined {
  const entry = Object.hasOwn(COPY, d.slug) ? COPY[d.slug] : undefined;
  const text = lexicalText(d.description);
  return entry && (!text || text === entry.legacy || text === entry.vi) ? entry[locale] : undefined;
}

const summary = (d: Doc, locale: Locale): CollectionSummary => ({
  slug: String(d.slug),
  title: str(d.title) || (locale === 'en' ? 'Translation pending' : String(d.slug)),
  kicker: str(d.kicker) || '',
  img: mediaUrl(d.coverImage, 'large'),
  alt: mediaAlt(d.coverImage) || str(d.title) || '',
  lead: descriptionFor(d, locale) ?? firstSentence(lexicalText(d.description)),
});

/** Chữ thuần của rich text (Lexical) – chỉ để lấy một dòng mô tả ngắn. */
export function lexicalText(v: unknown): string {
  const walk = (n: unknown): string => {
    const o = obj(n);
    if (!o) return '';
    if (typeof o.text === 'string') return o.text;
    const kids = Array.isArray(o.children) ? o.children : [];
    const inner = kids.map(walk).join('');
    return o.type === 'paragraph' || o.type === 'heading' ? `${inner}\n` : inner;
  };
  return walk(obj(v)?.root ?? v).replace(/\s+/g, ' ').trim();
}

/** Câu đầu (tối đa ~140 ký tự). */
export function firstSentence(text: string): string {
  const first = (text.split(/(?<=[.!?])\s+/)[0] ?? '').trim();
  return first.length > 140 ? `${first.slice(0, 137).replace(/\s+\S*$/, '')}…` : first;
}

/** Bộ sưu tập đã xuất bản (nổi bật trước). null khi CMS lỗi. */
const productIds = (d: Doc) => (Array.isArray(d.products) ? d.products : []).map(idOf).filter((x: string | null): x is string => !!x);

/** Bộ sưu tập con đã xuất bản, giữ thứ tự admin sắp. Lỗi → []. */
async function getChildren(ids: string[], selfId: string, locale: Locale): Promise<ChildCollection[]> {
  const clean = [...new Set(ids.filter((x) => /^\d{1,12}$/.test(x) && x !== selfId))].slice(0, MAX_CHILDREN);
  if (!clean.length) return [];
  try {
    const payload = await getPayloadClient();
    const res = await payload.find({
      collection: 'product-collections' as any,
      locale,
      fallbackLocale: 'vi',
      depth: 1,
      limit: clean.length,
      pagination: false,
      where: { and: [{ id: { in: clean.map(Number) } }, PUBLISHED] },
      overrideAccess: false,
      select: { slug: true, title: true, kicker: true, coverImage: true, description: true, products: true },
    } as any);
    const byId = new Map((res.docs as Doc[]).filter((d) => d.slug).map((d) => [String(d.id), d]));
    const docs = clean.map((id) => byId.get(id)).filter((d): d is Doc => !!d);
    return Promise.all(
      docs.map(async (d) => ({ ...summary(d, locale), description: d.description, products: (await getCardsByIds(productIds(d), locale)) ?? [] })),
    );
  } catch (err) {
    warn('find(product-collections children)', err);
    return [];
  }
}

/** Bộ sưu tập cha (đã xuất bản) đầu tiên có chọn bộ sưu tập này làm con. Lỗi → null. */
async function getParent(id: string, locale: Locale): Promise<CollectionPage['parent']> {
  try {
    const payload = await getPayloadClient();
    const res = await payload.find({
      collection: 'product-collections' as any,
      locale,
      fallbackLocale: 'vi',
      depth: 0,
      limit: 1,
      where: { and: [{ children: { equals: Number(id) } }, PUBLISHED] },
      overrideAccess: false,
      select: { slug: true, title: true },
    } as any);
    const p = (res.docs as Doc[])[0];
    return p?.slug ? { slug: String(p.slug), title: str(p.title) || String(p.slug) } : null;
  } catch (err) {
    warn('find(product-collections parent)', err);
    return null;
  }
}

/** Bộ sưu tập admin chọn cho trang /bo-suu-tap: đã xuất bản + bật "Hiện ở trang Bộ sưu tập" (nổi bật trước). null khi CMS lỗi. */
export const getCollections = cache(async (locale: Locale = 'vi'): Promise<CollectionSummary[] | null> => {
  try {
    const payload = await getPayloadClient();
    const res = await payload.find({
      collection: 'product-collections' as any,
      locale,
      fallbackLocale: false,
      depth: 1,
      limit: 0,
      pagination: false,
      sort: ['-featured', 'title'],
      where: { and: [PUBLISHED, { showOnIndex: { equals: true } }] },
      overrideAccess: false,
      populate: { products: { id: true } },
      select: { showOnIndex: true, products: true, slug: true, title: true, kicker: true, coverImage: true, description: true },
    } as any);
    const { collectionIds } = await getPublishedMembership(locale);
    return (res.docs as Doc[]).filter((d) => d.slug && (d.showOnIndex || collectionIds(d).length)).map((d) => summary(d, locale));
  } catch (err) {
    warn('find(product-collections)', err);
    return null;
  }
});

/** Một bộ sưu tập + sản phẩm (đã xuất bản, giữ thứ tự admin sắp). null → 404. */
export const getCollectionPage = cache(async (slug: string, locale: Locale = 'vi', draft = false): Promise<CollectionPage | null> => {
  try {
    const payload = await getPayloadClient();
    const res = await payload.find({
      collection: 'product-collections' as any,
      locale,
      fallbackLocale: false,
      draft,
      overrideAccess: draft,
      depth: 1,
      limit: 1,
      where: draft ? { slug: { equals: slug } } : { and: [{ slug: { equals: slug } }, { _status: { equals: 'published' } }] },
    } as any);
    const d = (res.docs as Doc[])[0];
    if (!d) return null;
    const { collectionIds } = await getPublishedMembership(locale);
    const ids = collectionIds(d);
    const selfId = String(d.id);
    const childIds = (Array.isArray(d.children) ? d.children : []).map(idOf).filter((x: string | null): x is string => !!x);
    const [products, children, parent] = await Promise.all([
      getCardsByIds(ids, locale).then((x) => x ?? []),
      getChildren(childIds, selfId, locale),
      getParent(selfId, locale),
    ]);
    if (!draft && !products.length && !children.length && !d.showOnIndex && !d.description && !d.coverImage) return null;
    return { ...summary(d, locale), description: draft ? d.description : descriptionFor(d, locale) ?? d.description, seo: obj(d.seo), products, children, parent };
  } catch (err) {
    warn('find(product-collection)', err);
    return null;
  }
});
