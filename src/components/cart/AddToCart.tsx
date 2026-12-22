'use client';
import { useRouter } from 'next/navigation';
import { useLocalizedHref } from '@/components/i18n/LocaleProvider';
import { useState } from 'react';
import { lineKey, maxOrderable, variantLabel } from '@/lib/cart/pricing';
import { canBuyDirect } from '@/lib/priceMode';
import { displayPrice, type ProductDetailView, type ProductVariantView } from '@/lib/product';
import Icon from '../Icon';
import { useCart } from './CartProvider';
import QtyStepper from './QtyStepper';

/**
 * Chọn số lượng + "Thêm vào giỏ" / "Mua ngay" ở trang chi tiết (biến thể chọn ở ProductDetail).
 * compact = chỉ nút "Thêm vào giỏ" (số lượng 1) cho thanh cố định ở đáy màn hình điện thoại;
 * trả null khi không mua được ngay (liên hệ giá / chưa chọn biến thể / hết hàng) để thanh dùng nút khác.
 */
export default function AddToCart({ p, variant, image, compact = false }: { p: ProductDetailView; variant?: ProductVariantView; image?: string; compact?: boolean }) {
  const { add, cart, t, hydrated } = useCart();
  const router = useRouter();
  const href = useLocalizedHref();
  const [qty, setQty] = useState(1);
  const [notice, setNotice] = useState('');
  const vKey = variant?.code ?? '';
  const [lastKey, setLastKey] = useState(vKey);
  if (lastKey !== vKey) {
    // Đổi biến thể → đặt lại số lượng.
    setLastKey(vKey);
    setQty(1);
    setNotice('');
  }

  if (!canBuyDirect(p)) return null;
  const { now, was } = displayPrice(p, variant);
  if (p.variants.length > 0 && !variant) return compact ? null : <p className="small pd-note">{t.chooseVariant}</p>;

  if (now === undefined) return compact ? null : <p className="small pd-note">{t.contactPrice}</p>;

  const max = maxOrderable({ stock: p.stock }, variant ? { inStock: variant.inStock, stock: variant.stock } : null);
  const inCart = hydrated ? cart.lines.find((l) => l.key === lineKey(p.id, variant?.code))?.qty ?? 0 : 0;
  const available = Math.max(0, max - inCart);
  const out = max <= 0;
  const value = Math.min(qty, Math.max(1, available));

  const doAdd = (goCheckout: boolean) => {
    const res = add(
      {
        productId: p.id,
        variantCode: variant?.code ?? null,
        name: p.name,
        slug: p.slug,
        code: variant?.code || p.code,
        image: image || '',
        variantLabel: variantLabel(variant),
        unitPrice: now,
        ...(was !== undefined ? { wasPrice: was } : {}),
        maxQty: max,
      },
      value,
      { openDrawer: !goCheckout },
    );
    if (res.rejected === 'cart-full') return setNotice(t.cartFull);
    if (res.rejected === 'out-of-stock') return setNotice(t.outOfStock);
    if (res.capped) setNotice(t.maxReached(max));
    else setNotice('');
    setQty(1);
    if (goCheckout && (res.added > 0 || inCart > 0)) router.push(href('/thanh-toan'));
  };

  if (compact) {
    if (out) return null;
    return (
      <button type="button" className="btn btn-wood pd-mbar-add" onClick={() => doAdd(false)} disabled={available <= 0}>
        <Icon name="bag" size={18} /> {t.addToCart}
      </button>
    );
  }

  if (out) {
    return (
      <div className="atc">
        <button type="button" className="btn btn-wood btn-square" disabled>{t.outOfStock}</button>
        <p className="small pd-note">{t.outOfStockNote}</p>
      </div>
    );
  }

  return (
    <div className="atc">
      <div className="atc-row">
        <QtyStepper value={value} max={Math.max(1, available)} onChange={setQty} disabled={available <= 0} />
        <button type="button" className="btn btn-wood btn-square atc-add" onClick={() => doAdd(false)} disabled={available <= 0}>
          <Icon name="bag" size={18} /> {t.addToCart}
        </button>
      </div>
      <button type="button" className="btn btn-buy-now btn-square" onClick={() => doAdd(true)} disabled={available <= 0 && inCart === 0}>
        {t.buyNow}
      </button>
      {(notice || (available <= 0 && inCart > 0)) && <p className="small pd-note" role="status">{notice || t.maxReached(max)}</p>}
      {!notice && available > 0 && max <= 5 && <p className="small atc-low">{t.onlyLeft(max)}</p>}
    </div>
  );
}
