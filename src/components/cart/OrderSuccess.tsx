'use client';
import Link from '@/components/i18n/Link';
import { useEffect, useState } from 'react';
import { formatVnd } from '@/lib/cart/i18n';
import { approvedBank, vietQrUrl, type BankInfo } from '@/lib/checkout/bankTransfer';
import Icon from '../Icon';
import { LAST_ORDER_STORAGE, type LastOrder } from './CheckoutView';
import { useCart } from './CartProvider';

function CopyButton({ text }: { text: string }) {
  const { t } = useCart();
  const [ok, setOk] = useState(false);
  return (
    <button
      type="button"
      className="link-btn xsmall"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(text);
          setOk(true);
          setTimeout(() => setOk(false), 1500);
        } catch {
          /* trình duyệt chặn clipboard */
        }
      }}
    >
      {ok ? t.copied : t.copy}
    </button>
  );
}

/** Trang /dat-hang-thanh-cong: mã đơn, tóm tắt, thông tin chuyển khoản. Giỏ đã được xoá khi đặt thành công. */
export default function OrderSuccess({ code, bank: settings }: { code: string; bank: BankInfo | null }) {
  const { t, locale, hydrated, cart, clear } = useCart();
  const [order, setOrder] = useState<LastOrder | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    try {
      const raw = sessionStorage.getItem(LAST_ORDER_STORAGE);
      const data = raw ? (JSON.parse(raw) as LastOrder) : null;
      setOrder(data && (!code || data.orderNumber === code) ? data : null);
    } catch {
      setOrder(null);
    }
    setReady(true);
  }, [code]);

  // Phòng trường hợp chuyển trang trước khi giỏ kịp xoá (hoặc tab khác vừa thêm lại): xoá giỏ của đơn vừa đặt.
  useEffect(() => {
    if (hydrated && order && cart.lines.length) {
      const ordered = new Set(order.items.map((i) => i.name));
      if (cart.lines.every((l) => ordered.has(l.name))) clear();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hydrated, order]);

  const orderNumber = order?.orderNumber || code;
  if (ready && !orderNumber) {
    return (
      <div className="cart-empty">
        <p className="muted">{t.noOrder}</p>
        <Link href="/san-pham" className="btn btn-wood">{t.continueShopping}</Link>
      </div>
    );
  }

  const isBank = order?.paymentMethod === 'bank-transfer' && (!code || code === order.orderNumber);
  const bank = approvedBank(settings);
  const qr = isBank && order && order.shippingFee !== null ? vietQrUrl(bank, orderNumber, order.total) : null;
  const guide = bank?.transferNote ? bank.transferNote.replace(/\{orderNumber\}/g, orderNumber) : '';

  return (
    <div className="success">
      <div className="done-icon"><Icon name="check" size={28} stroke={2.4} /></div>
      <h1 className="h2 success-title">{t.successTitle}</h1>
      <p className="muted success-text">{t.successText}</p>

      <div className="success-code">
        <span className="muted small">{t.orderCode}</span>
        <b>{orderNumber}</b>
        <CopyButton text={orderNumber} />
      </div>
      {order?.email && <p className="muted small">{t.emailSent(order.email)}</p>}

      {isBank && (
        <div className="success-bank">
          <h2 className="co-legend">{t.bankTitle}</h2>
          {bank && qr ? (
            <>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={qr} width={232} height={232} alt={`VietQR · ${orderNumber}`} referrerPolicy="no-referrer"
                style={{ display: 'block', maxWidth: '100%', height: 'auto', margin: '0 auto 16px' }}
                onError={(e) => { e.currentTarget.style.display = 'none'; }} />
              <dl>
                <dt>{t.bankName}</dt><dd>{bank.bankName}</dd>
                <dt>{t.accountNumber}</dt><dd><b>{bank.accountNumber}</b> <CopyButton text={bank.accountNumber} /></dd>
                <dt>{t.accountName}</dt><dd>{bank.accountName}</dd>
                {order && <><dt>{t.amount}</dt><dd><b>{formatVnd(order.total, locale)}</b></dd></>}
                <dt>{t.transferContent}</dt><dd><b>{orderNumber}</b> <CopyButton text={orderNumber} /></dd>
              </dl>
              {guide && <p className="muted small success-guide">{guide}</p>}
            </>
          ) : (
            <p className="muted small">{order?.shippingFee === null ? t.callForFee : t.bankFallback}</p>
          )}
        </div>
      )}

      {order && order.items.length > 0 && (
        <div className="success-items">
          <ul className="co-items">
            {order.items.map((i, idx) => (
              <li key={idx} className="co-item co-item-plain">
                <span className="co-item-info">
                  <span className="co-item-name">{i.name} × {i.qty}</span>
                  {i.variantLabel && <span className="muted xsmall">{i.variantLabel}</span>}
                </span>
                <span className="co-item-price small">{formatVnd(i.lineTotal, locale)}</span>
              </li>
            ))}
          </ul>
          {order.shippingFee !== undefined && <div className="cart-row"><span>{t.shipping}</span>
            <span>{order.shippingFee === null ? t.callForFee : order.shippingFee === 0 ? t.freeDelivery : formatVnd(order.shippingFee, locale)}</span>
          </div>}
          <div className="cart-row cart-row-total"><span>{order.shippingFee === null ? t.subtotal : t.total}</span><b className="cart-amount">{formatVnd(order.total, locale)}</b></div>
        </div>
      )}

      <div className="success-actions">
        <Link href="/san-pham" className="btn btn-wood">{t.continueShopping}</Link>
        <Link href="/tra-cuu-don-hang" className="btn btn-ghost">{locale === 'en' ? 'Track order' : 'Tra cứu đơn hàng'}</Link>
        <Link href="/" className="btn btn-ghost">{t.backHome}</Link>
      </div>
    </div>
  );
}
