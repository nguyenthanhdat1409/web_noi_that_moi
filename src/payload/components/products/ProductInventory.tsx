'use client';
import { toast, useAuth, useLocale } from '@payloadcms/ui';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { addProductSearch } from '../admin/productSearch';
import { Icon } from '../admin/icons';
import { ProductPanel } from './ProductPanel';
import { AVAILABILITY, type Opt, type Product, fetchJSON, imageOf, money, patchProducts, stockState } from './shared';
import { ViewSwitch, type ViewMode } from './ViewSwitch';

// Trang quản lý sản phẩm dạng "inventory": dữ liệu thật qua REST API của Payload
// (/api/products, /api/categories, /api/product-collections) – không mock, không đổi schema.

const PAGE_SIZE = 24;

// Chỉ lấy đúng các trường trang này dùng (Product trong ./shared) thay vì cả tài liệu:
// không kéo mô tả rich text, SEO, mọi cỡ ảnh, người cập nhật… → JSON mỗi trang nhỏ hơn ~8 lần.
const PRODUCT_FIELDS = [
  'name', 'code', 'slug', 'price', 'salePrice', 'availability', 'featured', 'sortOrder', 'material',
  'shortDescription', '_status', 'featuredImage', 'gallery', 'categories', 'collections', 'specs', 'variants',
  'updatedAt', 'createdAt',
];
const MEDIA_FIELDS = ['url', 'thumbnailURL', 'alt', 'filename', 'width', 'height', 'mimeType', 'sizes.thumbnail.url', 'sizes.card.url', 'sizes.large.url'];

/** Thêm select/populate gọn cho /api/products (dùng chung cho danh sách và thao tác hàng loạt). */
function addProductSelect(p: URLSearchParams) {
  for (const f of PRODUCT_FIELDS) p.set(`select[${f}]`, 'true');
  for (const f of MEDIA_FIELDS) p.set(`populate[media][${f}]`, 'true');
  p.set('populate[categories][title]', 'true');
  p.set('populate[product-collections][title]', 'true');
  return p;
}

const SORTS: { value: string; label: string }[] = [
  { value: 'sortOrder', label: 'Thứ tự hiển thị' },
  { value: '-createdAt', label: 'Mới nhất' },
  { value: '-updatedAt', label: 'Cập nhật gần đây' },
  { value: 'name', label: 'Tên A → Z' },
  { value: '-name', label: 'Tên Z → A' },
  { value: 'price', label: 'Giá tăng dần' },
  { value: '-price', label: 'Giá giảm dần' },
];

type Quick = 'all' | 'in-stock' | 'new' | 'made-to-order' | 'out' | 'featured' | 'draft';
const QUICK: { value: Quick; label: string }[] = [
  { value: 'all', label: 'Tất cả' },
  { value: 'in-stock', label: 'Có sẵn' },
  { value: 'new', label: 'Mới về' },
  { value: 'made-to-order', label: 'Đặt làm' },
  { value: 'out', label: 'Có mẫu hết hàng' },
  { value: 'featured', label: 'Nổi bật' },
  { value: 'draft', label: 'Bản nháp' },
];

type Filters = { category: string; collection: string; status: '' | 'published' | 'draft'; min: string; max: string; featuredOnly: boolean };
const EMPTY_FILTERS: Filters = { category: '', collection: '', status: '', min: '', max: '', featuredOnly: false };

