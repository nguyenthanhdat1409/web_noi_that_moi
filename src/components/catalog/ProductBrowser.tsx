'use client';
import { Suspense, useEffect, useRef, useState } from 'react';
import { useLocale, useT } from '@/components/i18n/LocaleProvider';
import Link from '@/components/i18n/Link';
import Icon from '@/components/Icon';
import ProductCell from '@/components/ProductCard';
import { ROOM_GROUPS } from '@/data/catalog';
import { STATUS_LINKS } from '@/data/menu';
import { COLORS, MATERIALS, facetLabel } from '@/lib/catalog/facets';
import { SORTS, activeFilterCount, type Filters, type SortKey } from '@/lib/catalog/filters';
import type { Facets } from '@/lib/catalog/search';
import type { CardProduct } from '@/lib/product';
import PriceRange from './PriceRange';
import SearchParamsSync from './SearchParamsSync';
import SortMenu from './SortMenu';
import { useProductQuery, type ProductPage, type ProductPresets } from './useProductQuery';

const statusLabel = (key: string, locale: string) => {
  const s = STATUS_LINKS.find((x) => x.key === key);
  return s ? (locale === 'en' ? s.en : s.title) : key;
};

const fmt = (n: number) => new Intl.NumberFormat('vi-VN').format(n);
const toggle = <T extends string>(list: T[], v: T) => (list.includes(v) ? list.filter((x) => x !== v) : [...list, v]);

type FacetCat = Facets['categories'][number];
/** Gom danh mục liền nhau cùng nhóm (trang phòng: "Sofa và ghế", "Bàn & kệ", "Đi kèm"…) – STT 20. */
function catSections(cats: FacetCat[]) {
  const out: { group?: string; extra?: boolean; items: FacetCat[] }[] = [];
  for (const c of cats) {
    const last = out[out.length - 1];
    if (last && last.group === c.group && !!last.extra === !!c.extra) last.items.push(c);
    else out.push({ group: c.group, extra: c.extra, items: [c] });
  }
  return out;
}

type Props = {
  /** Slug danh mục phạm vi trang (phòng / danh mục con). Trống = mọi sản phẩm. */
  scope?: string;
  facets: Facets;
  /** Kết quả mặc định (không lọc) render sẵn ở server → hiện ngay, tốt cho SEO. */
  initial: ProductPage | null;
  /** Trang 1 tính sẵn cho các lối tắt sắp xếp (Hàng mới / Bán chạy / Giảm giá). */
  presets?: ProductPresets;
  /** Gợi ý khi không có kết quả. */
  suggestions?: CardProduct[];
  /** Hàng chọn nhanh theo loại (trang phòng): bấm → lọc theo danh mục + cuộn tới lưới. */
  quickCats?: boolean;
};

/** Lọc theo tình trạng hàng trong bảng lọc (Mới về / Sale vào từ menu, vẫn hiện chip để bỏ). */
const AVAIL_FILTERS = ['in-stock', 'made-to-order', 'new'] as const;

