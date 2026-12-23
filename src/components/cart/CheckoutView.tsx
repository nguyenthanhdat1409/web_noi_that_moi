'use client';
import Link from '@/components/i18n/Link';
import { useRouter } from 'next/navigation';
import { useLocalizedHref } from '@/components/i18n/LocaleProvider';
import { useRef, useState } from 'react';
import type { CartTotals, PricedLine } from '@/lib/cart/pricing';
import { formatVnd } from '@/lib/cart/i18n';
import { provinceKey, shippingFee } from '@/lib/checkout/shipping';
import { deliveryAddress, deliveryFormSchema, fieldErrors, PAYMENT_METHODS, type FieldErrorCode, type PaymentMethod } from '@/lib/checkout/schema';
import CmsImage, { CameraGlyph } from '../CmsImage';
import { CartEmpty, CartSkeleton, CartSummary } from './CartView';
import { useCart, useCartQuote } from './CartProvider';

const KEY_STORAGE = 'lf-checkout-key';
export const LAST_ORDER_STORAGE = 'lf-last-order';

export type LastOrder = {
  orderNumber: string;
  total: number;
  shippingFee?: number | null;
  paymentMethod: PaymentMethod;
  email?: string;
  items: { name: string; variantLabel: string; qty: number; lineTotal: number }[];
};

/** Khoá chống gửi trùng: giữ nguyên trong phiên (tải lại trang sau lỗi mạng vẫn dùng khoá cũ). */
function getCheckoutKey(): string {
  try {
    const existing = sessionStorage.getItem(KEY_STORAGE);
    if (existing) return existing;
  } catch {
    // sessionStorage bị chặn → dùng khoá mới mỗi lần.
  }
  const bytes = new Uint8Array(16);
  crypto.getRandomValues(bytes);
  const key = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
  try {
    sessionStorage.setItem(KEY_STORAGE, key);
  } catch {
    /* bỏ qua */
  }
  return key;
}

type Fields = 'name' | 'phone' | 'email' | 'province' | 'district' | 'ward' | 'street' | 'note' | 'paymentMethod';
type FormState = Record<Fields, string>;

