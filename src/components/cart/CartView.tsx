'use client';
import { useEffect, useRef, useState } from 'react';
import Link from '@/components/i18n/Link';
import { formatVnd } from '@/lib/cart/i18n';
import Icon from '../Icon';
import CartLineItem from './CartLineItem';
import { useCart, useCartQuote, type QuoteState } from './CartProvider';
import './cart-checkout.css';

/** Khung tóm tắt tiền (trang giỏ hàng + thanh toán). */
export function CartSummary({ quote, items, children, shippingFee }: { shippingFee?: number | null; quote: QuoteState; items?: React.ReactNode; children: React.ReactNode }) {
  const { totals, t, locale, cart } = useCart();
  const shown = quote.totals ?? totals;
  const totalLabel = shippingFee === null ? t.subtotal : t.total;
  const [open, setOpen] = useState(false);
  const hasError = quote.error || cart.lines.some((l) => l.error);
  const expanded = open || hasError;
  const bar = useRef<HTMLDivElement>(null);

  // iOS và Android có thể chỉ thu nhỏ visual viewport khi mở bàn phím.
  useEffect(() => {
    const viewport = window.visualViewport;
    if (!viewport) return;
    const position = () => {
      const offset = Math.max(0, window.innerHeight - viewport.height - viewport.offsetTop);
      bar.current?.style.setProperty('--keyboard', viewport.scale === 1 ? `${offset}px` : '0px');
    };
    position();
    viewport.addEventListener('resize', position);
    viewport.addEventListener('scroll', position);
    return () => {
      viewport.removeEventListener('resize', position);
      viewport.removeEventListener('scroll', position);
    };
  }, []);

  return (
    <aside className="cart-aside">
      <button type="button" className="cart-toggle" aria-expanded={expanded} aria-controls="cart-details" disabled={hasError}
        onClick={() => setOpen(!open)}>
        {t.orderSummary} ({shown.itemCount}) <Icon name="down" size={18} />
      </button>
      <div id="cart-details" className="cart-details">
        {items}
        <div className="csum">
          <div className="cart-row"><span>{t.subtotal}</span><span>{formatVnd(shown.subtotal, locale)}</span></div>
          <div className="cart-row"><span>{t.shipping}</span><span className="muted small csum-ship">{shippingFee === undefined ? t.shippingNote : shippingFee === null ? t.callForFee : shippingFee === 0 ? t.freeDelivery : formatVnd(shippingFee, locale)}</span></div>
          <div className="cart-row cart-row-total">
            <span>{totalLabel}</span>
            <b className="cart-amount">{formatVnd(shown.total, locale)}</b>
          </div>
          {quote.loading && <p className="csum-status muted xsmall" aria-live="polite"><span className="spinner" aria-hidden="true" /> {t.refreshing}</p>}
          {quote.error && (
            <p className="csum-status form-error xsmall" role="alert">
              {t.errors.NETWORK} <button type="button" className="link-btn" onClick={quote.retry}>{t.retry}</button>
            </p>
          )}
          <p className="muted xsmall csum-note">{items ? t.agree : t.vatNote}</p>
        </div>
      </div>
      <div className="cart-action" ref={bar}>
        <span className="cart-action-total small">{totalLabel}<b>{formatVnd(shown.total, locale)}</b></span>
        {children}
      </div>
    </aside>
  );
}

export function CartEmpty() {
  const { t } = useCart();
  return (
    <div className="cart-empty">
      <span className="cart-empty-icon"><Icon name="bag" size={36} stroke={1.2} /></span>
      <h2 className="cart-empty-title">{t.emptyTitle}</h2>
      <p className="muted">{t.emptyText}</p>
      <Link href="/san-pham" className="btn btn-wood">{t.continueShopping}</Link>
    </div>
  );
}

export function CartSkeleton() {
  return (
    <div className="cart-layout" aria-busy="true">
      <ul className="cart-list">
        {[0, 1].map((i) => <li key={i} className="cline cline-skel"><span className="skel skel-img" /><span className="skel skel-text" /></li>)}
      </ul>
      <div className="csum"><span className="skel skel-text" /><span className="skel skel-text" /></div>
    </div>
  );
}

/** Trang /gio-hang. */
export default function CartView() {
  const { cart, hydrated, t } = useCart();
  const quote = useCartQuote();

  if (!hydrated) return <CartSkeleton />;
  if (!cart.lines.length) return <CartEmpty />;

  const blocked = cart.lines.some((l) => l.error) || quote.loading || quote.error;
  return (
    <div className="cart-layout">
      <div>
        {quote.changed && <p className="cart-alert small" role="status">{t.priceUpdated}</p>}
        <ul className="cart-list">
          {cart.lines.map((l) => <CartLineItem key={l.key} line={l} />)}
        </ul>
        <Link href="/san-pham" className="link-more small cart-continue">← {t.continueShopping}</Link>
      </div>
      <CartSummary quote={quote}>
        {blocked ? (
          <button type="button" className="btn btn-wood btn-block" disabled>{t.checkout}</button>
        ) : (
          <Link href="/thanh-toan" className="btn btn-wood btn-block">{t.checkout}</Link>
        )}
      </CartSummary>
    </div>
  );
}
