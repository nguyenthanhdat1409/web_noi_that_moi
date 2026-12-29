// Server component: khung trang danh sách sản phẩm (tất cả / theo phòng / danh mục con / tìm kiếm).
// Kết quả mặc định + giá trị bộ lọc được truy vấn ở server (ISR), bộ lọc chạy ở client qua /api/catalog.
import { Suspense } from 'react';
import Link from '@/components/i18n/Link';
import { EMPTY_FILTERS, SHORTCUT_SORTS, serializeFilters } from '@/lib/catalog/filters';
import { getFacets, searchProducts } from '@/lib/catalog/search';
import type { Locale } from '@/lib/i18n/config';
import { getDict } from '@/lib/i18n/dict';
import { getSiteData } from '@/lib/cms';
import BookingButton from './BookingButton';
import ProductCell from './ProductCard';
import ListingTitle from './catalog/ListingTitle';
import ProductBrowser from './catalog/ProductBrowser';
import type { ProductPresets } from './catalog/useProductQuery';

/**
 * Chạy trước khi lưới mặc định hiện: URL có tham số bộ lọc / sắp xếp → tạm ẩn lưới mặc định (html[data-plist-wait])
 * tới khi ProductBrowser đọc được URL (SearchParamsSync bỏ cờ); quá 4 giây (JS lỗi / tắt) thì hiện lại.
 */
const FILTER_KEYS = ['q', 'cat', 'room', 'mat', 'color', 'size', 'min', 'max', 'stock', 'avail', 'sale', 'sort', 'page'];
const FILTER_GUARD = `(function(){try{var s=new URLSearchParams(location.search),k=${JSON.stringify(FILTER_KEYS)},d=document.documentElement;if(k.some(function(x){return s.has(x)})){d.setAttribute('data-plist-wait','');setTimeout(function(){d.removeAttribute('data-plist-wait')},4000)}}catch(e){}})()`;

export default async function ProductListing({
  locale,
  title,
  menuTitles,
  intro,
  scope,
  crumbs = [],
  headless = false,
  quickCats = false,
}: {
  locale: Locale;
  title: string;
  /** Tiêu đề theo bộ lọc khi khách vào từ menu (listingTitles). Trống = luôn dùng `title`. */
  menuTitles?: Record<string, string>;
  intro?: string;
  /** Slug danh mục phạm vi trang; trống = tất cả sản phẩm. */
  scope?: string;
  crumbs?: { label: string; href: string }[];
  /** Trang tự vẽ tiêu đề (vd. ảnh hero trang phòng) → không lặp H1. */
  headless?: boolean;
  /** Hàng chọn nhanh theo loại (danh mục trong phạm vi) phía trên lưới. */
  quickCats?: boolean;
}) {
  const t = getDict(locale);
  // Trang tất cả sản phẩm: tính sẵn trang 1 cho lối tắt Hàng mới / Bán chạy / Giảm giá (menu Sản phẩm) → hiện đúng thứ tự ngay khi mở.
  const shortcutFilters = scope ? [] : [
    ...SHORTCUT_SORTS.map((sort) => ({ ...EMPTY_FILTERS, sort })),
    { ...EMPTY_FILTERS, sale: true },
  ];
  const [initial, facets, ...shortcutPages] = await Promise.all([
    searchProducts({ filters: EMPTY_FILTERS, locale, scope }),
    getFacets(scope, locale),
    ...shortcutFilters.map((filters) => searchProducts({ filters, locale })),
  ]);
  const presets: ProductPresets = {};
  shortcutFilters.forEach((f, i) => {
    const page = shortcutPages[i];
    if (page) presets[serializeFilters(f)] = page;
  });
  const empty = scope && initial?.total === 0;

  return (
    <section id="san-pham" className={`wrap section plist${headless ? ' plist-headless' : ''}`} style={{ minHeight: '60vh' }}>
      {crumbs.length > 0 && (
        <nav className="crumbs small" aria-label={t.common.breadcrumb}>
          <Link href="/">{t.common.home}</Link>
          {crumbs.map((c) => (
            <span key={c.href}> / <Link href={c.href}>{c.label}</Link></span>
          ))}
        </nav>
      )}
      {!headless && (
        <>
          <h1 className="h2" data-dynamic={menuTitles ? '' : undefined}>
            {menuTitles ? <Suspense fallback={title}><ListingTitle title={title} titles={menuTitles} /></Suspense> : title}
          </h1>
          {intro && <p className="muted plist-intro">{intro}</p>}
        </>
      )}
      {empty ? (
        quickCats ? <p className="muted" style={{ marginTop: 12 }}>{t.listing.emptyCategory}</p> : <EmptyCategory locale={locale} />
      ) : (
        // Lưới + bộ lọc render thẳng ở server (kết quả mặc định); URL có bộ lọc thì ProductBrowser tải kết quả đúng sau khi hydrate.
        <>
          <script dangerouslySetInnerHTML={{ __html: FILTER_GUARD }} />
          <ProductBrowser scope={scope} facets={facets} initial={initial} presets={presets} suggestions={initial?.items.slice(0, 4)} quickCats={quickCats} />
        </>
      )}
    </section>
  );
}


async function EmptyCategory({ locale }: { locale: Locale }) {
  const [{ site }, popular] = await Promise.all([
    getSiteData(locale),
    searchProducts({ locale, filters: { ...EMPTY_FILTERS, sort: 'popular' }, pageSize: 4 }),
  ]);
  const en = locale === 'en';
  return (
    <div className="pb-empty">
      <p className="pb-empty-title">{en ? 'There are no products in this category yet.' : 'Hiện chưa có sản phẩm trong danh mục này.'}</p>
      <div className="room-cta-actions">
        <BookingButton>{en ? 'Book a showroom visit' : 'Đặt lịch xem showroom'}</BookingButton>
        <a href={site.zalo} target="_blank" rel="noopener noreferrer" className="btn btn-ghost">{en ? 'Chat on Zalo' : 'Chat Zalo'}</a>
      </div>
      {popular?.items.length ? (
        <>
          <h2 className="pb-empty-sub">{getDict(locale).filters.emptySuggest}</h2>
          <div className="pgrid">{popular.items.map((p) => <ProductCell key={p.id} p={p} />)}</div>
        </>
      ) : <Link href="/san-pham" className="link-more">{getDict(locale).common.allProducts}</Link>}
    </div>
  );
}
