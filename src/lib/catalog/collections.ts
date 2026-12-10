// Chỉ dùng ở server. Bộ sưu tập (collection "product-collections" trong CMS) cho /bo-suu-tap và /bo-suu-tap/<slug>.
/* eslint-disable @typescript-eslint/no-explicit-any */
import { cache } from 'react';
import { getPayloadClient, mediaAlt, mediaUrl, obj, str, warn, type Locale } from '../cms';
import type { CardProduct } from '../product';
import { getCardsByIds } from './search';

type Doc = Record<string, any>;

export type CollectionSummary = { slug: string; title: string; kicker: string; img: string; alt: string; /** Câu đầu của mô tả (chữ thường, rỗng nếu CMS chưa có). */ lead: string };
export type CollectionPage = CollectionSummary & { description: unknown; seo: Doc | null; products: CardProduct[] };

const idOf = (v: unknown) => (v == null ? null : typeof v === 'object' ? (obj(v)?.id != null ? String(obj(v)!.id) : null) : String(v));

const summary = (d: Doc): CollectionSummary => ({
  slug: String(d.slug),
  title: str(d.title) || String(d.slug),
  kicker: str(d.kicker) || '',
  img: mediaUrl(d.coverImage, 'large'),
  alt: mediaAlt(d.coverImage) || str(d.title) || '',
  lead: firstSentence(lexicalText(d.description)),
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
export const getCollections = cache(async (locale: Locale = 'vi'): Promise<CollectionSummary[] | null> => {
  try {
    const payload = await getPayloadClient();
    const res = await payload.find({
      collection: 'product-collections' as any,
      locale,
      fallbackLocale: 'vi',
      depth: 1,
      limit: 100,
      pagination: false,
      sort: ['-featured', 'title'],
      where: { _status: { equals: 'published' } },
      overrideAccess: false,
      select: { slug: true, title: true, kicker: true, coverImage: true, description: true },
    } as any);
    return (res.docs as Doc[]).filter((d) => d.slug).map(summary);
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
      fallbackLocale: 'vi',
      draft,
      overrideAccess: draft,
      depth: 1,
      limit: 1,
      where: draft ? { slug: { equals: slug } } : { and: [{ slug: { equals: slug } }, { _status: { equals: 'published' } }] },
    } as any);
    const d = (res.docs as Doc[])[0];
    if (!d) return null;
    const ids = (Array.isArray(d.products) ? d.products : []).map(idOf).filter((x: string | null): x is string => !!x);
    const products = (await getCardsByIds(ids, locale)) ?? [];
    return { ...summary(d), description: d.description, seo: obj(d.seo), products };
  } catch (err) {
    warn('find(product-collection)', err);
    return null;
  }
});