export default function CheckoutView({ bankAvailable = false }: { bankAvailable?: boolean }) {
  const { cart, hydrated, t, locale, totals, clear, applyQuote } = useCart();
  const quote = useCartQuote();
  const router = useRouter();
  const href = useLocalizedHref();
  const [form, setForm] = useState<FormState>({ name: '', phone: '', email: '', province: '', district: '', ward: '', street: '', note: '', paymentMethod: 'cod' });
  const [errors, setErrors] = useState<Partial<Record<Fields, FieldErrorCode>>>({});
  const [banner, setBanner] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(false);
  const [bankRejected, setBankRejected] = useState(false);
  const allowBank = bankAvailable && !bankRejected;
  const inFlight = useRef(false);
  const honeypot = useRef<HTMLInputElement>(null);

  if (!hydrated) return <CartSkeleton />;
  if (!cart.lines.length && !done) return <CartEmpty />;

  const lineErrors = cart.lines.some((l) => l.error);
  const base = quote.totals ?? totals;
  const zones = quote.zones ?? [];
  const fee = shippingFee(zones, form, base.subtotal);
  const feeLabel = fee === null ? t.callForFee : fee === 0 ? t.freeDelivery : formatVnd(fee, locale);
  const shownTotals = { ...base, shippingFee: fee ?? 0, total: base.subtotal + (fee ?? 0) };
  const provinces = new Set(zones.map((z) => z.province));
  const districts = new Set(zones.filter((z) => provinceKey(z.province) === provinceKey(form.province)).map((z) => z.district));

  const update = (k: Fields, v: string) => {
    setForm((f) => ({ ...f, [k]: v }));
    if (errors[k]) setErrors((e) => ({ ...e, [k]: undefined }));
  };

  const validateField = (k: Fields) => {
    const res = deliveryFormSchema.safeParse(form);
    const errs = res.success ? {} : fieldErrors(res.error);
    setErrors((e) => ({ ...e, [k]: errs[k] as FieldErrorCode | undefined }));
  };

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (inFlight.current || submitting) return; // chống double-submit
    setBanner('');
    const parsed = deliveryFormSchema.safeParse(form);
    if (!parsed.success) {
      const errs = fieldErrors(parsed.error) as Partial<Record<Fields, FieldErrorCode>>;
      setErrors(errs);
      const first = (['name', 'phone', 'email', 'province', 'district', 'ward', 'street', 'note', 'paymentMethod'] as Fields[]).find((f) => errs[f]);
      if (first) document.getElementById(`co-${first}`)?.focus();
      return;
    }
    if (!canSubmit) return;

    inFlight.current = true;
    setSubmitting(true);
    try {
      const res = await fetch('/api/checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: form.name,
          phone: form.phone,
          paymentMethod: form.paymentMethod,
          address: deliveryAddress(parsed.data),
          destination: { province: form.province, district: form.district, ward: form.ward, street: form.street },
          expectedShippingFee: fee,
          email: form.email || undefined,
          note: form.note || undefined,
          locale,
          checkoutKey: getCheckoutKey(),
          expectedTotal: shownTotals.total,
          website: honeypot.current?.value || undefined,
          lines: cart.lines.map((l) => ({ productId: l.productId, variantCode: l.variantCode, qty: l.qty })),
        }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        code?: string;
        orderNumber?: string;
        paymentMethod?: PaymentMethod;
        total?: number;
        shippingFee?: number | null;
        fields?: Record<string, FieldErrorCode>;
        quote?: { lines: PricedLine[]; totals: CartTotals };
      };

      if (res.ok && data.ok) {
        const summary: LastOrder = {
          orderNumber: data.orderNumber || '',
          shippingFee: data.shippingFee,
          total: data.total ?? shownTotals.total,
          paymentMethod: data.paymentMethod === 'bank-transfer' ? 'bank-transfer' : 'cod',
          email: parsed.data.email,
          items: cart.lines.map((l) => ({ name: l.name, variantLabel: l.variantLabel, qty: l.qty, lineTotal: l.unitPrice * l.qty })),
        };
        try {
          sessionStorage.setItem(LAST_ORDER_STORAGE, JSON.stringify(summary));
          sessionStorage.removeItem(KEY_STORAGE);
        } catch {
          /* bỏ qua */
        }
        setDone(true);
        clear();
        router.replace(href(`/dat-hang-thanh-cong${summary.orderNumber ? `?ma=${encodeURIComponent(summary.orderNumber)}` : ''}`));
        return; // giữ nút ở trạng thái "đang đặt" cho tới khi chuyển trang
      }

      if (data.code === 'VALIDATION' && data.fields) setErrors(data.fields as Partial<Record<Fields, FieldErrorCode>>);
      if (data.fields?.paymentMethod && form.paymentMethod === 'bank-transfer') {
        setBankRejected(true);
        setForm((f) => ({ ...f, paymentMethod: '' }));
        document.getElementById('co-paymentMethod')?.scrollIntoView({ block: 'center' });
      }
      if ((data.code === 'INVALID_LINES' || data.code === 'PRICE_CHANGED') && data.quote) {
        applyQuote(data.quote.lines);
        quote.retry();
      }
      setBanner(t.errors[data.code || 'SERVER_ERROR'] || t.errors.SERVER_ERROR);
    } catch {
      setBanner(t.errors.NETWORK);
    }
    inFlight.current = false;
    setSubmitting(false);
  }

  const err = (k: Fields) => (errors[k] ? <span className="field-error" id={`co-${k}-err`}>{t.fieldError[errors[k]!]}</span> : null);
  const aria = (k: Fields) => ({ 'aria-invalid': !!errors[k] || undefined, 'aria-describedby': errors[k] ? `co-${k}-err` : undefined });
  const canSubmit = !submitting && !lineErrors && !quote.loading && !quote.error && !done
    && (form.paymentMethod === 'cod' || allowBank);

  return (
    <form className="cart-layout checkout" onSubmit={submit} noValidate>
      <div className="co-main">
        {banner && <p className="cart-alert cart-alert-error small" role="alert">{banner}</p>}
        <fieldset className="co-section" disabled={submitting}>
          <legend className="co-legend">{t.contactInfo}</legend>
          <div className="co-grid">
            <label className="co-field">
              <span>{t.name} *</span>
              <input id="co-name" name="name" autoComplete="name" value={form.name} onChange={(e) => update('name', e.target.value)} onBlur={() => form.name && validateField('name')} {...aria('name')} />
              {err('name')}
            </label>
            <label className="co-field">
              <span>{t.phone} *</span>
              <input id="co-phone" name="phone" type="tel" inputMode="tel" autoComplete="tel" placeholder="09xx xxx xxx" value={form.phone} onChange={(e) => update('phone', e.target.value)} onBlur={() => form.phone && validateField('phone')} {...aria('phone')} />
              {err('phone')}
            </label>
            <label className="co-field span-2">
              <span>{t.email}</span>
              <input id="co-email" name="email" type="email" autoComplete="email" value={form.email} onChange={(e) => update('email', e.target.value)} onBlur={() => form.email && validateField('email')} {...aria('email')} />
              {err('email')}
            </label>
            {(['province', 'district', 'ward', 'street'] as const).map((key, index) => (
              <label key={key} className="co-field">
                <span>{t[key]} *</span>
                <input id={`co-${key}`} name={key} required value={form[key]}
                  list={index < 2 ? `co-${key}-options` : undefined}
                  autoComplete={['address-level1', 'address-level2', 'address-level3', 'street-address'][index]}
                  onChange={(e) => update(key, e.target.value)} onBlur={() => validateField(key)} {...aria(key)} />
                {err(key)}
              </label>
            ))}
            <datalist id="co-province-options">{[...provinces].map((v) => <option key={v} value={v} />)}</datalist>
            <datalist id="co-district-options">{[...districts].map((v) => <option key={v} value={v} />)}</datalist>
            <p className="span-2 small" aria-live="polite">{t.shipping} · {feeLabel}</p>
            <label className="co-field span-2">
              <span>{t.note}</span>
              <textarea id="co-note" name="note" rows={2} placeholder={t.notePh} value={form.note} onChange={(e) => update('note', e.target.value)} {...aria('note')} />
              {err('note')}
            </label>
          </div>
          {/* Honeypot: ẩn với người dùng */}
          <input ref={honeypot} type="text" name="website" tabIndex={-1} autoComplete="off" className="hp" aria-hidden="true" />
        </fieldset>

        <fieldset className="co-section" disabled={submitting}>
          <legend className="co-legend">{t.paymentMethod}</legend>
          <div className="co-pay" role="radiogroup" id="co-paymentMethod">
            {PAYMENT_METHODS.filter((m) => m === 'cod' || allowBank).map((m) => (
              <label key={m} className="co-pay-opt" data-checked={form.paymentMethod === m}>
                <input type="radio" name="paymentMethod" value={m} checked={form.paymentMethod === m} onChange={() => update('paymentMethod', m)} />
                <span>
                  <b>{m === 'cod' ? t.cod : t.bank}</b>
                  <span className="muted small">{m === 'cod' ? t.codDesc : t.bankDesc}</span>
                </span>
              </label>
            ))}
          </div>
          {err('paymentMethod')}
        </fieldset>
      </div>

      <CartSummary shippingFee={fee} quote={{ ...quote, totals: shownTotals }} items={
        <div className="co-summary">
          <div className="co-summary-head">
            <h2 className="co-legend">{t.orderSummary}</h2>
            <Link href="/gio-hang" className="link-more small">{t.editCart}</Link>
          </div>
          <ul className="co-items">
            {cart.lines.map((l) => (
              <li key={l.key} className="co-item">
                <span className="co-item-thumb">
                  <span className="co-item-img">
                    {l.image ? <CmsImage src={l.image} alt="" sizes="56px" /> : <CameraGlyph size={18} />}
                  </span>
                  <span className="co-item-qty">{l.qty}</span>
                </span>
                <span className="co-item-info">
                  <span className="co-item-name">{l.name}</span>
                  {l.variantLabel && <span className="muted xsmall">{l.variantLabel}</span>}
                  {l.error && <span className="cline-err xsmall">{t.lineError[l.error]}</span>}
                </span>
                <span className="co-item-price small">{formatVnd(l.unitPrice * l.qty, locale)}</span>
              </li>
            ))}
          </ul>
        </div>
      }>
        <button type="submit" className="btn btn-wood btn-block" disabled={!canSubmit} aria-busy={submitting}>
          {submitting ? <><span className="spinner" aria-hidden="true" /> {t.placing}</> : t.placeOrder}
        </button>
      </CartSummary>
    </form>
  );
}
