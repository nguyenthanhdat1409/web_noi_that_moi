'use client';
import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { SITE, type Hours, type Site } from '@/data/site';
import { slotStart, type BookingDay } from '@/lib/booking/schedule';
import { calendarFile } from '@/lib/booking/calendar';
import { VN_PHONE, normalizePhone } from '@/lib/phone';
import { useLocale, useT } from './i18n/LocaleProvider';
import SortMenu from './catalog/SortMenu';
import Icon from './Icon';

type Origin = { name: string; productId: string | number; variantCode?: string };
type Ctx = { open: (product?: string, origin?: Origin) => void; register: (origin?: Origin) => void };
const BookingCtx = createContext<Ctx>({ open: () => {}, register: () => {} });
export const useBooking = () => useContext(BookingCtx);

// Set a default for generic header/menu/FAB buttons while the product page is mounted.
export function useBookingProduct(name: string, productId: string | number, variantCode?: string) {
  const { register } = useBooking();
  useEffect(() => {
    register({ name, productId, variantCode });
    return () => register();
  }, [register, name, productId, variantCode]);
}

type BookingSite = Pick<Site, 'phoneDisplay' | 'addressShort' | 'directions'>;
const firstFree = (day: BookingDay) => day.slots.find((s) => !s.full)?.time ?? '';