/** Danh sách sản phẩm có bộ lọc (sidebar trên desktop, drawer trên mobile), sắp xếp, "Xem thêm". */
export default function ProductBrowser({ scope, facets, initial, presets, suggestions = [], quickCats = false }: Props) {
  const t = useT();
  const tf = t.filters;
  const locale = useLocale();
  const rooms = ROOM_GROUPS.map((r) => ({ slug: r.slug, label: locale === 'en' ? r.en : r.title }));
  const [qs, setQs] = useState('');
  const { filters, data, status, update, loadMore, retry } = useProductQuery({ scope, initial, presets, qs });
  const [drawer, setDrawer] = useState(false);
  const drawerRef = useRef<HTMLDivElement>(null);
  const openerRef = useRef<HTMLButtonElement>(null);
  const nActive = activeFilterCount(filters);
  const mainRef = useRef<HTMLDivElement>(null);
  /** Chọn nhanh một loại (null = tất cả) rồi cuộn tới đầu lưới nếu đang ở xa. */
  const pickQuick = (slug: string | null) => {
    update({ cats: slug ? [slug] : [] });
    const el = mainRef.current;
    if (el && el.getBoundingClientRect().top < 0) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };
  const busy = status === 'loading';
  const total = data?.total ?? 0;

  useEffect(() => {
    if (!drawer) return;
    const opener = openerRef.current;
    document.body.style.overflow = 'hidden';
    drawerRef.current?.querySelector<HTMLElement>('button, input, select')?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setDrawer(false);
      if (e.key === 'Tab' && drawerRef.current) {
        const els = drawerRef.current.querySelectorAll<HTMLElement>('button:not([disabled]), input, select, a[href]');
        const first = els[0];
        const last = els[els.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last?.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first?.focus(); }
      }
    };
    document.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = '';
      document.removeEventListener('keydown', onKey);
      opener?.focus();
    };
  }, [drawer]);

  // Chip "đang lọc" (bấm để bỏ).
  const chips: { key: string; label: string; patch: Partial<Filters> }[] = [
    ...filters.cats.map((c) => ({ key: `c-${c}`, label: facets.categories.find((x) => x.slug === c)?.title ?? c, patch: { cats: filters.cats.filter((x) => x !== c) } })),
    ...filters.rooms.map((r) => ({ key: `room-${r}`, label: rooms.find((x) => x.slug === r)?.label ?? r, patch: { rooms: filters.rooms.filter((x) => x !== r) } })),
    ...filters.materials.map((m) => ({ key: `m-${m}`, label: facetLabel(MATERIALS, m, locale), patch: { materials: filters.materials.filter((x) => x !== m) } })),
    ...filters.colors.map((c) => ({ key: `co-${c}`, label: facetLabel(COLORS, c, locale), patch: { colors: filters.colors.filter((x) => x !== c) } })),
    ...filters.sizes.map((s) => ({ key: `s-${s}`, label: tf.sizeGroups[s] ?? s, patch: { sizes: filters.sizes.filter((x) => x !== s) } })),
    ...(filters.priceMin !== undefined || filters.priceMax !== undefined
      ? [{ key: 'price', label: `${filters.priceMin !== undefined ? fmt(filters.priceMin) : '0'} – ${filters.priceMax !== undefined ? fmt(filters.priceMax) : '∞'}₫`, patch: { priceMin: undefined, priceMax: undefined } }]
      : []),
    ...(filters.contact ? [{ key: 'contact', label: locale === 'en' ? 'Contact for price' : 'Giá liên hệ', patch: { contact: false } }] : []),
    ...(filters.inStock ? [{ key: 'stock', label: tf.inStock, patch: { inStock: false } }] : []),
    // Lọc từ menu "Bộ sưu tập → Theo tình trạng hàng" / lối tắt "Giảm giá".
    ...filters.avail.map((a) => ({ key: `a-${a}`, label: statusLabel(a, locale), patch: { avail: filters.avail.filter((x) => x !== a) } })),
    ...(filters.sale ? [{ key: 'sale', label: statusLabel('sale', locale), patch: { sale: false } }] : []),
  ];
  const clearAll = () => update({ cats: [], rooms: [], materials: [], colors: [], sizes: [], priceMin: undefined, priceMax: undefined, contact: false, inStock: false, avail: [], sale: false });

  const panel = (
    <div className="pf-groups">
      {!scope && (
        <fieldset className="pf-group">
          <legend>{locale === 'en' ? 'Room' : 'Phòng'}</legend>
          {rooms.map(({ slug, label }) => (
            <label key={slug} className="pf-check">
              <input type="checkbox" checked={filters.rooms.includes(slug)} onChange={() => update({ rooms: toggle(filters.rooms, slug) })} />
              <span>{label}</span>
            </label>
          ))}
        </fieldset>
      )}
      {facets.categories.length > 1 && (
        <fieldset className="pf-group">
          <legend>{tf.category}</legend>
          {catSections(facets.categories).map((sec, i) => (
            <div key={`${sec.group ?? ''}-${i}`} className={`pf-sub${sec.extra ? ' is-extra' : ''}`} role={sec.group ? 'group' : undefined} aria-label={sec.group}>
              {sec.group && <p className="pf-sub-h" aria-hidden="true">{sec.group}</p>}
              {sec.items.map((c) => (
                <label key={c.slug} className="pf-check">
                  <input type="checkbox" checked={filters.cats.includes(c.slug)} onChange={() => update({ cats: toggle(filters.cats, c.slug) })} />
                  <span>{c.title}</span>
                </label>
              ))}
            </div>
          ))}
        </fieldset>
      )}
      {facets.price && facets.price.max > facets.price.min && (
        <fieldset className="pf-group">
          <legend>{tf.price}</legend>
          <PriceRange bounds={facets.price} min={filters.priceMin} max={filters.priceMax} onCommit={(min, max) => update({ priceMin: min, priceMax: max, contact:false })} />
        </fieldset>
      )}
      {facets.materials.length > 0 && (
        <fieldset className="pf-group">
          <legend>{tf.material}</legend>
          {facets.materials.map((m) => (
            <label key={m} className="pf-check">
              <input type="checkbox" checked={filters.materials.includes(m)} onChange={() => update({ materials: toggle(filters.materials, m) })} />
              <span>{facetLabel(MATERIALS, m, locale)}</span>
            </label>
          ))}
        </fieldset>
      )}
      {facets.colors.length > 0 && (
        <fieldset className="pf-group">
          <legend>{tf.color}</legend>
          <div className="pf-swatches">
            {facets.colors.map((c) => {
              const opt = COLORS.find((x) => x.value === c);
              return (
                <label key={c} className="pf-swatch" title={facetLabel(COLORS, c, locale)}>
                  <input type="checkbox" checked={filters.colors.includes(c)} onChange={() => update({ colors: toggle(filters.colors, c) })} />
                  <span className="pf-dot" style={{ background: opt?.hex }} aria-hidden="true" />
                  <span>{facetLabel(COLORS, c, locale)}</span>
                </label>
              );
            })}
          </div>
        </fieldset>
      )}
      {facets.sizes.length > 0 && (
        <fieldset className="pf-group">
          <legend>{tf.size}</legend>
          {facets.sizes.map((s) => (
            <label key={s} className="pf-check">
              <input type="checkbox" checked={filters.sizes.includes(s)} onChange={() => update({ sizes: toggle(filters.sizes, s) })} />
              <span>{tf.sizeGroups[s]}</span>
            </label>
          ))}
        </fieldset>
      )}
      <fieldset className="pf-group">
        <legend>{tf.availability}</legend>
        {AVAIL_FILTERS.map((a) => (
          <label key={a} className="pf-check">
            <input type="checkbox" checked={filters.avail.includes(a)} onChange={() => update({ avail: toggle(filters.avail, a) })} />
            <span>{statusLabel(a, locale)}</span>
          </label>
        ))}
      </fieldset>
      <fieldset className="pf-group">
        <legend className="sr-only">{tf.inStock}</legend>
        <label className="pf-check">
          <input type="checkbox" checked={!!filters.contact} onChange={() => update({ contact: !filters.contact, priceMin:undefined,priceMax:undefined })} />
          <span>{locale === 'en' ? 'Contact for price' : 'Giá liên hệ'}</span>
        </label>
        <label className="pf-check pf-switch">
          <input type="checkbox" role="switch" checked={filters.inStock} onChange={() => update({ inStock: !filters.inStock })} />
          <span>{tf.inStock}</span>
        </label>
      </fieldset>
    </div>
  );

  const items = data?.items ?? [];

  return (
    <div className="pb">
      <Suspense fallback={null}>
        <SearchParamsSync onChange={setQs} />
      </Suspense>
      <aside className="pb-side wide-only" aria-label={tf.title}>
        <div className="pb-side-head">
          <p className="pf-title">{tf.title}</p>
          {nActive > 0 && <button type="button" className="link-more small" onClick={clearAll}>{tf.clearAll}</button>}
        </div>
        {panel}
      </aside>

      <div className="pb-main" ref={mainRef}>
        {quickCats && facets.categories.length > 1 && (
          <div className="pb-quick" role="group" aria-label={tf.quickLabel}>
            <button type="button" className={`chip${filters.cats.length === 0 ? ' is-on' : ''}`} aria-pressed={filters.cats.length === 0} onClick={() => pickQuick(null)}>{tf.quickAll}</button>
            {facets.categories.map((c, i) => {
              const on = filters.cats.length === 1 && filters.cats[0] === c.slug;
              // Món đi kèm xếp sau, có nhãn nhóm ("Đi kèm") trước chip đầu tiên – STT 20.
              const firstExtra = c.extra && !facets.categories[i - 1]?.extra;
              return (
                <span key={c.slug} className="pb-quick-item">
                  {firstExtra && c.group && <span className="pb-quick-sep small muted">{c.group}</span>}
                  <button type="button" className={`chip${on ? ' is-on' : ''}`} aria-pressed={on} onClick={() => pickQuick(c.slug)}>{c.title}</button>
                </span>
              );
            })}
          </div>
        )}
        <div className="pb-bar">
          <button ref={openerRef} type="button" className="btn btn-ghost btn-sm narrow-only pb-open" onClick={() => setDrawer(true)} aria-haspopup="dialog" aria-expanded={drawer}>
            <Icon name="filter" size={18} stroke={1.8} /> {tf.openShort}{nActive > 0 && <span className="chip-n">{nActive}</span>}
          </button>
          <p className="muted small pb-count" aria-live="polite">{busy ? tf.loading : tf.count(total)}</p>
          <div className="pb-sort">
            <SortMenu<SortKey> label={tf.sort} value={filters.sort} options={SORTS.filter((s) => s !== 'sale')} labels={tf.sortOptions} onChange={(sort) => update({ sort })} />
          </div>
        </div>

        {chips.length > 0 && (
          <div className="pb-chips" aria-label={tf.active}>
            {chips.map((c) => (
              <button key={c.key} type="button" className="chip chip-sm" onClick={() => update(c.patch)} aria-label={tf.remove(c.label)}>
                {c.label} <Icon name="close" size={12} stroke={2} />
              </button>
            ))}
            <button type="button" className="link-more small" onClick={clearAll}>{tf.clearAll}</button>
          </div>
        )}

        {status === 'error' && !items.length ? (
          <div className="pb-state" role="alert">
            <p>{tf.error}</p>
            <button type="button" className="btn btn-ghost btn-sm" onClick={retry}>{t.common.retry}</button>
          </div>
        ) : !data && busy ? (
          <div className="pgrid" aria-busy="true">
            {Array.from({ length: 8 }, (_, i) => <div key={i} className="pcell card pcell-skeleton" aria-hidden="true" />)}
          </div>
        ) : items.length ? (
          <>
            <div className={`pgrid${busy ? ' is-busy' : ''}`} aria-busy={busy}>
              {items.map((p, i) => <ProductCell key={p.id} p={p} priority={i < 4} />)}
            </div>
            <div className="pb-more">
              {data?.hasMore && (
                <button type="button" className="btn btn-ghost" onClick={loadMore} disabled={status !== 'idle'}>
                  {status === 'loading-more' ? <><span className="spinner" aria-hidden="true" /> {tf.loading}</> : tf.loadMore}
                </button>
              )}
              {status === 'error' && <p className="form-error" role="alert">{tf.error} <button type="button" className="link-more small" onClick={retry}>{t.common.retry}</button></p>}
            </div>
          </>
        ) : filters.sale && !busy && nActive === 1 && !filters.q ? (
          <div className="pb-empty" role="status">
            <p className="pb-empty-title">{locale === 'en' ? 'There are currently no products on sale.' : 'Hiện chưa có sản phẩm giảm giá'}</p>
            <Link className="btn btn-ghost" href="/san-pham">{locale === 'en' ? 'View all products' : 'Xem tất cả sản phẩm'}</Link>
          </div>
        ) : (
          <div className="pb-empty">
            <p className="pb-empty-title">{tf.emptyTitle}</p>
            <p className="muted">{tf.emptyText}</p>
            {nActive > 0 && <button type="button" className="btn btn-ghost btn-sm" onClick={clearAll}>{tf.clearAll}</button>}
            {!filters.sale && suggestions.length > 0 && (
              <>
                <p className="pb-empty-sub">{tf.emptySuggest}</p>
                <div className="pgrid">{suggestions.slice(0, 4).map((p) => <ProductCell key={p.id} p={p} />)}</div>
              </>
            )}
          </div>
        )}
      </div>

      {drawer && (
        <div className="drawer-wrap pf-drawer-wrap">
          <button className="drawer-backdrop" aria-label={t.common.close} onClick={() => setDrawer(false)} />
          <div ref={drawerRef} className="drawer pf-drawer" role="dialog" aria-modal="true" aria-label={tf.title}>
            <div className="drawer-head">
              <p className="pf-title">{tf.title}</p>
              <button type="button" className="icon-btn" aria-label={t.common.close} onClick={() => setDrawer(false)}><Icon name="close" stroke={1.8} /></button>
            </div>
            <div className="pf-drawer-body">{panel}</div>
            <div className="pf-drawer-foot">
              <button type="button" className="btn btn-ghost btn-sm" onClick={clearAll} disabled={!nActive}>{tf.clearAll}</button>
              <button type="button" className="btn btn-wood btn-sm" onClick={() => setDrawer(false)}>{busy ? tf.loading : tf.apply(total)}</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
