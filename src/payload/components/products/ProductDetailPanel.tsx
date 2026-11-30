'use client';
import React, { useEffect, useState } from 'react';
import { toast } from '@payloadcms/ui';
import { Icon } from '../admin/icons';
import { ProductImage } from './ProductImage';
import {
  AVAILABILITY_LABEL,
  STOCK_LABEL,
  asMedia,
  asRel,
  hasPrice,
  lexicalToParagraphs,
  loadProduct,
  patchProduct,
  productImages,
  stockOf,
  stockText,
  vnd,
  type Product,
} from './data';
import { StatusBadges } from './StatusBadges';

type Props = {
  product: Product;
  locale: string;
  canEdit: boolean;
  onClose: () => void;
  onSaved: (p: Partial<Product> & { id: Product['id'] }) => void;
  onTrash: (p: Product) => void;
};

const toNumberOrNull = (v: string): number | null | 'invalid' => {
  const t = v.replace(/[.\s₫,]/g, '');
  if (!t) return null;
  const n = Number(t);
  return Number.isFinite(n) && n >= 0 ? Math.round(n) : 'invalid';
};
const fmtInput = (n: number | null | undefined) => (typeof n === 'number' ? new Intl.NumberFormat('vi-VN').format(n) : '');

export function ProductDetailPanel({ product, locale, canEdit, onClose, onSaved, onTrash }: Props) {
  const [full, setFull] = useState<Product | null>(null);
  const [error, setError] = useState(false);
  const [active, setActive] = useState(0);
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({ price: '', salePrice: '', availability: 'in-stock', featured: false, sortOrder: '0' });

  const p: Product = { ...product, ...(full ?? {}) };

  useEffect(() => {
    let alive = true;
    setFull(null);
    setError(false);
    setActive(0);
    setEditing(false);
    loadProduct(product.id, locale)
      .then((d) => alive && setFull(d))
      .catch(() => alive && setError(true));
    return () => {
      alive = false;
    };
  }, [product.id, locale]);

  useEffect(() => {
    setForm({
      price: fmtInput(p.price),
      salePrice: fmtInput(p.salePrice),
      availability: p.availability ?? 'in-stock',
      featured: Boolean(p.featured),
      sortOrder: String(p.sortOrder ?? 0),
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [editing, product.id]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onClose]);

  const images = productImages(p);
  const current = images[Math.min(active, Math.max(images.length - 1, 0))] ?? null;
  const stock = stockOf(p);
  const editUrl = `/admin/collections/products/${p.id}`;
  const siteUrl = p._status === 'published' && p.slug ? `/san-pham/${p.slug}` : null;
  const cats = (p.categories ?? []).map(asRel).filter(Boolean);
  const cols = (p.collections ?? []).map(asRel).filter(Boolean);
  const paragraphs = full ? lexicalToParagraphs(full.description) : [];

  async function save(e: React.FormEvent) {
    e.preventDefault();
    const price = toNumberOrNull(form.price);
    const salePrice = toNumberOrNull(form.salePrice);
    const sortOrder = Number(form.sortOrder);
    if (price === 'invalid' || salePrice === 'invalid' || !Number.isFinite(sortOrder)) {
      toast.error('Giá và thứ tự phải là số không âm.');
      return;
    }
    if (typeof price === 'number' && typeof salePrice === 'number' && salePrice >= price) {
      toast.error('Giá khuyến mãi phải nhỏ hơn giá bán.');
      return;
    }
    const data = { price, salePrice, availability: form.availability, featured: form.featured, sortOrder };
    setSaving(true);
    try {
      await patchProduct(p, data, locale);
      const patch = { id: p.id, ...data } as Partial<Product> & { id: Product['id'] };
      setFull((f) => (f ? { ...f, ...patch } : f));
      onSaved(patch);
      setEditing(false);
      toast.success(p._status === 'draft' ? 'Đã lưu vào bản nháp (chưa xuất bản).' : 'Đã cập nhật sản phẩm.');
    } catch (err) {
      toast.error(`Không lưu được: ${(err as Error).message}`);
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      <div className="lf-pm-panel__backdrop" onClick={onClose} aria-hidden="true" />
      <aside className="lf-pm-panel" role="dialog" aria-modal="true" aria-label={`Chi tiết ${p.name ?? 'sản phẩm'}`}>
        <header className="lf-pm-panel__head">
          <div>
            <span className="lf-eyebrow">Chi tiết sản phẩm</span>
            <code className="lf-pm-sku">{p.code}</code>
          </div>
          <button type="button" className="lf-pm-iconbtn" onClick={onClose} aria-label="Đóng">
            <Icon name="x" size={18} />
          </button>
        </header>

        <div className="lf-pm-panel__body">
          <div className="lf-pm-panel__hero">
            <ProductImage media={current} variant="large" loading="eager" alt={p.name ?? ''} />
            <div className="lf-pm-panel__hero-badges">
              <StatusBadges product={p} />
            </div>
          </div>
          {images.length > 1 ? (
            <div className="lf-pm-thumbs" role="list">
              {images.map((m, i) => (
                <button
                  key={m.id}
                  type="button"
                  role="listitem"
                  className={i === active ? 'is-active' : ''}
                  onClick={() => setActive(i)}
                  aria-label={`Ảnh ${i + 1}`}
                >
                  <ProductImage media={m} variant="thumb" />
                </button>
              ))}
            </div>
          ) : null}

          <h2 className="lf-pm-panel__title">{p.name || '(Chưa đặt tên)'}</h2>

          <div className="lf-pm-panel__price">
            {hasPrice(p.salePrice) ? (
              <>
                <strong>{vnd(p.salePrice)}</strong>
                {hasPrice(p.price) ? <s>{vnd(p.price)}</s> : null}
                {hasPrice(p.price) && p.salePrice < p.price ? (
                  <span className="lf-pm-off">−{Math.round((1 - p.salePrice / p.price) * 100)}%</span>
                ) : null}
              </>
            ) : hasPrice(p.price) ? (
              <strong>{vnd(p.price)}</strong>
            ) : (
              <strong className="is-muted">Liên hệ</strong>
            )}
          </div>

          <div className="lf-pm-panel__actions">
            <a className="lf-btn lf-btn--primary" href={editUrl}>
              <Icon name="edit" size={16} /> Chỉnh sửa
            </a>
            {canEdit ? (
              <button type="button" className="lf-btn lf-btn--ghost" onClick={() => setEditing((v) => !v)} aria-expanded={editing}>
                <Icon name="sliders" size={16} /> Sửa nhanh
              </button>
            ) : null}
            {siteUrl ? (
              <a className="lf-btn lf-btn--ghost" href={siteUrl} target="_blank" rel="noreferrer">
                <Icon name="external" size={16} /> Xem trên web
              </a>
            ) : null}
          </div>

          {editing && canEdit ? (
            <form className="lf-pm-quick" onSubmit={save}>
              <div className="lf-pm-quick__grid">
                <label>
                  <span>Giá bán (₫)</span>
                  <input inputMode="numeric" value={form.price} placeholder="Để trống = Liên hệ" onChange={(e) => setForm({ ...form, price: e.target.value })} />
                </label>
                <label>
                  <span>Giá khuyến mãi (₫)</span>
                  <input inputMode="numeric" value={form.salePrice} placeholder="Không có" onChange={(e) => setForm({ ...form, salePrice: e.target.value })} />
                </label>
                <label>
                  <span>Tình trạng</span>
                  <select value={form.availability} onChange={(e) => setForm({ ...form, availability: e.target.value })}>
                    {Object.entries(AVAILABILITY_LABEL).map(([v, l]) => (
                      <option key={v} value={v}>
                        {l}
                      </option>
                    ))}
                  </select>
                </label>
                <label>
                  <span>Thứ tự hiển thị</span>
                  <input inputMode="numeric" value={form.sortOrder} onChange={(e) => setForm({ ...form, sortOrder: e.target.value })} />
                </label>
              </div>
              <label className="lf-pm-check">
                <input type="checkbox" checked={form.featured} onChange={(e) => setForm({ ...form, featured: e.target.checked })} />
                <span>Sản phẩm nổi bật (hiện ở trang chủ)</span>
              </label>
              {p._status === 'draft' ? <p className="lf-pm-note">Sản phẩm đang có bản nháp: thay đổi được lưu vào bản nháp, chưa xuất bản.</p> : null}
              <div className="lf-pm-quick__foot">
                <button type="button" className="lf-btn lf-btn--ghost" onClick={() => setEditing(false)} disabled={saving}>
                  Huỷ
                </button>
                <button type="submit" className="lf-btn lf-btn--primary" disabled={saving}>
                  {saving ? 'Đang lưu…' : 'Lưu thay đổi'}
                </button>
              </div>
            </form>
          ) : null}

          <dl className="lf-pm-facts">
            <div>
              <dt>Tồn kho</dt>
              <dd>
                <span className={`lf-pm-dot lf-pm-dot--${stock}`} /> {STOCK_LABEL[stock]} · {stockText(p)}
              </dd>
            </div>
            <div>
              <dt>Trạng thái</dt>
              <dd>{p._status === 'draft' ? 'Bản nháp' : 'Đã xuất bản'}</dd>
            </div>
            <div>
              <dt>Danh mục</dt>
              <dd>{cats.length ? cats.map((c) => c!.title).join(', ') : '—'}</dd>
            </div>
            <div>
              <dt>Bộ sưu tập</dt>
              <dd>{cols.length ? cols.map((c) => c!.title).join(', ') : '—'}</dd>
            </div>
            <div>
              <dt>Chất liệu</dt>
              <dd>{full?.material || '—'}</dd>
            </div>
            <div>
              <dt>Thứ tự hiển thị</dt>
              <dd>{p.sortOrder ?? 0}</dd>
            </div>
          </dl>

          {error ? (
            <p className="lf-pm-note lf-pm-note--error">
              <Icon name="alert" size={16} /> Không tải được thông tin chi tiết. Bạn vẫn có thể mở trang chỉnh sửa.
            </p>
          ) : null}
          {!full && !error ? (
            <div className="lf-pm-panel__loading" aria-hidden="true">
              <span className="lf-skel" />
              <span className="lf-skel" />
              <span className="lf-skel lf-skel--short" />
            </div>
          ) : null}

          {full?.shortDescription ? (
            <section className="lf-pm-sec">
              <h3>Mô tả ngắn</h3>
              <p>{full.shortDescription}</p>
            </section>
          ) : null}

          {paragraphs.length ? (
            <section className="lf-pm-sec">
              <h3>Mô tả chi tiết</h3>
              {paragraphs.slice(0, 12).map((t, i) => (
                <p key={i}>{t}</p>
              ))}
            </section>
          ) : null}

          {full?.specs?.length ? (
            <section className="lf-pm-sec">
              <h3>Thông số</h3>
              <dl className="lf-pm-specs">
                {full.specs.map((s, i) => (
                  <div key={s.id ?? i}>
                    <dt>{s.label}</dt>
                    <dd>{s.value}</dd>
                  </div>
                ))}
              </dl>
            </section>
          ) : null}

          {p.variants?.length ? (
            <section className="lf-pm-sec">
              <h3>Biến thể ({p.variants.length})</h3>
              <ul className="lf-pm-variants">
                {p.variants.map((v, i) => (
                  <li key={v.id ?? i}>
                    <ProductImage media={asMedia(v.image)} variant="thumb" />
                    <span>
                      <strong>{v.code}</strong>
                      <small>{[v.size, v.color, v.material].filter(Boolean).join(' · ') || '—'}</small>
                    </span>
                    <span className="lf-pm-variants__end">
                      {hasPrice(v.salePrice) ? vnd(v.salePrice) : hasPrice(v.price) ? vnd(v.price) : ''}
                      <span className={`lf-pm-tag lf-pm-tag--${v.inStock === false ? 'out' : 'in'}`}>{v.inStock === false ? 'Hết hàng' : 'Còn hàng'}</span>
                    </span>
                  </li>
                ))}
              </ul>
            </section>
          ) : null}
        </div>

        {canEdit ? (
          <footer className="lf-pm-panel__foot">
            <button type="button" className="lf-btn lf-btn--danger-ghost" onClick={() => onTrash(p)}>
              <Icon name="trash" size={16} /> Chuyển vào thùng rác
            </button>
            <a className="lf-link" href={editUrl}>
              Mở trang chỉnh sửa đầy đủ <Icon name="arrowRight" size={14} />
            </a>
          </footer>
        ) : null}
      </aside>
    </>
  );
}