function buildParams(opts: { q: string; quick: Quick; filters: Filters; sort: string; page: number; locale: string }) {
  const p = addProductSelect(new URLSearchParams({ limit: String(PAGE_SIZE), page: String(opts.page), depth: '1', draft: 'true', sort: opts.sort, locale: opts.locale }));
  let i = 0;
  const and = (field: string, op: string, value: string) => {
    p.set(`where[and][${i}][${field}][${op}]`, value);
    i += 1;
  };
  const q = opts.q.trim();
  if (q) {
    addProductSearch(p, q, `where[and][${i}]`);
    i += 1;
  }
  if (opts.quick === 'in-stock' || opts.quick === 'new' || opts.quick === 'made-to-order') and('availability', 'equals', opts.quick);
  if (opts.quick === 'out') and('variants.inStock', 'equals', 'false');
  if (opts.quick === 'featured' || opts.filters.featuredOnly) and('featured', 'equals', 'true');
  if (opts.quick === 'draft') and('_status', 'equals', 'draft');
  const f = opts.filters;
  if (f.category) and('categories', 'in', f.category);
  if (f.collection) and('collections', 'in', f.collection);
  if (f.status && opts.quick !== 'draft') and('_status', 'equals', f.status);
  const min = Number(f.min.replace(/\D/g, ''));
  const max = Number(f.max.replace(/\D/g, ''));
  if (f.min && min > 0) and('price', 'greater_than_equal', String(min));
  if (f.max && max > 0) and('price', 'less_than_equal', String(max));
  return p;
}

