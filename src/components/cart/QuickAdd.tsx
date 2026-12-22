'use client';
import { useEffect, useRef, useState } from 'react';
import { canBuyDirect } from '@/lib/priceMode';
import { formatVnd } from '@/lib/cart/i18n';
import { lineKey, maxOrderable, unitPriceOf, variantLabel, type PricingProduct, type PricingVariant } from '@/lib/cart/pricing';
import CmsImage, { CameraGlyph } from '../CmsImage';
import Icon from '../Icon';
import { useCart } from './CartProvider';
import QtyStepper from './QtyStepper';

type Dim = 'color' | 'size' | 'material';
const DIMS: Dim[] = ['color', 'size', 'material'];
const DIM_LABEL: Record<'vi' | 'en', Record<Dim, string>> = {
  vi: { color: 'Màu sắc', size: 'Kích thước', material: 'Chất liệu' },
  en: { color: 'Colour', size: 'Size', material: 'Material' },
};

/** Chọn biến thể khớp nhất khi khách bấm một giá trị (ưu tiên giữ các lựa chọn khác + còn hàng). */
function pick(variants: PricingVariant[], cur: PricingVariant | undefined, dim: Dim, value: string) {
  let best: PricingVariant | undefined;
  let bestScore = -1;
  for (const v of variants) {
    if (v[dim] !== value) continue;
    const score = DIMS.filter((d) => d !== dim && cur && v[d] === cur[d]).length * 2 + (maxOrderable({}, v) > 0 ? 1 : 0);
    if (score > bestScore) { best = v; bestScore = score; }
  }
  return best;
}

/** Nút "Thêm vào giỏ" trên thẻ sản phẩm (trang danh sách). Sản phẩm có biến thể → mở hộp chọn nhanh. */
export default function QuickAdd({ productId, name }: { productId: string; name: string }) {
  const { add, cart, t, locale } = useCart();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [product, setProduct] = useState<PricingProduct | null>(null);

  const addSimple = (p: PricingProduct) => {
    const { now, was } = unitPriceOf(p, null);
    const max = maxOrderable(p, null);
    if (now === undefined) return setError(t.contactPrice);
    if (max <= 0) return setError(t.outOfStock);
    const res = add({ productId: p.id, variantCode: null, name: p.name, slug: p.slug, code: p.code, image: p.image || '', variantLabel: '', unitPrice: now, ...(was !== undefined ? { wasPrice: was } : {}), maxQty: max }, 1);
    if (res.rejected === 'cart-full') setError(t.cartFull);
    else if (res.added === 0) setError(t.maxReached(max));
  };

  const onClick = async () => {
    setError('');
    if (product) return product.variants.length ? undefined : addSimple(product);
    setLoading(true);
    try {
      const res = await fetch(`/api/cart/product?id=${encodeURIComponent(productId)}&locale=${locale}`);
      const data = (await res.json()) as { ok: boolean; product?: PricingProduct };
      if (!res.ok || !data.product) throw new Error();
      if (!canBuyDirect(data.product)) return setError(t.contactPrice);
      if (data.product.variants.length) setProduct(data.product);
      else addSimple(data.product);
    } catch {
      setError(t.loadError);
    } finally {
      setLoading(false);
    }
  };

  const inCartQty = cart.lines.filter((l) => l.productId === productId).reduce((n, l) => n + l.qty, 0);

  return (
    <>
      <button type="button" className="pcell-cart" onClick={onClick} disabled={loading} aria-label={`${t.addToCart}: ${name}`} aria-busy={loading}>
        {loading ? <span className="spinner" aria-hidden="true" /> : <Icon name="bag" size={16} />}
        <span className="pcell-cart-label">{loading ? t.adding : t.addToCart}</span>
        {inCartQty > 0 && <span className="pcell-cart-n" aria-hidden="true">{inCartQty}</span>}
      </button>
      {error && <p className="pcell-cart-err xsmall" role="alert">{error}</p>}
      {product && product.variants.length > 0 && <QuickAddModal product={product} onClose={() => setProduct(null)} />}
    </>
  );
}

