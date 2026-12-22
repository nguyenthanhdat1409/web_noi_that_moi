'use client';
import { toast } from '@payloadcms/ui';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Icon } from '../admin/icons';
import { AVAILABILITY, type Media, type Product, imageOf, money, patchProducts, stockState } from './shared';

// Panel chi tiết bên phải: xem nhanh sản phẩm + sửa nhanh giá / tình trạng / nổi bật / xuất bản.
// Sửa đầy đủ (mô tả, ảnh, biến thể, SEO...) vẫn ở trang chỉnh sửa gốc của Payload.

const digits = (s: string) => s.replace(/\D/g, '');
const fmt = (n?: number | null) => (typeof n === 'number' && n > 0 ? new Intl.NumberFormat('vi-VN').format(n) : '');

export function ProductPanel({
  product: p,
  isAdmin,
  locale,
  onClose,
  onSaved,
  onPrev,
  onNext,
}: {
  product: Product;
  isAdmin: boolean;
  locale: string;
  onClose: () => void;
  onSaved: (docs: Product[]) => void;
  onPrev?: () => void;
  onNext?: () => void;
}) {
  const images = useMemo(() => {
    const list = [p.featuredImage, ...(p.gallery ?? [])].filter((m): m is Media => Boolean(m) && typeof m === 'object');
    const seen = new Set<string>();
    return list.filter((m) => {
      const k = String(m.id ?? m.url);
      if (seen.has(k)) return false;
      seen.add(k);
      return (m.mimeType ?? 'image/').startsWith('image/');
    });
  }, [p]);
  const [active, setActive] = useState(0);
  const [broken, setBroken] = useState<Record<number, boolean>>({});

  const [price, setPrice] = useState(fmt(p.price));
  const [salePrice, setSalePrice] = useState(fmt(p.salePrice));
  const [availability, setAvailability] = useState(p.availability ?? 'in-stock');
  const [featured, setFeatured] = useState(Boolean(p.featured));
  const [published, setPublished] = useState(p._status === 'published');
  const [saving, setSaving] = useState(false);

  // Đổi sản phẩm → nạp lại form
  useEffect(() => {
    setActive(0);
    setBroken({});
    setPrice(fmt(p.price));
    setSalePrice(fmt(p.salePrice));
    setAvailability(p.availability ?? 'in-stock');
    setFeatured(Boolean(p.featured));
    setPublished(p._status === 'published');
  }, [p]);

  const sheetRef = useRef<HTMLElement>(null);
  useEffect(() => {
    sheetRef.current?.focus({ preventScroll: true });
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        onClose();
      }
      if (e.key === 'ArrowRight' && e.altKey && onNext) onNext();
      if (e.key === 'ArrowLeft' && e.altKey && onPrev) onPrev();
    };
    window.addEventListener('keydown', onKey, true);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey, true);
      document.body.style.overflow = prevOverflow;
    };
  }, [onClose, onNext, onPrev]);

  const toNum = (s: string) => (digits(s) ? Number(digits(s)) : null);
  const priceN = toNum(price);
  const saleN = toNum(salePrice);
  const saleError = saleN !== null && priceN !== null && saleN >= priceN ? 'Giá khuyến mãi phải nhỏ hơn giá gốc' : '';

  const changes: Record<string, unknown> = {};
  if (priceN !== (p.price ?? null)) changes.price = priceN;
  if (saleN !== (p.salePrice ?? null) && !(saleN === null && !p.salePrice)) changes.salePrice = saleN;
  if (availability !== (p.availability ?? 'in-stock')) changes.availability = availability;
  if (featured !== Boolean(p.featured)) changes.featured = featured;
  const statusChanged = published !== (p._status === 'published');
  if (statusChanged) changes._status = published ? 'published' : 'draft';
  const dirty = Object.keys(changes).length > 0;

  const save = async () => {
    if (!dirty || saleError) return;
    setSaving(true);
    try {
      // Đổi trạng thái xuất bản tách riêng để giữ đúng cách Payload xử lý bản nháp.
      const { _status, ...fields } = changes;
      let docs: Product[] = [];
      if (Object.keys(fields).length) docs = await patchProducts([p.id], fields, locale);
      if (_status) docs = await patchProducts([p.id], { _status }, locale);
      onSaved(docs);
      toast.success('Đã lưu thay đổi');
    } catch (err) {
      toast.error((err as Error).message || 'Không lưu được');
    } finally {
      setSaving(false);
    }
  };

  const current = images[active];
  const big = current ? imageOf(current, 'large') || imageOf(current, 'card') : null;
  const stock = stockState(p);
  const titles = (list?: Product['categories']) => (list ?? []).map((c) => (c && typeof c === 'object' ? c.title : null)).filter(Boolean) as string[];
  const cats = titles(p.categories);
  const cols = titles(p.collections);
  const hasSale = typeof p.salePrice === 'number' && p.salePrice > 0 && typeof p.price === 'number' && p.salePrice < p.price;

  return (
    <div className="lf-panel" role="dialog" aria-modal="true" aria-label={`Chi tiết ${p.name ?? 'sản phẩm'}`}>
      <button type="button" className="lf-panel__overlay" aria-label="Đóng" onClick={onClose} />
      <aside className="lf-panel__sheet" ref={sheetRef} tabIndex={-1}>
        <header className="lf-panel__head">
          <div className="lf-panel__nav">
            <button type="button" className="lf-iconbtn" onClick={onPrev} disabled={!onPrev} aria-label="Sản phẩm trước">
              ‹
            </button>
            <button type="button" className="lf-iconbtn" onClick={onNext} disabled={!onNext} aria-label="Sản phẩm sau">
              ›
            </button>
          </div>
          <span className="lf-panel__crumb">Chi tiết sản phẩm</span>
          <button type="button" className="lf-iconbtn" onClick={onClose} aria-label="Đóng (Esc)">
            ×
          </button>
        </header>

        <div className="lf-panel__body">
          <div className="lf-panel__gallery">
            <div className="lf-panel__hero">
              {big && !broken[active] ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={big} alt={current?.alt ?? p.name ?? ''} onError={() => setBroken((b) => ({ ...b, [active]: true }))} />
              ) : (
                <span className="lf-pcard__noimg">
                  <Icon name="image" size={32} />
                  <small>{big ? 'Không tải được ảnh' : 'Chưa có ảnh'}</small>
                </span>
              )}
              {big && !broken[active] ? (
                <a className="lf-panel__zoom" href={current?.url ?? big} target="_blank" rel="noreferrer" title="Mở ảnh gốc">
                  <Icon name="external" size={14} />
                </a>
              ) : null}
            </div>
            {images.length > 1 ? (
              <div className="lf-panel__thumbs">
                {images.map((m, i) => {
                  const t = imageOf(m, 'thumbnail');
                  return (
                    <button key={String(m.id ?? i)} type="button" className={i === active ? 'is-active' : ''} onClick={() => setActive(i)} aria-label={`Ảnh ${i + 1}`}>
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      {t ? <img src={t} alt="" loading="lazy" /> : <Icon name="image" size={16} />}
                    </button>
                  );
                })}
              </div>
            ) : null}
          </div>

          <div className="lf-panel__title">
            <div className="lf-panel__flags">
              <span className={`lf-badge2 ${p._status === 'published' ? 'lf-badge2--success' : 'lf-badge2--muted'}`}>{p._status === 'published' ? 'Đã xuất bản' : 'Bản nháp'}</span>
              {p.featured ? <span className="lf-badge2 lf-badge2--wood">★ Nổi bật</span> : null}
            </div>
            <h2>{p.name || '(Chưa có tên)'}</h2>
            <div className="lf-panel__sub">
              <span className="lf-sku">SKU {p.code}</span>
              {p.slug ? (
                <a href={`/san-pham/${p.slug}`} target="_blank" rel="noreferrer" className="lf-link">
                  Xem trên web <Icon name="external" size={12} />
                </a>
              ) : null}
            </div>
            <div className="lf-panel__price">
              {typeof p.price === 'number' && p.price > 0 ? (
                <>
                  <strong>{money(hasSale ? p.salePrice : p.price)}</strong>
                  {hasSale ? <s>{money(p.price)}</s> : null}
                  {hasSale ? <span className="lf-badge2 lf-badge2--danger">-{Math.round((1 - (p.salePrice as number) / (p.price as number)) * 100)}%</span> : null}
                </>
              ) : (
                <strong>Liên hệ</strong>
              )}
            </div>
          </div>

          <dl className="lf-panel__facts">
            <div>
              <dt>Tình trạng</dt>
              <dd>{p.availability ? AVAILABILITY[p.availability]?.label ?? p.availability : '—'}</dd>
            </div>
            <div>
              <dt>Kho (theo biến thể)</dt>
              <dd>
                {stock === 'none'
                  ? 'Không có biến thể'
                  : stock === 'ok'
                    ? `Còn hàng tất cả ${p.variants?.length} mẫu`
                    : stock === 'out'
                      ? 'Hết hàng tất cả mẫu'
                      : `${(p.variants ?? []).filter((v) => v.inStock !== false && v.stock !== 0).length}/${p.variants?.length} mẫu còn hàng`}
              </dd>
            </div>
            <div>
              <dt>Danh mục</dt>
              <dd>{cats.length ? cats.join(', ') : '—'}</dd>
            </div>
            <div>
              <dt>Bộ sưu tập</dt>
              <dd>{cols.length ? cols.join(', ') : '—'}</dd>
            </div>
            <div>
              <dt>Chất liệu</dt>
              <dd>{p.material || '—'}</dd>
            </div>
            <div>
              <dt>Cập nhật</dt>
              <dd>{p.updatedAt ? new Date(p.updatedAt).toLocaleString('vi-VN', { dateStyle: 'short', timeStyle: 'short' }) : '—'}</dd>
            </div>
          </dl>

          {p.shortDescription ? (
            <section className="lf-panel__section">
              <h3>Mô tả</h3>
              <p>{p.shortDescription}</p>
            </section>
          ) : null}

          {p.specs?.length ? (
            <section className="lf-panel__section">
              <h3>Thông số</h3>
              <dl className="lf-panel__specs">
                {p.specs.map((s, i) => (
                  <div key={s.id ?? i}>
                    <dt>{s.label}</dt>
                    <dd>{s.value}</dd>
                  </div>
                ))}
              </dl>
            </section>
          ) : null}

          {p.variants?.length ? (
            <section className="lf-panel__section">
              <h3>Kích cỡ / màu ({p.variants.length})</h3>
              <ul className="lf-panel__variants">
                {p.variants.map((v, i) => (
                  <li key={v.id ?? i}>
                    <span>
                      <strong>{v.code || `Mẫu ${i + 1}`}</strong>
                      <small>{[v.size, v.color, v.material].filter(Boolean).join(' · ') || '—'}</small>
                    </span>
                    {typeof v.price === 'number' && v.price > 0 ? <span className="lf-price">{money(v.price)}</span> : null}
                    {(() => {
                      const out = v.inStock === false || v.stock === 0;
                      const label = out ? 'Hết hàng' : typeof v.stock === 'number' ? `Còn ${v.stock}` : 'Còn hàng';
                      return <span className={`lf-badge2 ${out ? 'lf-badge2--danger' : 'lf-badge2--success'}`}>{label}</span>;
                    })()}
                  </li>
                ))}
              </ul>
            </section>
          ) : null}

          {isAdmin ? (
            <section className="lf-panel__section lf-panel__quick">
              <h3>Sửa nhanh</h3>
              <div className="lf-panel__grid2">
                <label className="lf-field">
                  <span>Giá (₫)</span>
                  <input inputMode="numeric" value={price} placeholder="Để trống = Liên hệ" onChange={(e) => setPrice(fmt(toNum(e.target.value)))} />
                </label>
                <label className={`lf-field${saleError ? ' has-error' : ''}`}>
                  <span>Giá khuyến mãi (₫)</span>
                  <input inputMode="numeric" value={salePrice} placeholder="Không giảm giá" onChange={(e) => setSalePrice(fmt(toNum(e.target.value)))} />
                  {saleError ? <small>{saleError}</small> : null}
                </label>
              </div>
              <label className="lf-field">
                <span>Tình trạng</span>
                <select value={availability} onChange={(e) => setAvailability(e.target.value)}>
                  {Object.entries(AVAILABILITY).map(([k, v]) => (
                    <option key={k} value={k}>
                      {v.label}
                    </option>
                  ))}
                </select>
              </label>
              <div className="lf-panel__toggles">
                <label className="lf-switch">
                  <input type="checkbox" checked={featured} onChange={(e) => setFeatured(e.target.checked)} />
                  <span aria-hidden="true" />
                  Nổi bật trên trang chủ
                </label>
                <label className="lf-switch">
                  <input type="checkbox" checked={published} onChange={(e) => setPublished(e.target.checked)} />
                  <span aria-hidden="true" />
                  Hiển thị trên website (xuất bản)
                </label>
              </div>
            </section>
          ) : (
            <p className="lf-muted lf-panel__note">Chọn Chỉnh sửa đầy đủ để sửa nội dung. Chỉ quản trị viên được sửa giá và tồn kho.</p>
          )}
        </div>

        <footer className="lf-panel__foot">
          <a className="lf-btn lf-btn--light" href={`/admin/collections/products/${p.id}`}>
            Chỉnh sửa đầy đủ
          </a>
          {isAdmin ? (
            <button type="button" className="lf-btn lf-btn--primary" disabled={!dirty || saving || Boolean(saleError)} onClick={save}>
              {saving ? 'Đang lưu…' : dirty ? 'Lưu thay đổi' : 'Chưa có thay đổi'}
            </button>
          ) : null}
        </footer>
      </aside>
    </div>
  );
}

export default ProductPanel;