export function ProductInventory({
  mode,
  onModeChange,
  canCreate,
  newDocumentURL,
}: {
  mode: Exclude<ViewMode, 'table'>;
  onModeChange: (m: ViewMode) => void;
  canCreate: boolean;
  newDocumentURL: string;
}) {
  const { user } = useAuth();
  const locale = useLocale();
  const localeCode = (locale as { code?: string })?.code || 'vi';
  const isAdmin = Boolean((user as { roles?: string[] } | null)?.roles?.includes('admin'));

  const search = useSearchParams().get('search') ?? '';
  const [q, setQ] = useState(search);
  const [debouncedQ, setDebouncedQ] = useState(search);
  useEffect(() => { setQ(search); }, [search]);
  const [quick, setQuick] = useState<Quick>('all');
  const [filters, setFilters] = useState<Filters>(EMPTY_FILTERS);
  const [showFilters, setShowFilters] = useState(false);
  const [sort, setSort] = useState('sortOrder');

  const [docs, setDocs] = useState<Product[]>([]);
  const [total, setTotal] = useState(0);
  const [grandTotal, setGrandTotal] = useState<number | null>(null);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [status, setStatus] = useState<'loading' | 'ready' | 'error' | 'more'>('loading');
  const [reloadKey, setReloadKey] = useState(0);

  const [selected, setSelected] = useState<Set<string | number>>(new Set());
  const [openId, setOpenId] = useState<string | number | null>(null);
  const [menuFor, setMenuFor] = useState<string | number | null>(null);
  const [busy, setBusy] = useState(false);

  const [categories, setCategories] = useState<Opt[]>([]);
  const [collections, setCollections] = useState<Opt[]>([]);

  // Debounce ô tìm kiếm
  useEffect(() => {
    const t = setTimeout(() => setDebouncedQ(q), 300);
    return () => clearTimeout(t);
  }, [q]);

  // Danh mục & bộ sưu tập cho bộ lọc
  useEffect(() => {
    const load = async (slug: string) => {
      const json = await fetchJSON<{ docs: { id: string | number; title?: string }[] }>(`/api/${slug}?limit=200&depth=0&sort=title&select[title]=true&locale=${localeCode}`);
      return (json.docs ?? []).map((d) => ({ value: String(d.id), label: d.title || String(d.id) }));
    };
    load('categories').then(setCategories).catch(() => setCategories([]));
    load('product-collections').then(setCollections).catch(() => setCollections([]));
    // Chỉ cần con số tổng: limit=1 + select id (limit=0 nghĩa là tải TOÀN BỘ sản phẩm).
    fetchJSON<{ totalDocs: number }>(`/api/products?limit=1&depth=0&draft=true&select[id]=true`)
      .then((j) => setGrandTotal(j.totalDocs))
      .catch(() => setGrandTotal(null));
  }, [localeCode, reloadKey]);

  const filterKey = JSON.stringify({ debouncedQ, quick, filters, sort, localeCode, reloadKey });
  const lastKey = useRef('');

  // Tải trang đầu khi đổi bộ lọc; tải thêm khi page tăng
  useEffect(() => {
    const isNewQuery = lastKey.current !== filterKey;
    const targetPage = isNewQuery ? 1 : page;
    if (isNewQuery) {
      lastKey.current = filterKey;
      if (page !== 1) {
        setPage(1);
        return;
      }
    }
    const ctrl = new AbortController();
    setStatus(targetPage === 1 ? 'loading' : 'more');
    const params = buildParams({ q: debouncedQ, quick, filters, sort, page: targetPage, locale: localeCode });
    fetchJSON<{ docs: Product[]; totalDocs: number; hasNextPage: boolean }>(`/api/products?${params}`, { signal: ctrl.signal })
      .then((json) => {
        setDocs((prev) => (targetPage === 1 ? json.docs : [...prev, ...json.docs]));
        setTotal(json.totalDocs);
        setHasMore(json.hasNextPage);
        setStatus('ready');
        if (targetPage === 1) setSelected(new Set());
      })
      .catch((err) => {
        if ((err as Error).name === 'AbortError') return;
        setStatus('error');
      });
    return () => ctrl.abort();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filterKey, page]);

  // Đóng menu "..." khi bấm ra ngoài
  useEffect(() => {
    if (menuFor === null) return;
    const close = () => setMenuFor(null);
    document.addEventListener('click', close);
    return () => document.removeEventListener('click', close);
  }, [menuFor]);

  const reload = useCallback(() => setReloadKey((k) => k + 1), []);

  const updateLocal = useCallback((updated: Product[]) => {
    const byId = new Map(updated.map((d) => [String(d.id), d]));
    setDocs((prev) => prev.map((d) => (byId.has(String(d.id)) ? { ...d, ...byId.get(String(d.id)) } : d)));
  }, []);

  const toggleSelect = (id: string | number) =>
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  const allOnPageSelected = docs.length > 0 && docs.every((d) => selected.has(d.id));
  const selectAll = () => setSelected(allOnPageSelected ? new Set() : new Set(docs.map((d) => d.id)));

  // Thao tác hàng loạt (cùng cách gọi API với list view gốc của Payload)
  const bulk = async (label: string, run: (ids: (string | number)[]) => Promise<Product[] | void>, opts?: { reload?: boolean }) => {
    const ids = [...selected];
    if (!ids.length) return;
    setBusy(true);
    try {
      const res = await run(ids);
      if (opts?.reload) reload();
      else if (res) updateLocal(res);
      toast.success(`${label}: ${ids.length} sản phẩm`);
      setSelected(new Set());
    } catch (err) {
      toast.error((err as Error).message || 'Không thực hiện được thao tác');
    } finally {
      setBusy(false);
    }
  };

  const quickAction = async (p: Product, data: Partial<Product>, message: string) => {
    setMenuFor(null);
    try {
      const res = await patchProducts([p.id], data, localeCode);
      updateLocal(res);
      toast.success(message);
    } catch (err) {
      toast.error((err as Error).message || 'Không lưu được');
    }
  };

  const trash = async (ids: (string | number)[]) => {
    await patchProducts(ids, { deletedAt: new Date().toISOString() } as Partial<Product>, localeCode);
  };

  const activeFilterCount =
    (filters.category ? 1 : 0) + (filters.collection ? 1 : 0) + (filters.status ? 1 : 0) + (filters.min ? 1 : 0) + (filters.max ? 1 : 0) + (filters.featuredOnly ? 1 : 0);
  const filtered = Boolean(debouncedQ.trim()) || quick !== 'all' || activeFilterCount > 0;
  const resetAll = () => {
    setQ('');
    setQuick('all');
    setFilters(EMPTY_FILTERS);
  };

  const openProduct = useMemo(() => docs.find((d) => String(d.id) === String(openId)) ?? null, [docs, openId]);

  return (
    <div className={`lf-inv${isAdmin ? "" : " lf-inv--readonly"}`}>
      {/* Header */}
      <header className="lf-inv__header">
        <div>
          <h1>Sản phẩm</h1>
          <p>
            {grandTotal === null ? 'Đang tải…' : `${grandTotal} sản phẩm`}
            {filtered && status === 'ready' ? ` · ${total} kết quả phù hợp` : ''}
          </p>
        </div>
        <div className="lf-inv__header-actions">
          {isAdmin ? (
            <>
              <a className="lf-btn lf-btn--light" href="/admin/collections/product-imports/create">
                <Icon name="inbox" size={16} /> Import Excel
              </a>
              <a className="lf-btn lf-btn--light lf-inv__hide-sm" href="/api/product-imports/template">
                File mẫu
              </a>
            </>
          ) : null}
          {canCreate ? (
            <a className="lf-btn lf-btn--primary" href={newDocumentURL}>
              <Icon name="plus" size={16} /> Thêm sản phẩm
            </a>
          ) : null}
        </div>
      </header>

      {/* Toolbar */}
      <div className="lf-inv__toolbar">
        <label className="lf-inv__search">
          <Icon name="search" size={16} />
          <input type="search" value={q} placeholder="Tìm theo tên sản phẩm hoặc mã (SKU)…" onChange={(e) => setQ(e.target.value)} aria-label="Tìm sản phẩm" />
          {q ? (
            <button type="button" className="lf-inv__clear" onClick={() => setQ('')} aria-label="Xoá tìm kiếm">
              ×
            </button>
          ) : null}
        </label>
        <div className="lf-inv__toolbar-right">
          <button type="button" className={`lf-chipbtn${showFilters || activeFilterCount ? ' is-active' : ''}`} onClick={() => setShowFilters((s) => !s)} aria-expanded={showFilters}>
            <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" aria-hidden="true">
              <path d="M4 6h16M7 12h10M10 18h4" />
            </svg>
            Bộ lọc{activeFilterCount ? ` (${activeFilterCount})` : ''}
          </button>
          <label className="lf-select">
            <span className="lf-select__label">Sắp xếp</span>
            <select value={sort} onChange={(e) => setSort(e.target.value)} aria-label="Sắp xếp">
              {SORTS.map((s) => (
                <option key={s.value} value={s.value}>
                  {s.label}
                </option>
              ))}
            </select>
          </label>
          <ViewSwitch mode={mode} onChange={onModeChange} />
        </div>
      </div>

      <div className="lf-inv__quick" role="tablist" aria-label="Lọc nhanh">
        {QUICK.map((it) => (
          <button key={it.value} type="button" role="tab" aria-selected={quick === it.value} className={`lf-pillbtn${quick === it.value ? ' is-active' : ''}`} onClick={() => setQuick(it.value)}>
            {it.label}
          </button>
        ))}
      </div>

      {showFilters ? (
        <div className="lf-inv__filters">
          <label className="lf-field">
            <span>Danh mục</span>
            <select value={filters.category} onChange={(e) => setFilters({ ...filters, category: e.target.value })}>
              <option value="">Tất cả danh mục</option>
              {categories.map((c) => (
                <option key={c.value} value={c.value}>
                  {c.label}
                </option>
              ))}
            </select>
          </label>
          <label className="lf-field">
            <span>Bộ sưu tập</span>
            <select value={filters.collection} onChange={(e) => setFilters({ ...filters, collection: e.target.value })}>
              <option value="">Tất cả bộ sưu tập</option>
              {collections.map((c) => (
                <option key={c.value} value={c.value}>
                  {c.label}
                </option>
              ))}
            </select>
          </label>
          <label className="lf-field">
            <span>Trạng thái</span>
            <select value={filters.status} onChange={(e) => setFilters({ ...filters, status: e.target.value as Filters['status'] })}>
              <option value="">Tất cả</option>
              <option value="published">Đã xuất bản</option>
              <option value="draft">Bản nháp</option>
            </select>
          </label>
          <div className="lf-field lf-field--range">
            <span>Khoảng giá (₫)</span>
            <div>
              <input inputMode="numeric" placeholder="Từ" value={filters.min} onChange={(e) => setFilters({ ...filters, min: e.target.value })} />
              <span>–</span>
              <input inputMode="numeric" placeholder="Đến" value={filters.max} onChange={(e) => setFilters({ ...filters, max: e.target.value })} />
            </div>
          </div>
          <label className="lf-check">
            <input type="checkbox" checked={filters.featuredOnly} onChange={(e) => setFilters({ ...filters, featuredOnly: e.target.checked })} />
            Chỉ sản phẩm nổi bật
          </label>
          <button type="button" className="lf-link lf-inv__reset" onClick={() => setFilters(EMPTY_FILTERS)} disabled={!activeFilterCount}>
            Xoá bộ lọc
          </button>
        </div>
      ) : null}

      {/* Thanh thao tác hàng loạt */}
      {selected.size > 0 ? (
        <div className="lf-inv__bulk" role="region" aria-label="Thao tác hàng loạt">
          <strong>Đã chọn {selected.size}</strong>
          <button type="button" className="lf-link" onClick={selectAll}>
            {allOnPageSelected ? 'Bỏ chọn tất cả' : `Chọn cả ${docs.length} sản phẩm đang hiện`}
          </button>
          <span className="lf-inv__bulk-sep" />
          {isAdmin ? (
            <>
              <button type="button" disabled={busy} onClick={() => bulk('Đã xuất bản', (ids) => patchProducts(ids, { _status: 'published' }, localeCode))}>
                Xuất bản
              </button>
              <button type="button" disabled={busy} onClick={() => bulk('Đã chuyển về bản nháp', (ids) => patchProducts(ids, { _status: 'draft' }, localeCode))}>
                Ẩn (nháp)
              </button>
              <button type="button" disabled={busy} onClick={() => bulk('Đã đánh dấu nổi bật', (ids) => patchProducts(ids, { featured: true }, localeCode), { reload: true })}>
                Nổi bật
              </button>
              <button type="button" disabled={busy} onClick={() => bulk('Đã bỏ nổi bật', (ids) => patchProducts(ids, { featured: false }, localeCode), { reload: true })}>
                Bỏ nổi bật
              </button>
              <label className="lf-select lf-select--compact">
                <select
                  value=""
                  disabled={busy}
                  onChange={(e) => {
                    const v = e.target.value;
                    if (v) void bulk(`Đã đổi tình trạng thành "${AVAILABILITY[v]?.label}"`, (ids) => patchProducts(ids, { availability: v }, localeCode), { reload: true });
                  }}
                  aria-label="Đổi tình trạng"
                >
                  <option value="">Đổi tình trạng…</option>
                  {Object.entries(AVAILABILITY).map(([k, v]) => (
                    <option key={k} value={k}>
                      {v.label}
                    </option>
                  ))}
                </select>
              </label>
              <button
                type="button"
                className="is-danger"
                disabled={busy}
                onClick={() => {
                  if (window.confirm(`Chuyển ${selected.size} sản phẩm vào thùng rác? Có thể khôi phục trong mục Thùng rác.`))
                    void bulk('Đã chuyển vào thùng rác', trash, { reload: true });
                }}
              >
                Thùng rác
              </button>
            </>
          ) : (
            <span className="lf-muted">Chỉ quản trị viên được sửa sản phẩm.</span>
          )}
          <button type="button" className="lf-inv__bulk-close" onClick={() => setSelected(new Set())} aria-label="Bỏ chọn">
            ×
          </button>
        </div>
      ) : null}

      {/* Nội dung */}
      {status === 'error' ? (
        <div className="lf-inv__state">
          <div className="lf-inv__state-icon is-error">!</div>
          <h3>Không tải được danh sách sản phẩm</h3>
          <p>Kiểm tra kết nối mạng rồi thử lại.</p>
          <button type="button" className="lf-btn lf-btn--primary" onClick={reload}>
            Thử lại
          </button>
        </div>
      ) : status === 'loading' ? (
        <div className={mode === 'grid' ? 'lf-inv__grid' : 'lf-inv__list'} aria-busy="true">
          {Array.from({ length: mode === 'grid' ? 8 : 6 }).map((_, i) => (
            <div key={i} className={mode === 'grid' ? 'lf-pcard lf-pcard--skeleton' : 'lf-prow lf-prow--skeleton'}>
              <div className="lf-skel lf-skel--img" />
              <div className="lf-skel-lines">
                <div className="lf-skel lf-skel--line" />
                <div className="lf-skel lf-skel--line short" />
              </div>
            </div>
          ))}
        </div>
      ) : docs.length === 0 ? (
        <div className="lf-inv__state">
          <div className="lf-inv__state-icon">
            <Icon name="sofa" size={28} />
          </div>
          {filtered ? (
            <>
              <h3>Không có sản phẩm phù hợp</h3>
              <p>Thử từ khoá khác hoặc bỏ bớt bộ lọc.</p>
              <button type="button" className="lf-btn lf-btn--light" onClick={resetAll}>
                Xoá tìm kiếm & bộ lọc
              </button>
            </>
          ) : (
            <>
              <h3>Chưa có sản phẩm nào</h3>
              <p>Thêm sản phẩm đầu tiên hoặc import nhiều sản phẩm từ file Excel.</p>
              {canCreate ? (
                <a className="lf-btn lf-btn--primary" href={newDocumentURL}>
                  <Icon name="plus" size={16} /> Thêm sản phẩm
                </a>
              ) : null}
            </>
          )}
        </div>
      ) : mode === 'grid' ? (
        <>
          <div className="lf-inv__selectall">
            <label className="lf-check">
              <input type="checkbox" checked={allOnPageSelected} onChange={selectAll} />
              Chọn tất cả
            </label>
            <span>
              Hiển thị {docs.length}/{total}
            </span>
          </div>
          <div className="lf-inv__grid">
            {docs.map((p) => (
              <ProductCard
                key={p.id}
                p={p}
                selected={selected.has(p.id)}
                onToggle={() => toggleSelect(p.id)}
                onOpen={() => setOpenId(p.id)}
                menuOpen={menuFor === p.id}
                onMenu={() => setMenuFor(menuFor === p.id ? null : p.id)}
                isAdmin={isAdmin}
                onQuick={quickAction}
                onTrash={async () => {
                  setMenuFor(null);
                  if (!window.confirm(`Chuyển "${p.name}" vào thùng rác?`)) return;
                  try {
                    await trash([p.id]);
                    toast.success('Đã chuyển vào thùng rác');
                    reload();
                  } catch (err) {
                    toast.error((err as Error).message);
                  }
                }}
              />
            ))}
          </div>
        </>
      ) : (
        <div className="lf-inv__list" role="table" aria-label="Danh sách sản phẩm">
          <div className="lf-prow lf-prow--head" role="row">
            <label className="lf-check" aria-label="Chọn tất cả">
              <input type="checkbox" checked={allOnPageSelected} onChange={selectAll} />
            </label>
            <span>Sản phẩm</span>
            <span>Danh mục</span>
            <span>Giá</span>
            <span>Tình trạng</span>
            <span>Trạng thái</span>
            <span />
          </div>
          {docs.map((p) => (
            <ProductRow key={p.id} p={p} selected={selected.has(p.id)} onToggle={() => toggleSelect(p.id)} onOpen={() => setOpenId(p.id)} />
          ))}
        </div>
      )}

      {status !== 'loading' && status !== 'error' && hasMore ? (
        <div className="lf-inv__more">
          <button type="button" className="lf-btn lf-btn--light" disabled={status === 'more'} onClick={() => setPage((n) => n + 1)}>
            {status === 'more' ? 'Đang tải…' : `Tải thêm (${total - docs.length} sản phẩm)`}
          </button>
        </div>
      ) : null}

      {openProduct ? (
        <ProductPanel
          product={openProduct}
          isAdmin={isAdmin}
          locale={localeCode}
          onClose={() => setOpenId(null)}
          onSaved={(res) => updateLocal(res)}
          onPrev={(() => {
            const i = docs.findIndex((d) => d.id === openProduct.id);
            return i > 0 ? () => setOpenId(docs[i - 1].id) : undefined;
          })()}
          onNext={(() => {
            const i = docs.findIndex((d) => d.id === openProduct.id);
            return i >= 0 && i < docs.length - 1 ? () => setOpenId(docs[i + 1].id) : undefined;
          })()}
        />
      ) : null}
    </div>
  );
}