function QuickAddModal({ product, onClose }: { product: PricingProduct; onClose: () => void }) {
  const { add, cart, t, locale } = useCart();
  const first = product.variants.find((v) => maxOrderable(product, v) > 0) ?? product.variants[0];
  const [variant, setVariant] = useState<PricingVariant | undefined>(first);
  const [qty, setQty] = useState(1);
  const [notice, setNotice] = useState('');
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => { document.removeEventListener('keydown', onKey); document.body.style.overflow = ''; };
  }, [onClose]);

  const dims = DIMS.map((d) => ({ key: d, values: [...new Set(product.variants.map((v) => v[d]).filter((x): x is string => !!x))] })).filter((d) => d.values.length);
  const { now, was } = unitPriceOf(product, variant);
  const max = variant ? maxOrderable(product, variant) : 0;
  const inCart = cart.lines.find((l) => l.key === lineKey(product.id, variant?.code))?.qty ?? 0;
  const available = Math.max(0, max - inCart);
  const value = Math.min(qty, Math.max(1, available));
  const image = variant?.image || product.image;

  const submit = () => {
    if (!variant || now === undefined) return;
    const res = add({ productId: product.id, variantCode: variant.code, name: product.name, slug: product.slug, code: variant.code, image: image || '', variantLabel: variantLabel(variant), unitPrice: now, ...(was !== undefined ? { wasPrice: was } : {}), maxQty: max }, value);
    if (res.rejected === 'cart-full') return setNotice(t.cartFull);
    if (res.added > 0) onClose();
    else setNotice(t.maxReached(max));
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal qa" role="dialog" aria-modal="true" aria-labelledby="qa-title" onClick={(e) => e.stopPropagation()}>
        <div className="modal-head">
          <h2 id="qa-title" className="modal-title">{t.chooseOptions}</h2>
          <button ref={closeRef} type="button" className="icon-btn" aria-label={t.close} onClick={onClose}><Icon name="close" size={22} /></button>
        </div>
        <div className="modal-body">
          <div className="qa-product">
            <span className="qa-img">{image ? <CmsImage src={image} alt="" sizes="88px" /> : <CameraGlyph size={22} />}</span>
            <div>
              <p className="qa-name">{product.name}</p>
              <p className="muted xsmall">{variant?.code || product.code}</p>
              <p className="qa-price">
                {now !== undefined ? <b>{formatVnd(now, locale)}</b> : <b>—</b>}
                {was !== undefined && <s className="price-old muted xsmall">{formatVnd(was, locale)}</s>}
              </p>
            </div>
          </div>
          {dims.map((d) => (
            <div key={d.key} className="pd-opt">
              <p className="pd-opt-label small">{DIM_LABEL[locale][d.key]}{variant?.[d.key] ? <>: <b>{variant[d.key]}</b></> : null}</p>
              <div className="chips" role="group" aria-label={DIM_LABEL[locale][d.key]}>
                {d.values.map((val) => {
                  const target = pick(product.variants, variant, d.key, val);
                  const soldOut = !target || maxOrderable(product, target) <= 0;
                  return (
                    <button key={val} type="button" className={`chip chip-sm${soldOut ? ' chip-out' : ''}`} aria-pressed={variant?.[d.key] === val} onClick={() => { setVariant(target); setQty(1); setNotice(''); }}>
                      {val}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
          {max <= 0 ? (
            <p className="small pd-note">{t.outOfStockNote}</p>
          ) : (
            <div className="atc-row qa-actions">
              <QtyStepper value={value} max={Math.max(1, available)} onChange={setQty} disabled={available <= 0} />
              <button type="button" className="btn btn-wood btn-square atc-add" onClick={submit} disabled={available <= 0 || now === undefined}>
                <Icon name="bag" size={18} /> {t.addToCart}
              </button>
            </div>
          )}
          {(notice || (max > 0 && available <= 0)) && <p className="small pd-note" role="status">{notice || t.maxReached(max)}</p>}
        </div>
      </div>
    </div>
  );
}
