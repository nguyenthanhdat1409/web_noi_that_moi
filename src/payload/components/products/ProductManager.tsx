'use client';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Gutter, toast, useAuth, useLocale } from '@payloadcms/ui';
import { Icon } from '../admin/icons';
import { ProductImage } from './ProductImage';
import { ProductDetailPanel } from './ProductDetailPanel';
import { StatusBadges } from './StatusBadges';
import {
  asMedia,
  asRel,
  effectivePrice,
  hasPrice,
  loadAllProducts,
  loadCategories,
  patchProduct,
  stockOf,
  stockText,
  trashProduct,
  vnd,
  type Product,
  type Rel,
  type StockKey,
} from './data';

// Trang quản lý Sản phẩm dạng "Furniture Inventory": lưới ảnh lớn / danh sách, lọc nhanh,
// panel chi tiết bên phải, sửa nhanh và thao tác hàng loạt. Dùng REST API sẵn có của Payload.

type View = 'grid' | 'list';
type Quick = 'all' | 'in' | 'out';
type Sort = 'sortOrder' | 'name' | '-name' | 'price' | '-price' | '-createdAt';
type Filters = {
  category: string;
  stock: '' | StockKey;
  status: '' | 'published' | 'draft';
  featured: boolean;
  priceMin: string;
  priceMax: string;
};

const PAGE = 24;
const EMPTY_FILTERS: Filters = { category: '', stock: '', status: '', featured: false, priceMin: '', priceMax: '' };
const SORTS: { value: Sort; label: string }[] = [
  { value: 'sortOrder', label: 'Thứ tự hiển thị' },
  { value: '-createdAt', label: 'Mới nhất' },
  { value: 'name', label: 'Tên A → Z' },
  { value: '-name', label: 'Tên Z → A' },
  { value: 'price', label: 'Giá thấp → cao' },
  { value: '-price', label: 'Giá cao → thấp' },
];

const store = {
  get(key: string) {
    try {
      return window.localStorage.getItem(key);
    } catch {
      return null;
    }
  },
  set(key: string, v: string) {
    try {
      window.localStorage.setItem(key, v);
    } catch {
      /* bỏ qua */
    }
  },
};

const norm = (s: unknown) =>
  String(s ?? '')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase();

const parseMoney = (s: string) => {
  const t = s.replace(/[^\d]/g, '');
  return t ? Number(t) : null;
};

function Price({ p }: { p: Product }) {
  if (hasPrice(p.salePrice))
    return (
      <span className="lf-pm-price">
        <strong>{vnd(p.salePrice)}</strong>
        {hasPrice(p.price) ? <s>{vnd(p.price)}</s> : null}
      </span>
    );
  if (hasPrice(p.price))
    return (
      <span className="lf-pm-price">
        <strong>{vnd(p.price)}</strong>
      </span>
    );
  return (
    <span className="lf-pm-price">
      <strong className="is-muted">Liên hệ</strong>
    </span>
  );
}