function Badges({ p }: { p: Product }) {
  const stock = stockState(p);
  const av = p.availability ? AVAILABILITY[p.availability] : undefined;
  return (
    <>
      {av ? <span className={`lf-badge2 lf-badge2--${av.tone}`}>{av.label}</span> : null}
      {stock === 'out' ? <span className="lf-badge2 lf-badge2--danger">Hết hàng</span> : null}
      {stock === 'partial' ? <span className="lf-badge2 lf-badge2--warning">Có mẫu hết hàng</span> : null}
    </>
  );
}

function Price({ p }: { p: Product }) {
  const hasSale = typeof p.salePrice === 'number' && p.salePrice > 0 && typeof p.price === 'number' && p.salePrice < p.price;
  if (!(typeof p.price === 'number' && p.price > 0)) return <span className="lf-price lf-price--contact">Liên hệ</span>;
  return (
    <span className="lf-price">
      <strong>{money(hasSale ? (p.salePrice as number) : p.price)}</strong>
      {hasSale ? <s>{money(p.price)}</s> : null}
    </span>
  );
}

function ProductCard({
  p,
  selected,
  onToggle,
  onOpen,
  menuOpen,
  onMenu,
  isAdmin,
  onQuick,
  onTrash,
}: {
  p: Product;
  selected: boolean;
  onToggle: () => void;
  onOpen: () => void;
  menuOpen: boolean;
  onMenu: () => void;
  isAdmin: boolean;
  onQuick: (p: Product, data: Partial<Product>, message: string) => void;
  onTrash: () => void;
}) {
  const img = imageOf(p.featuredImage, 'card') || imageOf(p.gallery?.[0], 'card');
  const [broken, setBroken] = useState(false);
  return (
    <article className={`lf-pcard${selected ? ' is-selected' : ''}`}>
      <button type="button" className="lf-pcard__media" onClick={onOpen} aria-label={`Xem nhanh ${p.name ?? ''}`}>
        {img && !broken ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={img} alt={p.name ?? ''} loading="lazy" onError={() => setBroken(true)} />
        ) : (
          <span className="lf-pcard__noimg">
            <Icon name="image" size={28} />
            <small>{img ? 'Không tải được ảnh' : 'Chưa có ảnh'}</small>
          </span>
        )}
      </button>
      <label className="lf-pcard__check" onClick={(e) => e.stopPropagation()}>
        <input type="checkbox" checked={selected} onChange={onToggle} aria-label={`Chọn ${p.name ?? ''}`} />
      </label>
      <div className="lf-pcard__flags">
        {p.featured ? <span className="lf-badge2 lf-badge2--wood">★ Nổi bật</span> : null}
        {p._status === 'draft' ? <span className="lf-badge2 lf-badge2--muted">Bản nháp</span> : null}
      </div>
      <div className="lf-pcard__body">
        <div className="lf-pcard__title">
          <button type="button" onClick={onOpen}>
            {p.name || '(Chưa có tên)'}
          </button>
          <div className="lf-pcard__menu" onClick={(e) => e.stopPropagation()}>
            <button type="button" className="lf-iconbtn" aria-label="Thao tác" aria-expanded={menuOpen} onClick={onMenu}>
              <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden="true">
                <circle cx="5" cy="12" r="1.6" />
                <circle cx="12" cy="12" r="1.6" />
                <circle cx="19" cy="12" r="1.6" />
              </svg>
            </button>
            {menuOpen ? (
              <div className="lf-dropdown lf-pcard__dropdown" role="menu">
                <button type="button" className="lf-dropdown__item" onClick={onOpen}>
                  Xem nhanh
                </button>
                <a className="lf-dropdown__item" href={`/admin/collections/products/${p.id}`}>
                  Chỉnh sửa đầy đủ
                </a>
                {p.slug ? (
                  <a className="lf-dropdown__item" href={`/san-pham/${p.slug}`} target="_blank" rel="noreferrer">
                    Xem trên website
                  </a>
                ) : null}
                {isAdmin ? (
                  <>
                    <div className="lf-dropdown__sep" />
                    <button type="button" className="lf-dropdown__item" onClick={() => onQuick(p, { featured: !p.featured }, p.featured ? 'Đã bỏ nổi bật' : 'Đã đánh dấu nổi bật')}>
                      {p.featured ? 'Bỏ nổi bật' : 'Đánh dấu nổi bật'}
                    </button>
                    <button
                      type="button"
                      className="lf-dropdown__item"
                      onClick={() => onQuick(p, { _status: p._status === 'published' ? 'draft' : 'published' }, p._status === 'published' ? 'Đã chuyển về bản nháp' : 'Đã xuất bản')}
                    >
                      {p._status === 'published' ? 'Ẩn khỏi website (nháp)' : 'Xuất bản'}
                    </button>
                    <button type="button" className="lf-dropdown__item lf-dropdown__item--danger" onClick={onTrash}>
                      Chuyển vào thùng rác
                    </button>
                  </>
                ) : null}
              </div>
            ) : null}
          </div>
        </div>
        <div className="lf-pcard__meta">
          <span className="lf-sku">{p.code}</span>
          <Price p={p} />
        </div>
        <div className="lf-pcard__badges">
          <Badges p={p} />
        </div>
      </div>
    </article>
  );
}

