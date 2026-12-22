'use client';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { normalizePhone, VN_PHONE } from '@/lib/phone';
import type { ProductDetailView, ProductVariantView } from '@/lib/product';
import { useLocale, useT } from './i18n/LocaleProvider';
import Icon from './Icon';
import styles from './ProductOffer.module.css';

export default function ProductQuote({ p, variant, phoneDisplay, onClose }: {
  p: ProductDetailView;
  variant?: ProductVariantView;
  phoneDisplay: string;
  onClose: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const locale = useLocale();
  const { booking, product, common } = useT();
  const custom = p.availability === 'made-to-order';
  const [error, setError] = useState('');
  const [sending, setSending] = useState(false);
  const [done, setDone] = useState(false);

  useEffect(() => {
    const el = dialog.current!;
    el.showModal();
    return () => el.close();
  }, []);

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (sending) return;
    const fields = new FormData(e.currentTarget);
    const phone = normalizePhone(fields.get('phone'));
    if (!VN_PHONE.test(phone)) return setError(booking.phoneError);
    const value = (key: string) => String(fields.get(key) || '').trim();
    const message = [
      custom && product.customOrder,
      value('size') && `${product.size}: ${value('size')}`,
      value('color') && `${product.color}: ${value('color')}`,
      value('note'),
    ].filter(Boolean).join('\n');
    setSending(true);
    setError('');
    try {
      const res = await fetch('/api/booking', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type: 'quote', productId: p.id, variantCode: variant?.code, locale,
          name: value('name'), phone, message, website: value('website'),
        }),
      });
      if (!res.ok) throw new Error();
      setDone(true);
    } catch {
      setError(booking.sendError(phoneDisplay));
    } finally {
      setSending(false);
    }
  }

  return (
    <dialog ref={dialog} className={`modal ${styles.dialog}`} aria-labelledby="quote-title"
      onClose={(e) => { if (!e.currentTarget.open) onClose(); }}>
      <div className="modal-head">
        <div>
          <h2 id="quote-title" className="modal-title">{custom ? product.customOrder : product.quote}</h2>
          <p className="muted small">{p.name} · {variant?.code || p.code}</p>
        </div>
        <button type="button" className="icon-btn" aria-label={common.close} onClick={() => dialog.current?.close()}>
          <Icon name="close" size={22} />
        </button>
      </div>
      {done ? (
        <p className="modal-body" role="status">{product.quoteDone}</p>
      ) : (
        <form className="modal-body" onSubmit={submit}>
          <input hidden name="website" autoComplete="off" />
          <div className="form-grid">
            <label>{booking.name}<input name="name" autoComplete="name" required pattern=".*\S.*" maxLength={200} /></label>
            <label>{booking.phone}<input name="phone" type="tel" autoComplete="tel" required maxLength={24} /></label>
            {custom && <>
              <label>{product.size}<input name="size" defaultValue={variant?.size} maxLength={120} /></label>
              <label>{product.color}<input name="color" defaultValue={variant?.color} maxLength={120} /></label>
            </>}
            <label className="span-2">{product.note}<textarea name="note" rows={3} maxLength={1500} /></label>
          </div>
          {error && <p className="form-error" role="alert">{error}</p>}
          <button type="submit" className="btn btn-primary btn-block" disabled={sending}>{sending ? booking.sending : product.sendQuote}</button>
        </form>
      )}
    </dialog>
  );
}
