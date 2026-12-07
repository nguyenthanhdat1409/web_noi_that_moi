// Server components: trang "Theo phòng" (/phong-khach…) và trang danh mục loại (/danh-muc/<slug>).
// Sản phẩm lọc qua Payload (xem ProductListing). Link cũ theo phòng (/phong-an/ban-an…) chuyển hướng 301.
import type { Metadata } from 'next';
import { notFound, permanentRedirect } from 'next/navigation';
import { categoryPath, legacySubPath } from '@/data/catalog';
import { slug as toSlug } from '@/data/site';
import { getCategoryBySlug } from '@/lib/catalog';
import type { Locale } from '@/lib/i18n/config';
import { getDict } from '@/lib/i18n/dict';
import { pageMetadata } from '@/lib/i18n/page';
import { localizePath } from '@/lib/i18n/routing';
import { ROOMS, type RoomSlug } from '@/lib/i18n/rooms';
import ProductListing from './ProductListing';

export function roomMetadata(slug: RoomSlug, locale: Locale): Metadata {
  const r = ROOMS[slug][locale];
  return pageMetadata(locale, `/${slug}`, { title: r.metaTitle, description: r.description, ogTitle: r.ogTitle, ogDescription: r.ogDescription });
}

/** Trang phòng: sản phẩm thuộc các danh mục loại của phòng; bộ lọc danh mục = các danh mục đó. */
export async function RoomListing({ slug, locale }: { slug: RoomSlug; locale: Locale }) {
  const r = ROOMS[slug][locale];
  return <ProductListing locale={locale} kicker={r.kicker} kickerClass={r.kickerClass} title={r.title} scope={slug} />;
}

/** Link cũ /<phòng>/<danh mục con> (trước CR danh mục) → trang danh mục loại mới. */
export function redirectLegacySub(sub: string, locale: Locale): never {
  permanentRedirect(localizePath(legacySubPath(toSlug(decodeURIComponent(sub))), locale));
}

const findCategory = (slug: string, locale: Locale) => getCategoryBySlug([toSlug(decodeURIComponent(slug))], locale);

export async function categoryMetadata(slug: string, locale: Locale): Promise<Metadata> {
  const found = await findCategory(slug, locale);
  if (!found) return {};
  const { category, parent } = found;
  const title = (category.seo?.title as string) || (parent ? `${category.title} – ${parent.title}` : category.title);
  const description = (category.seo?.description as string) || category.description || getDict(locale).listing.subMetaFallback(category.title);
  return pageMetadata(locale, categoryPath(category.slug), { title, description, ...(category.image ? { images: [category.image] } : {}) });
}

/** Trang danh mục loại: nhóm (vd. "Bàn", lọc theo mục con) hoặc mục con (vd. "Bàn ăn"). */
export async function CategoryListing({ slug, locale }: { slug: string; locale: Locale }) {
  const found = await findCategory(slug, locale);
  if (!found) notFound();
  const { category, parent } = found;
  const t = getDict(locale);
  const crumbs = [{ label: t.common.allProducts, href: '/san-pham' }, ...(parent ? [{ label: parent.title, href: categoryPath(parent.slug) }] : [])];
  return (
    <ProductListing
      locale={locale}
      kicker={parent?.title ?? t.header.products}
      title={category.title}
      intro={category.description}
      scope={category.slug}
      crumbs={crumbs}
    />
  );
}