export function BookingProvider({ children, site = SITE }: { children: React.ReactNode; site?: BookingSite; hours?: Hours }) {
  const page = useRef<Origin | undefined>(undefined);
  const register = useCallback((origin?: Origin) => { page.current = origin; }, []);
  const [origin, setOrigin] = useState<Origin>();
  const [isOpen, setOpen] = useState(false);
  const [product, setProduct] = useState('');
  const [days, setDays] = useState<BookingDay[]>();
  const [day, setDay] = useState('');
  const [time, setTime] = useState('');
  const [calendar, setCalendar] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  const [refresh, setRefresh] = useState(0);
  const tt = useT();
  const b = tt.booking;
  const locale = useLocale();
  const en = locale === 'en';
  const open = useCallback((text?: string, source?: Origin) => {
    const current = source ?? page.current;
    setOrigin(current);
    setProduct(text || current?.name || '');
    setDays(undefined); setDay(''); setTime(''); setCalendar(''); setError('');
    setOpen(true);
  }, []);

  useEffect(() => {
    if (!isOpen) return;
    const controller = new AbortController();
    fetch('/api/booking', { cache: 'no-store', signal: controller.signal })
      .then(async (res) => {
        if (!res.ok) throw new Error();
        const { days: list }: { days: BookingDay[] } = await res.json();
        if (controller.signal.aborted) return;
        const first = list.find(firstFree);
        setDays(list); setDay(first?.iso ?? ''); setTime(first ? firstFree(first) : '');
      })
      .catch(() => { if (!controller.signal.aborted) setDays([]); });
    return () => controller.abort();
  }, [isOpen, refresh]);

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape' && !e.defaultPrevented && !sending) setOpen(false); };
    document.addEventListener('keydown', onKey);
    const before = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { document.removeEventListener('keydown', onKey); document.body.style.overflow = before; };
  }, [isOpen, sending]);

  const chosen = days?.find((d) => d.iso === day);
  const dateLabel = (iso: string) => iso.split('-').reverse().join('/');
  const label = chosen ? `${time} · ${dateLabel(day)}` : '';
  const dayLabels = Object.fromEntries((days ?? []).map((d, i) => [
    d.iso,
    `${i === 0 ? b.today : i === 1 ? b.tomorrow : b.dow[d.dow]} · ${dateLabel(d.iso)}${firstFree(d) ? '' : en ? ' (Unavailable)' : ' (Hết chỗ hoặc nghỉ)'}`,
  ]));
  const reload = () => { setDays(undefined); setDay(''); setTime(''); setRefresh((n) => n + 1); };

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (sending || !chosen || !time) return;
    const fd = new FormData(e.currentTarget);
    const phone = normalizePhone(fd.get('phone'));
    const text = String(fd.get('product') ?? '').trim();
    if (!VN_PHONE.test(phone)) { setError(b.phoneError); return; }
    setSending(true); setError('');
    try {
      const res = await fetch('/api/booking', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: fd.get('name'), phone, email: fd.get('email'), product: text, date: day, time, locale,
          ...(text === product && origin ? { productId: origin.productId, variantCode: origin.variantCode } : {}),
        }),
      });
      if (res.status === 409) {
        setError(en ? 'That slot is no longer available. Please select another.' : 'Khung giờ này không còn trống. Vui lòng chọn lại.');
        reload(); return;
      }
      if (!res.ok) {
        if ((await res.json()).error === 'EMAIL') {
          setError(en ? 'Enter a valid email address.' : 'Vui lòng nhập đúng địa chỉ email.'); return;
        }
        throw new Error();
      }
      const title = en ? "Showroom visit · Linh's Furniture" : "Xem showroom · Linh's Furniture";
      setCalendar(calendarFile(slotStart(day, time), title, site.addressShort, text));
    } catch {
      setError(b.sendError(site.phoneDisplay));
    } finally { setSending(false); }
  }

  const close = () => { if (!sending) setOpen(false); };
  return (
    <BookingCtx.Provider value={{ open, register }}>
      {children}
      {isOpen && (
        <div className="modal-backdrop" onClick={close}>
          <div className="modal" role="dialog" aria-modal="true" aria-labelledby="booking-title" onClick={(e) => e.stopPropagation()}>
            <div className="modal-head">
              <div>
                <h2 id="booking-title" className="modal-title">{b.title}</h2>
                <p className="muted small">{site.addressShort}</p>
              </div>
              <button className="icon-btn" aria-label={tt.common.close} onClick={close} disabled={sending}><Icon name="close" size={22} /></button>
            </div>
            {!calendar ? (
              <form className="modal-body" onSubmit={submit}>
                {!days ? <p role="status">{en ? 'Loading times…' : 'Đang tải lịch…'}</p> : !chosen ? (
                  <p role="status">{days.length ? (en ? 'No availability in the next 30 days.' : 'Đã kín lịch trong 30 ngày tới.') : b.sendError(site.phoneDisplay)}
                    {' '}<button className="btn btn-ghost btn-sm" type="button" onClick={reload}>{en ? 'Retry' : 'Thử lại'}</button>
                  </p>
                ) : (
                  <>
                    <div className="booking-day">
                      <p className="booking-day-label">{b.day}</p>
                      <SortMenu className="sortm-field" label={b.day} value={day} options={days.map((d) => d.iso)} labels={dayLabels} disabled={sending}
                        isDisabled={(iso) => !days.some((d) => d.iso === iso && firstFree(d))}
                        onChange={(iso) => {
                          const next = days.find((d) => d.iso === iso);
                          if (next) { setDay(next.iso); setTime(firstFree(next)); }
                        }} />
                    </div>
                    <fieldset className="choice-group" disabled={sending}>
                      <legend>{b.time} (GMT+7)</legend>
                      <div className="slot-grid">
                        {chosen.slots.map((s) => (
                          <button type="button" key={s.time} aria-pressed={time === s.time} className="chip-slot" disabled={s.full}
                            style={s.full ? { opacity: 0.5, cursor: 'not-allowed', textDecoration: 'line-through' } : undefined}
                            onClick={() => setTime(s.time)}>{s.time}</button>
                        ))}
                      </div>
                    </fieldset>
                  </>
                )}
                <div className="form-grid">
                  <label>{b.name}<input name="name" autoComplete="name" maxLength={200} required pattern=".*\S.*" /></label>
                  <label>{b.phone}<input name="phone" type="tel" autoComplete="tel" required maxLength={24} /></label>
                  <label className="span-2">{en ? 'Email for confirmation (optional)' : 'Email nhận xác nhận (không bắt buộc)'}<input name="email" type="email" autoComplete="email" maxLength={200} /></label>
                  <label className="span-2">{b.product}<input name="product" defaultValue={product} maxLength={300} placeholder={b.productPh} /></label>
                </div>
                {error && <p className="form-error" role="alert">{error}</p>}
                <button className="btn btn-primary btn-block" disabled={sending || !chosen || !time}>{sending ? b.sending : b.confirm(label)}</button>
              </form>
            ) : (
              <div className="modal-body center">
                <div className="done-icon"><Icon name="check" size={26} stroke={2.4} /></div>
                <p className="done-title">{b.done(label)}</p>
                <p className="muted">{b.doneNote}</p>
                <a className="btn btn-primary btn-block" download="showroom.ics" href={`data:text/calendar;charset=utf-8,${encodeURIComponent(calendar)}`}>
                  {en ? 'Add to calendar (.ics)' : 'Thêm vào lịch điện thoại (.ics)'}
                </a>
                <a className="btn btn-ghost" href={site.directions} target="_blank" rel="noopener">{b.openMaps}</a>
              </div>
            )}
          </div>
        </div>
      )}
    </BookingCtx.Provider>
  );
}
