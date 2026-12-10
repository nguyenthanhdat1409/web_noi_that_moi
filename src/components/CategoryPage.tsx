// Server components: trang "Theo phòng" (/phong-khach…) và trang danh mục loại (/danh-muc/<slug>).
// Sản phẩm lọc qua Payload (xem ProductListing). Link cũ theo phòng (/phong-an/ban-an…) chuyển hướng 301.
import type { Metadata } from 'next';
import { notFound, permanentRedirect } from 'next/navigation';
import { categoryPath, legacySubPath } from '@/data/catalog';
import { slug as toSlug } from '@/data/site';
import { getCategoryBySlug } from '@/lib/catalog';
import { getSiteData } from '@/lib/cms';
import { getHeaderMenu } from '@/lib/menu';
import Link from '@/components/i18n/Link';
import BookingButton from './BookingButton';
import CmsImage, { CameraGlyph } from './CmsImage';
import type { Locale } from '@/lib/i18n/config';
import { getDict } from '@/lib/i18n/dict';
import { pageMetadata } from '@/lib/i18n/page';
import { localizePath } from '@/lib/i18n/routing';
import { ROOMS, type RoomSlug } from '@/lib/i18n/rooms';
import ProductListing from './ProductListing';
import ProductCell from './ProductCard';
import { searchProducts } from '@/lib/catalog/search';
import { EMPTY_FILTERS } from '@/lib/catalog/filters';

/** Phòng có ít hơn số này sản phẩm → thêm khối "Gợi ý phối cùng" (bug sheet STT 46 A3). */
const FEW_PRODUCTS = 6;
const PAIR_LIMIT = 4;

export function roomMetadata(slug: RoomSlug, locale: Locale): Metadata {
  const r = ROOMS[slug][locale];
  return pageMetadata(locale, `/${slug}`, { title: r.metaTitle, description: r.description, ogTitle: r.ogTitle, ogDescription: r.ogDescription });
}

/**
 * Trang phòng (dùng chung cho 5 phòng): ảnh hero toàn chiều ngang (ảnh phòng trong src/data/menu.ts – cùng nguồn
 * với menu & trang chủ) + H1 + 1 câu mô tả → hàng chọn nhanh theo loại + lưới có bộ lọc / sắp xếp → Zalo + đặt lịch.
 * Sản phẩm của phòng = sản phẩm thuộc các danh mục loại của phòng (scope = slug phòng).
 * Phòng có < 6 sản phẩm: thêm khối "Gợi ý phối cùng" = sản phẩm bán chạy ở danh mục khác (không trùng món trong phòng),
 * cùng kiểu thẻ; không có dữ liệu → không hiện khối (bug sheet STT 46 A3).
 */
export async function RoomListing({ slug, locale }: { slug: RoomSlug; locale: Locale }) {
  const r = ROOMS[slug][locale];
  const t = getDict(locale);
  const [menu, { site }, inRoom, popular] = await Promise.all([
    getHeaderMenu(locale),
    getSiteData(locale),
    searchProducts({ filters: EMPTY_FILTERS, locale, scope: slug, pageSize: FEW_PRODUCTS }),
    searchProducts({ filters: { ...EMPTY_FILTERS, sort: 'popular' }, locale, pageSize: 16 }),
  ]);
  const few = !!inRoom && inRoom.total < FEW_PRODUCTS;
  const roomIds = new Set(inRoom?.items.map((p) => p.id));
  const pairs = few ? (popular?.items ?? []).filter((p) => !roomIds.has(p.id)).slice(0, PAIR_LIMIT) : [];
  // Ảnh phòng: cùng nguồn với menu "Theo phòng" (src/data/menu.ts). Chưa có → ô trống, không thay ảnh khác.
  const room = menu.rooms.rooms.find((g) => g.href === `/${slug}`);
  const img = room?.imgLarge || '';
  return (
    <>
      <header className="room-hero">
        {img ? <CmsImage src={img} alt="" sizes="100vw" priority /> : <span className="room-hero-ph"><CameraGlyph size={40} /></span>}
        <div className="wrap room-hero-text">
          <nav className="crumbs small" aria-label={t.common.breadcrumb}>
            <Link href="/">{t.common.home}</Link> / <span aria-current="page">{room?.title ?? r.title}</span>
          </nav>
          <h1 className="display room-hero-title">{r.title}</h1>
          <p className="room-hero-lead">{r.lead}</p>
        </div>
      </header>
      <ProductListing locale={locale} kicker={r.kicker} kickerClass={r.kickerClass} title={r.title} scope={slug} headless quickCats />
      {pairs.length > 0 && (
        <section className="wrap room-pairs" aria-labelledby="room-pairs-h">
          <h2 id="room-pairs-h" className="room-pairs-h">{t.room.pairTitle}</h2>
          <p className="muted room-pairs-sub">{t.room.pairSub}</p>
          <div className="pgrid room-pairs-grid">
            {pairs.map((p) => <ProductCell key={p.id} p={p} />)}
          </div>
        </section>
      )}
      <section className="wrap room-cta">
        <p className="room-cta-text">{t.room.ctaText}</p>
        <div className="room-cta-actions">
          <a href={site.zalo} target="_blank" rel="noopener" className="btn btn-primary">{t.room.zalo}</a>
          <BookingButton className="btn btn-ghost" />
        </div>
      </section>
    </>
  );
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
