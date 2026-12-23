'use client';
import { useState, type FormEvent } from 'react';
import type { Locale } from '@/lib/i18n/config';
import type { publicOrder } from '@/lib/orders/lookup';
import styles from './lookup.module.css';

export default function Lookup({ locale }: { locale: Locale }) {
  const en = locale === 'en';
  const [result, setResult] = useState<ReturnType<typeof publicOrder>>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const labels: Record<string, string> = en
    ? { new: 'Received', processing: 'Processing', delivering: 'Out for delivery', completed: 'Completed', cancelled: 'Cancelled', pending: 'Pending', confirmed: 'Confirmed', refunded: 'Refunded' }
    : { new: 'Đã nhận đơn', processing: 'Đang xử lý', delivering: 'Đang giao', completed: 'Hoàn thành', cancelled: 'Đã huỷ', pending: 'Chờ xác nhận', confirmed: 'Đã xác nhận', refunded: 'Đã hoàn tiền' };
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const data = new FormData(event.currentTarget);
    setResult(null); setBusy(true); setError('');
    try {
      const res = await fetch('/api/order-lookup', {
        method: 'POST', headers: { 'Content-Type': 'application/json', 'Accept-Language': locale },
        body: JSON.stringify(Object.fromEntries(data)),
      });
      if (res.status === 429) setError(en ? 'Too many attempts. Try again in 10 minutes.' : 'Bạn đã thử nhiều lần. Vui lòng thử lại sau 10 phút.');
      else if (res.status === 404) setError(en ? 'Check your order number and phone number.' : 'Vui lòng kiểm tra lại mã đơn và số điện thoại.');
      else if (!res.ok) throw Error();
      else setResult(await res.json());
    } catch {
      setError(en ? 'Service unavailable. Try again later.' : 'Chưa thể tra cứu. Vui lòng thử lại sau.');
    } finally { setBusy(false); }
  }
  return (
    <section className={styles.lookup}>
      <h1 className="h2">{en ? 'Track your order' : 'Tra cứu đơn hàng'}</h1>
      <p>{en ? 'Use the details you provided at checkout.' : 'Nhập mã đơn và số điện thoại bạn đã dùng khi đặt hàng.'}</p>
      <form onSubmit={submit} onChange={() => { setResult(null); setError(''); }}>
        <label>{en ? 'Order number' : 'Mã đơn hàng'}<input name="orderNumber" placeholder="LF-YYMMDD-XXXX" autoCapitalize="characters" required maxLength={20} disabled={busy} /></label>
        <label>{en ? 'Phone number' : 'Số điện thoại'}<input name="phone" type="tel" autoComplete="tel" required maxLength={32} disabled={busy} /></label>
        <button className="btn btn-primary" type="submit" disabled={busy}>{busy ? '…' : en ? 'Track order' : 'Tra cứu'}</button>
      </form>
      <div role="status">
        {error}
        {result && <article>
          <h2>{labels[result.status || '']}</h2>
          <p>{en ? 'Payment' : 'Thanh toán'} · {labels[result.paymentStatus || '']}</p>
          <ul>{result.items.map((i, index) => <li key={index}>{i.name || (en ? 'Item' : 'Sản phẩm')} × {i.quantity}</li>)}</ul>
        </article>}
      </div>
    </section>
  );
}
