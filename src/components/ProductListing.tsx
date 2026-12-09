// Server component: khung trang danh sách sản phẩm (tất cả / theo phòng / danh mục con / tìm kiếm).
// Kết quả mặc định + giá trị bộ lọc được truy vấn ở server (ISR), bộ lọc chạy ở client qua /api/catalog.
import { Suspense } from 'react';
import Link from '@/components/i18n/Link';
import { EMPTY_FILTERS, SHORTCUT_SORTS, serializeFilters } from '@/lib/catalog/filters';
import { getFacets, searchProducts } from '@/lib/catalog/search';
import type { Locale } from '@/lib/i18n/config';
import { getDict } from '@/lib/i18n/dict';
import ProductBrowser from './catalog/ProductBrowser';
import type { ProductPresets } from './catalog/useProductQuery';
import ProductCell from './ProductCard';

/** Chạy trước khi lưới mặc định hiện: URL có tham số bộ lọc / sắp xếp → ẩn lưới đó (React sẽ thay bằng kết quả đúng). */
const FILTER_KEYS = ['q', 'cat', 'mat', 'color', 'size', 'min', 'max', 'stock', 'avail', 'sale', 'sort', 'page'];
const FALLBACK_GUARD = `(function(){try{var s=new URLSearchParams(location.search),k=${JSON.stringify(FILTER_KEYS)};if(k.some(function(x){return s.has(x)})){var g=document.currentScript.nextElementSibling;if(g)g.style.visibility='hidden'}}catch(e){}})()`;

export default async function ProductListing({
  locale,
  kicker,
  kickerClass = 'accent',
  title,
  intro,
  scope,
  crumbs = [],
  headless = false,
  quickCats = false,
}: {
  locale: Locale;
  kicker: string;
  kickerClass?: string;
  title: string;
  intro?: string;
  /** Slug danh mục phạm vi trang; trống = tất cả sản phẩm. */
  scope?: string;
  crumbs?: { label: string; href: string }[];
  /** Trang tự vẽ tiêu đề (vd. ảnh hero trang phòng) → không lặp kicker / H1. */
  headless?: boolean;
  /** Hàng chọn nhanh theo loại (danh mục trong phạm vi) phía trên lưới. */
  quickCats?: boolean;
}) {
  const t = getDict(locale);
  // Trang tất cả sản phẩm: tính sẵn trang 1 cho lối tắt Hàng mới / Bán chạy / Giảm giá (menu Sản phẩm) → hiện đúng thứ tự ngay khi mở.
  const shortcutFilters = scope ? [] : SHORTCUT_SORTS.map((sort) => ({ ...EMPTY_FILTERS, sort }));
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
  const empty = initial !== null && initial.total === 0;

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
          <p className={`kicker ${kickerClass}`}>{kicker}</p>
          <h1 className="h2">{title}</h1>
          {intro && <p className="muted plist-intro">{intro}</p>}
        </>
      )}
      {empty ? (
        <p className="muted" style={{ marginTop: 12 }}>{t.listing.emptyCategory}</p>
      ) : (
        // useSearchParams (bộ lọc trên URL) cần Suspense; fallback = lưới mặc định render ở server (không JS vẫn xem được).
        // Mở link có bộ lọc / sắp xếp (vd. ?sort=newest): ẩn lưới mặc định ngay để khách không thấy sai thứ tự trước khi kết quả đúng hiện ra.
        <Suspense
          fallback={
            <>
              <script dangerouslySetInnerHTML={{ __html: FALLBACK_GUARD }} />
              <div className="pgrid">
                {(initial?.items ?? []).map((p, i) => <ProductCell key={p.id} p={p} priority={i < 4} />)}
              </div>
            </>
          }
        >
          <ProductBrowser scope={scope} facets={facets} initial={initial} presets={presets} suggestions={initial?.items.slice(0, 4)} quickCats={quickCats} />
        </Suspense>
      )}
    </section>
  );
}