function ProductRow({ p, selected, onToggle, onOpen }: { p: Product; selected: boolean; onToggle: () => void; onOpen: () => void }) {
  const img = imageOf(p.featuredImage, 'thumbnail') || imageOf(p.gallery?.[0], 'thumbnail');
  const [broken, setBroken] = useState(false);
  const cats = (p.categories ?? []).map((c) => (typeof c === 'object' && c ? c.title : '')).filter(Boolean);
  return (
    <div className={`lf-prow${selected ? ' is-selected' : ''}`} role="row">
      <label className="lf-check" onClick={(e) => e.stopPropagation()}>
        <input type="checkbox" checked={selected} onChange={onToggle} aria-label={`Chọn ${p.name ?? ''}`} />
      </label>
      <button type="button" className="lf-prow__main" onClick={onOpen}>
        <span className="lf-prow__img">
          {img && !broken ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={img} alt="" loading="lazy" onError={() => setBroken(true)} />
          ) : (
            <Icon name="image" size={20} />
          )}
        </span>
        <span className="lf-prow__name">
          <strong>{p.name || '(Chưa có tên)'}</strong>
          <small>
            {p.code}
            {p.featured ? ' · ★ Nổi bật' : ''}
          </small>
        </span>
      </button>
      <span className="lf-prow__cats">{cats.length ? cats.join(', ') : '—'}</span>
      <Price p={p} />
      <span className="lf-prow__badges">
        <Badges p={p} />
      </span>
      <span>
        <span className={`lf-badge2 ${p._status === 'published' ? 'lf-badge2--success' : 'lf-badge2--muted'}`}>{p._status === 'published' ? 'Đã xuất bản' : 'Bản nháp'}</span>
      </span>
      <a className="lf-iconbtn" href={`/admin/collections/products/${p.id}`} aria-label="Chỉnh sửa" title="Chỉnh sửa đầy đủ">
        <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M12 20h9" />
          <path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z" />
        </svg>
      </a>
    </div>
  );
}

export default ProductInventory;