function RowMenu({
  p,
  canEdit,
  onOpen,
  onToggleFeatured,
  onTrash,
}: {
  p: Product;
  canEdit: boolean;
  onOpen: () => void;
  onToggleFeatured: () => void;
  onTrash: () => void;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent) => ref.current && !ref.current.contains(e.target as Node) && setOpen(false);
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('mousedown', close);
    document.addEventListener('keydown', esc);
    return () => {
      document.removeEventListener('mousedown', close);
      document.removeEventListener('keydown', esc);
    };
  }, [open]);
  const siteUrl = p._status === 'published' && p.slug ? `/san-pham/${p.slug}` : null;
  const item = (fn: () => void) => (e: React.MouseEvent) => {
    e.stopPropagation();
    setOpen(false);
    fn();
  };
  return (
    <div className="lf-pm-menu" ref={ref} onClick={(e) => e.stopPropagation()}>
      <button type="button" className="lf-pm-iconbtn lf-pm-iconbtn--sm" aria-label="Thao tác" aria-expanded={open} onClick={() => setOpen((o) => !o)}>
        <Icon name="more" size={18} />
      </button>
      {open ? (
        <div className="lf-dropdown lf-pm-menu__panel" role="menu">
          <button type="button" role="menuitem" className="lf-dropdown__item" onClick={item(onOpen)}>
            <span className="lf-dropdown__icon">
              <Icon name="eye" size={16} />
            </span>
            <span className="lf-dropdown__text">
              <strong>Xem chi tiết</strong>
            </span>
          </button>
          <a role="menuitem" className="lf-dropdown__item" href={`/admin/collections/products/${p.id}`}>
            <span className="lf-dropdown__icon">
              <Icon name="edit" size={16} />
            </span>
            <span className="lf-dropdown__text">
              <strong>Chỉnh sửa</strong>
            </span>
          </a>
          {siteUrl ? (
            <a role="menuitem" className="lf-dropdown__item" href={siteUrl} target="_blank" rel="noreferrer">
              <span className="lf-dropdown__icon">
                <Icon name="external" size={16} />
              </span>
              <span className="lf-dropdown__text">
                <strong>Xem trên website</strong>
              </span>
            </a>
          ) : null}
          {canEdit ? (
            <>
              <button type="button" role="menuitem" className="lf-dropdown__item" onClick={item(onToggleFeatured)}>
                <span className="lf-dropdown__icon">
                  <Icon name="star" size={16} />
                </span>
                <span className="lf-dropdown__text">
                  <strong>{p.featured ? 'Bỏ nổi bật' : 'Đánh dấu nổi bật'}</strong>
                </span>
              </button>
              <div className="lf-dropdown__sep" />
              <button type="button" role="menuitem" className="lf-dropdown__item lf-dropdown__item--danger" onClick={item(onTrash)}>
                <span className="lf-dropdown__icon">
                  <Icon name="trash" size={16} />
                </span>
                <span className="lf-dropdown__text">
                  <strong>Chuyển vào thùng rác</strong>
                </span>
              </button>
            </>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}

export function ProductManager({ hasCreatePermission = true, onTableMode }: { hasCreatePermission?: boolean; onTableMode?: () => void }) {
  const { user } = useAuth();
  const locale = useLocale();
  const localeCode = (locale as { code?: string } | undefined)?.code || 'vi';
  const canEdit = Boolean((user as { roles?: string[] } | null)?.roles?.includes('admin'));

  const [products, setProducts] = useState<Product[] | null>(null);
  const [total, setTotal] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [categories, setCategories] = useState<Rel[]>([]);
  const [view, setView] = useState<View>('grid');
  const [q, setQ] = useState('');
  const [quick, setQuick] = useState<Quick>('all');
  const [sort, setSort] = useState<Sort>('sortOrder');
  const [filters, setFilters] = useState<Filters>(EMPTY_FILTERS);
  const [showFilters, setShowFilters] = useState(false);
  const [shown, setShown] = useState(PAGE);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [openId, setOpenId] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [confirmTrash, setConfirmTrash] = useState<Product[] | null>(null);
  const sentinel = useRef<HTMLDivElement>(null);

  // Ghi nhớ kiểu xem & sắp xếp trên trình duyệt này.
  useEffect(() => {
    const v = store.get('lf-products-view');
    if (v === 'grid' || v === 'list') setView(v);
    const s = store.get('lf-products-sort');
    if (s && SORTS.some((x) => x.value === s)) setSort(s as Sort);
  }, []);
  useEffect(() => store.set('lf-products-view', view), [view]);
  useEffect(() => store.set('lf-products-sort', sort), [sort]);

  const reload = useCallback(async () => {
    setError(null);
    try {
      await loadAllProducts(localeCode, (docs, t) => {
        setProducts(docs);
        setTotal(t);
      });
    } catch (e) {
      setError((e as Error).message);
      setProducts((p) => p ?? []);
    }
  }, [localeCode]);

  useEffect(() => {
    setProducts(null);
    void reload();
    loadCategories(localeCode)
      .then(setCategories)
      .catch(() => setCategories([]));
  }, [reload, localeCode]);

  // ---------- lọc / sắp xếp (trên dữ liệu thật đã tải) ----------
  const counts = useMemo(() => {
    const c = { all: 0, in: 0, out: 0 };
    for (const p of products ?? []) {
      c.all += 1;
      const s = stockOf(p);
      if (s === 'out') c.out += 1;
      else if (s === 'in' || s === 'low') c.in += 1;
    }
    return c;
  }, [products]);

  const filtered = useMemo(() => {
    const list = products ?? [];
    const needle = norm(q.trim());
    const min = parseMoney(filters.priceMin);
    const max = parseMoney(filters.priceMax);
    const out = list.filter((p) => {
      if (needle && !norm(p.name).includes(needle) && !norm(p.code).includes(needle)) return false;
      const s = stockOf(p);
      if (quick === 'in' && !(s === 'in' || s === 'low')) return false;
      if (quick === 'out' && s !== 'out') return false;
      if (filters.stock && s !== filters.stock) return false;
      if (filters.status && (p._status ?? 'draft') !== filters.status) return false;
      if (filters.featured && !p.featured) return false;
      if (filters.category && !(p.categories ?? []).some((c) => String(asRel(c)?.id ?? c) === filters.category)) return false;
      if (min !== null || max !== null) {
        const price = effectivePrice(p);
        if (price === null) return false;
        if (min !== null && price < min) return false;
        if (max !== null && price > max) return false;
      }
      return true;
    });
    const by = (a: Product, b: Product) => {
      switch (sort) {
        case 'name':
          return String(a.name ?? '').localeCompare(String(b.name ?? ''), 'vi');
        case '-name':
          return String(b.name ?? '').localeCompare(String(a.name ?? ''), 'vi');
        case 'price':
        case '-price': {
          const pa = effectivePrice(a);
          const pb = effectivePrice(b);
          if (pa === null && pb === null) return 0;
          if (pa === null) return 1; // "Liên hệ" luôn ở cuối
          if (pb === null) return -1;
          return sort === 'price' ? pa - pb : pb - pa;
        }
        case '-createdAt':
          return String(b.createdAt ?? '').localeCompare(String(a.createdAt ?? ''));
        default:
          return (a.sortOrder ?? 0) - (b.sortOrder ?? 0) || String(a.name ?? '').localeCompare(String(b.name ?? ''), 'vi');
      }
    };
    return out.sort(by);
  }, [products, q, quick, filters, sort]);

  useEffect(() => setShown(PAGE), [q, quick, filters, sort]);
  const visible = filtered.slice(0, shown);
  const activeFilterCount =
    (filters.category ? 1 : 0) + (filters.stock ? 1 : 0) + (filters.status ? 1 : 0) + (filters.featured ? 1 : 0) + (filters.priceMin || filters.priceMax ? 1 : 0);

  // Tải thêm khi cuộn tới cuối danh sách.
  useEffect(() => {
    const el = sentinel.current;
    if (!el || shown >= filtered.length) return;
    const io = new IntersectionObserver((entries) => {
      if (entries.some((e) => e.isIntersecting)) setShown((s) => s + PAGE);
    }, { rootMargin: '400px' });
    io.observe(el);
    return () => io.disconnect();
  }, [shown, filtered.length]);

  // ---------- chọn nhiều ----------
  const toggle = (id: Product['id']) =>
    setSelected((s) => {
      const n = new Set(s);
      const k = String(id);
      if (n.has(k)) n.delete(k);
      else n.add(k);
      return n;
    });
  const allVisibleSelected = visible.length > 0 && visible.every((p) => selected.has(String(p.id)));
  const selectVisible = () =>
    setSelected((s) => {
      const n = new Set(s);
      if (allVisibleSelected) visible.forEach((p) => n.delete(String(p.id)));
      else visible.forEach((p) => n.add(String(p.id)));
      return n;
    });
  const selectedDocs = (products ?? []).filter((p) => selected.has(String(p.id)));

  const applyLocal = (patch: Partial<Product> & { id: Product['id'] }) =>
    setProducts((list) => (list ?? []).map((p) => (String(p.id) === String(patch.id) ? { ...p, ...patch } : p)));

  async function runBulk(label: string, docs: Product[], fn: (p: Product) => Promise<Partial<Product> | 'removed'>) {
    if (!docs.length) return;
    setBusy(true);
    let ok = 0;
    const failed: string[] = [];
    const removed = new Set<string>();
    for (const p of docs) {
      try {
        const r = await fn(p);
        if (r === 'removed') removed.add(String(p.id));
        else applyLocal({ id: p.id, ...r });
        ok += 1;
      } catch (e) {
        failed.push(`${p.code ?? p.id}: ${(e as Error).message}`);
      }
    }
    if (removed.size) {
      setProducts((list) => (list ?? []).filter((p) => !removed.has(String(p.id))));
      setTotal((t) => t - removed.size);
      if (openId && removed.has(openId)) setOpenId(null);
    }
    setSelected(new Set());
    setBusy(false);
    if (ok) toast.success(`${label}: ${ok} sản phẩm.`);
    if (failed.length) toast.error(`Không thực hiện được ${failed.length} sản phẩm. ${failed.slice(0, 2).join('; ')}`);
  }

  const bulkPublish = (publish: boolean) =>
    runBulk(publish ? 'Đã xuất bản' : 'Đã chuyển về bản nháp', selectedDocs, async (p) => {
      await patchProduct(p, {}, localeCode, publish ? 'publish' : 'unpublish');
      return { _status: publish ? 'published' : 'draft' };
    });
  const bulkFeatured = (featured: boolean, docs = selectedDocs) =>
    runBulk(featured ? 'Đã đánh dấu nổi bật' : 'Đã bỏ nổi bật', docs, async (p) => {
      await patchProduct(p, { featured }, localeCode);
      return { featured };
    });
  const doTrash = (docs: Product[]) =>
    runBulk('Đã chuyển vào thùng rác', docs, async (p) => {
      await trashProduct(p.id);
      return 'removed';
    });

  const openProduct = (products ?? []).find((p) => String(p.id) === openId) ?? null;

  // ---------- render ----------
  const loading = products === null;

  const card = (p: Product) => {
    const isSel = selected.has(String(p.id));
    const cats = (p.categories ?? []).map(asRel).filter(Boolean) as Rel[];
    return (
      <article
        key={p.id}
        className={`lf-pm-card${isSel ? ' is-selected' : ''}${String(p.id) === openId ? ' is-open' : ''}`}
        onClick={() => setOpenId(String(p.id))}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            setOpenId(String(p.id));
          }
        }}
        tabIndex={0}
        aria-label={`${p.name ?? ''} – ${p.code ?? ''}`}
      >
        <div className="lf-pm-card__media">
          <ProductImage media={asMedia(p.featuredImage)} variant="card" alt={p.name ?? ''} />
          <div className="lf-pm-card__badges">
            <StatusBadges product={p} compact />
          </div>
          {canEdit ? (
            <label className="lf-pm-select" onClick={(e) => e.stopPropagation()}>
              <input type="checkbox" checked={isSel} onChange={() => toggle(p.id)} aria-label={`Chọn ${p.name ?? p.code}`} />
              <span aria-hidden="true">
                <Icon name="check" size={13} />
              </span>
            </label>
          ) : null}
          <div className="lf-pm-card__menu">
            <RowMenu
              p={p}
              canEdit={canEdit}
              onOpen={() => setOpenId(String(p.id))}
              onToggleFeatured={() => void bulkFeatured(!p.featured, [p])}
              onTrash={() => setConfirmTrash([p])}
            />
          </div>
        </div>
        <div className="lf-pm-card__body">
          <div className="lf-pm-card__meta">
            <code className="lf-pm-sku">{p.code}</code>
            {cats[0]?.title ? <span className="lf-pm-card__cat">{cats[0].title}</span> : null}
          </div>
          <h3 className="lf-pm-card__name">{p.name || '(Chưa đặt tên)'}</h3>
          <div className="lf-pm-card__foot">
            <Price p={p} />
            <span className={`lf-pm-stock lf-pm-stock--${stockOf(p)}`}>
              <span className={`lf-pm-dot lf-pm-dot--${stockOf(p)}`} />
              {stockText(p)}
            </span>
          </div>
        </div>
      </article>
    );
  };

  const row = (p: Product) => {
    const isSel = selected.has(String(p.id));
    const cats = (p.categories ?? []).map(asRel).filter(Boolean) as Rel[];
    return (
      <div
        key={p.id}
        role="row"
        className={`lf-pm-row${isSel ? ' is-selected' : ''}${String(p.id) === openId ? ' is-open' : ''}`}
        onClick={() => setOpenId(String(p.id))}
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === 'Enter') setOpenId(String(p.id));
        }}
      >
        {canEdit ? (
          <label className="lf-pm-select lf-pm-select--inline" onClick={(e) => e.stopPropagation()}>
            <input type="checkbox" checked={isSel} onChange={() => toggle(p.id)} aria-label={`Chọn ${p.name ?? p.code}`} />
            <span aria-hidden="true">
              <Icon name="check" size={13} />
            </span>
          </label>
        ) : null}
        <ProductImage media={asMedia(p.featuredImage)} variant="thumb" className="lf-pm-row__img" alt={p.name ?? ''} />
        <div className="lf-pm-row__main">
          <strong>{p.name || '(Chưa đặt tên)'}</strong>
          <span>
            <code className="lf-pm-sku">{p.code}</code>
            {cats.length ? <> · {cats.map((c) => c.title).join(', ')}</> : null}
          </span>
        </div>
        <div className="lf-pm-row__price">
          <Price p={p} />
        </div>
        <div className="lf-pm-row__stock">
          <span className={`lf-pm-stock lf-pm-stock--${stockOf(p)}`}>
            <span className={`lf-pm-dot lf-pm-dot--${stockOf(p)}`} />
            {stockText(p)}
          </span>
        </div>
        <div className="lf-pm-row__badges">
          <StatusBadges product={p} compact />
        </div>
        <RowMenu
          p={p}
          canEdit={canEdit}
          onOpen={() => setOpenId(String(p.id))}
          onToggleFeatured={() => void bulkFeatured(!p.featured, [p])}
          onTrash={() => setConfirmTrash([p])}
        />
      </div>
    );
  };

  return (
    <Gutter className="lf-pm">
      <header className="lf-pm-head">
        <div>
          <span className="lf-eyebrow">Quản lý kho nội thất</span>
          <h1>
            Sản phẩm <span className="lf-pm-head__count">{loading ? '…' : total}</span>
          </h1>
          <p>Ảnh sản phẩm là trọng tâm: bấm vào một sản phẩm để xem nhanh, sửa giá, tồn kho và trạng thái.</p>
        </div>
        <div className="lf-pm-head__actions">
          <a className="lf-btn lf-btn--light" href="/admin/collections/product-imports/create" title="Thêm / cập nhật nhiều sản phẩm bằng file Excel">
            <Icon name="upload" size={16} /> Import Excel
          </a>
          {hasCreatePermission && canEdit ? (
            <a className="lf-btn lf-btn--primary" href="/admin/collections/products/create">
              <Icon name="plus" size={16} /> Thêm sản phẩm
            </a>
          ) : null}
        </div>
      </header>

      <div className="lf-pm-toolbar">
        <label className="lf-pm-search">
          <Icon name="search" size={16} />
          <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Tìm theo tên hoặc mã SKU…" aria-label="Tìm sản phẩm" />
          {q ? (
            <button type="button" onClick={() => setQ('')} aria-label="Xoá tìm kiếm">
              <Icon name="x" size={14} />
            </button>
          ) : null}
        </label>

        <div className="lf-pm-seg" role="tablist" aria-label="Lọc nhanh">
          {(
            [
              ['all', 'Tất cả', counts.all],
              ['in', 'Còn hàng', counts.in],
              ['out', 'Hết hàng', counts.out],
            ] as const
          ).map(([k, label, n]) => (
            <button key={k} type="button" role="tab" aria-selected={quick === k} className={quick === k ? 'is-active' : ''} onClick={() => setQuick(k)}>
              {label} <span>{loading ? '' : n}</span>
            </button>
          ))}
        </div>

        <div className="lf-pm-toolbar__right">
          <button
            type="button"
            className={`lf-btn lf-btn--light lf-btn--sm${showFilters || activeFilterCount ? ' is-on' : ''}`}
            onClick={() => setShowFilters((v) => !v)}
            aria-expanded={showFilters}
          >
            <Icon name="sliders" size={16} /> Bộ lọc{activeFilterCount ? <span className="lf-pm-pillcount">{activeFilterCount}</span> : null}
          </button>
          <label className="lf-pm-sort">
            <span className="lf-sr">Sắp xếp</span>
            <select value={sort} onChange={(e) => setSort(e.target.value as Sort)} aria-label="Sắp xếp">
              {SORTS.map((s) => (
                <option key={s.value} value={s.value}>
                  {s.label}
                </option>
              ))}
            </select>
            <Icon name="chevronDown" size={14} />
          </label>
          <div className="lf-pm-viewtoggle" role="group" aria-label="Kiểu hiển thị">
            <button type="button" className={view === 'grid' ? 'is-active' : ''} onClick={() => setView('grid')} aria-pressed={view === 'grid'} title="Dạng lưới">
              <Icon name="grid" size={16} />
            </button>
            <button type="button" className={view === 'list' ? 'is-active' : ''} onClick={() => setView('list')} aria-pressed={view === 'list'} title="Dạng danh sách">
              <Icon name="list" size={16} />
            </button>
          </div>
        </div>
      </div>

      {showFilters ? (
        <div className="lf-pm-filters">
          <label>
            <span>Danh mục</span>
            <select value={filters.category} onChange={(e) => setFilters({ ...filters, category: e.target.value })}>
              <option value="">Tất cả danh mục</option>
              {categories.map((c) => (
                <option key={c.id} value={String(c.id)}>
                  {c.title}
                </option>
              ))}
            </select>
          </label>
          <label>
            <span>Tồn kho</span>
            <select value={filters.stock} onChange={(e) => setFilters({ ...filters, stock: e.target.value as Filters['stock'] })}>
              <option value="">Tất cả</option>
              <option value="in">Còn hàng</option>
              <option value="low">Sắp hết hàng</option>
              <option value="out">Hết hàng</option>
              <option value="order">Nhận đặt làm</option>
            </select>
          </label>
          <label>
            <span>Trạng thái</span>
            <select value={filters.status} onChange={(e) => setFilters({ ...filters, status: e.target.value as Filters['status'] })}>
              <option value="">Tất cả</option>
              <option value="published">Đã xuất bản</option>
              <option value="draft">Bản nháp</option>
            </select>
          </label>
          <label className="lf-pm-filters__price">
            <span>Khoảng giá (₫)</span>
            <span className="lf-pm-filters__range">
              <input inputMode="numeric" placeholder="Từ" value={filters.priceMin} onChange={(e) => setFilters({ ...filters, priceMin: e.target.value })} />
              <i>–</i>
              <input inputMode="numeric" placeholder="Đến" value={filters.priceMax} onChange={(e) => setFilters({ ...filters, priceMax: e.target.value })} />
            </span>
          </label>
          <label className="lf-pm-check">
            <input type="checkbox" checked={filters.featured} onChange={(e) => setFilters({ ...filters, featured: e.target.checked })} />
            <span>Chỉ sản phẩm nổi bật</span>
          </label>
          <button type="button" className="lf-link" onClick={() => setFilters(EMPTY_FILTERS)} disabled={!activeFilterCount}>
            Xoá bộ lọc
          </button>
        </div>
      ) : null}

      {canEdit && visible.length ? (
        <div className="lf-pm-selectbar">
          <label className="lf-pm-check">
            <input type="checkbox" checked={allVisibleSelected} onChange={selectVisible} />
            <span>Chọn {visible.length} sản phẩm đang hiển thị</span>
          </label>
          <span className="lf-pm-selectbar__info">
            {filtered.length === (products?.length ?? 0) ? `${filtered.length} sản phẩm` : `${filtered.length} / ${products?.length ?? 0} sản phẩm khớp bộ lọc`}
          </span>
        </div>
      ) : null}

      {error ? (
        <div className="lf-pm-state lf-pm-state--error">
          <Icon name="alert" size={28} />
          <strong>Không tải được danh sách sản phẩm</strong>
          <span>Lỗi: {error}. Kiểm tra kết nối rồi thử lại.</span>
          <button type="button" className="lf-btn lf-btn--light" onClick={() => void reload()}>
            <Icon name="refresh" size={16} /> Thử lại
          </button>
        </div>
      ) : null}

      {loading ? (
        <div className={view === 'grid' ? 'lf-pm-grid' : 'lf-pm-list'} aria-busy="true" aria-label="Đang tải">
          {Array.from({ length: view === 'grid' ? 8 : 6 }).map((_, i) =>
            view === 'grid' ? (
              <div key={i} className="lf-pm-card lf-pm-card--skeleton">
                <div className="lf-pm-card__media">
                  <span className="lf-skel lf-skel--block" />
                </div>
                <div className="lf-pm-card__body">
                  <span className="lf-skel lf-skel--short" />
                  <span className="lf-skel" />
                  <span className="lf-skel lf-skel--short" />
                </div>
              </div>
            ) : (
              <div key={i} className="lf-pm-row lf-pm-row--skeleton">
                <span className="lf-skel lf-skel--thumb" />
                <span className="lf-skel" />
              </div>
            ),
          )}
        </div>
      ) : null}

      {!loading && !error && filtered.length === 0 ? (
        <div className="lf-pm-state">
          <Icon name={(products?.length ?? 0) === 0 ? 'sofa' : 'search'} size={30} />
          {(products?.length ?? 0) === 0 ? (
            <>
              <strong>Chưa có sản phẩm nào</strong>
              <span>Thêm sản phẩm đầu tiên hoặc import nhiều sản phẩm từ file Excel.</span>
              {canEdit ? (
                <a className="lf-btn lf-btn--primary" href="/admin/collections/products/create">
                  <Icon name="plus" size={16} /> Thêm sản phẩm
                </a>
              ) : null}
            </>
          ) : (
            <>
              <strong>Không có sản phẩm phù hợp</strong>
              <span>Thử từ khoá khác hoặc xoá bớt bộ lọc.</span>
              <button
                type="button"
                className="lf-btn lf-btn--light"
                onClick={() => {
                  setQ('');
                  setQuick('all');
                  setFilters(EMPTY_FILTERS);
                }}
              >
                Xoá tìm kiếm & bộ lọc
              </button>
            </>
          )}
        </div>
      ) : null}

      {!loading && filtered.length > 0 ? (
        view === 'grid' ? (
          <div className="lf-pm-grid">{visible.map(card)}</div>
        ) : (
          <div className="lf-pm-list" role="table" aria-label="Danh sách sản phẩm">
            <div className="lf-pm-row lf-pm-row--head" role="row">
              {canEdit ? <span /> : null}
              <span />
              <span>Sản phẩm</span>
              <span className="lf-pm-row__price">Giá</span>
              <span className="lf-pm-row__stock">Tồn kho</span>
              <span className="lf-pm-row__badges">Trạng thái</span>
              <span />
            </div>
            {visible.map(row)}
          </div>
        )
      ) : null}

      {!loading && shown < filtered.length ? (
        <div className="lf-pm-more" ref={sentinel}>
          <button type="button" className="lf-btn lf-btn--light" onClick={() => setShown((s) => s + PAGE)}>
            Tải thêm ({filtered.length - shown} sản phẩm)
          </button>
        </div>
      ) : null}

      <p className="lf-pm-foot">
        Cần bảng dữ liệu đầy đủ của Payload (chọn cột, sửa hàng loạt nâng cao)?{' '}
        <button type="button" className="lf-link" onClick={onTableMode}>
          <Icon name="table" size={14} /> Mở dạng bảng
        </button>
        {' · '}
        <a className="lf-link" href="/admin/collections/products/trash">
          <Icon name="trash" size={14} /> Thùng rác
        </a>
      </p>

      {canEdit && selected.size > 0 ? (
        <div className="lf-pm-bulk" role="toolbar" aria-label="Thao tác hàng loạt">
          <strong>Đã chọn {selected.size}</strong>
          <button type="button" className="lf-btn lf-btn--light lf-btn--sm" disabled={busy} onClick={() => void bulkPublish(true)}>
            <Icon name="check" size={15} /> Xuất bản
          </button>
          <button type="button" className="lf-btn lf-btn--light lf-btn--sm" disabled={busy} onClick={() => void bulkPublish(false)}>
            Chuyển nháp
          </button>
          <button type="button" className="lf-btn lf-btn--light lf-btn--sm" disabled={busy} onClick={() => void bulkFeatured(true)}>
            <Icon name="star" size={15} /> Nổi bật
          </button>
          <button type="button" className="lf-btn lf-btn--light lf-btn--sm" disabled={busy} onClick={() => void bulkFeatured(false)}>
            Bỏ nổi bật
          </button>
          <button type="button" className="lf-btn lf-btn--danger-ghost lf-btn--sm" disabled={busy} onClick={() => setConfirmTrash(selectedDocs)}>
            <Icon name="trash" size={15} /> Xoá
          </button>
          <button type="button" className="lf-pm-iconbtn lf-pm-iconbtn--sm" onClick={() => setSelected(new Set())} aria-label="Bỏ chọn">
            <Icon name="x" size={16} />
          </button>
          {busy ? <span className="lf-pm-bulk__busy">Đang xử lý…</span> : null}
        </div>
      ) : null}

      {confirmTrash ? (
        <div className="lf-pm-confirm" role="alertdialog" aria-modal="true" aria-labelledby="lf-pm-confirm-title">
          <div className="lf-pm-confirm__box">
            <span className="lf-pm-confirm__icon">
              <Icon name="trash" size={22} />
            </span>
            <h2 id="lf-pm-confirm-title">
              Chuyển {confirmTrash.length > 1 ? `${confirmTrash.length} sản phẩm` : `“${confirmTrash[0]?.name ?? confirmTrash[0]?.code}”`} vào thùng rác?
            </h2>
            <p>Sản phẩm sẽ bị ẩn khỏi website. Bạn có thể khôi phục trong mục Thùng rác.</p>
            <div className="lf-pm-confirm__foot">
              <button type="button" className="lf-btn lf-btn--light" onClick={() => setConfirmTrash(null)}>
                Huỷ
              </button>
              <button
                type="button"
                className="lf-btn lf-btn--danger"
                disabled={busy}
                onClick={() => {
                  const docs = confirmTrash;
                  setConfirmTrash(null);
                  void doTrash(docs);
                }}
              >
                Chuyển vào thùng rác
              </button>
            </div>
          </div>
        </div>
      ) : null}

      {openProduct ? (
        <ProductDetailPanel
          product={openProduct}
          locale={localeCode}
          canEdit={canEdit}
          onClose={() => setOpenId(null)}
          onSaved={applyLocal}
          onTrash={(p) => setConfirmTrash([p])}
        />
      ) : null}
    </Gutter>
  );
}
