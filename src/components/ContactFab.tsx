'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import { SITE, type Site } from '@/data/site';
import { useBooking } from './Booking';
import { useT } from './i18n/LocaleProvider';
import Icon from './Icon';

export default function ContactFab({ site = SITE }: { site?: Pick<Site, 'zalo' | 'phone' | 'phoneDisplay'> }) {
  const [open, setOpen] = useState(false);
  const booking = useBooking();
  const f = useT().fab;
  const fabRef = useRef<HTMLDivElement>(null);

  return (
    <>
    {/* Điện thoại (< 768px): bong bóng "Liên hệ" nổi góc phải dưới (bug sheet STT 33). Tablet / máy tính: nút nổi bên dưới. */}
    <ContactBubble site={site} />
    <div ref={fabRef} className="fab">
      {/* Menu – dùng visibility+opacity thay vì conditional render để tránh layout jump */}
      <div className={`fab-menu${open ? ' fab-menu-open' : ''}`} aria-hidden={!open}>
        <a className="fab-item" href={site.zalo} target="_blank" rel="noopener noreferrer">
          {f.zalo}
          <span className="fab-dot zalo" aria-hidden="true">Z</span>
        </a>
        <a className="fab-item" href={`tel:${site.phone}`}>
          {site.phoneDisplay}
          <span className="fab-dot ink" aria-hidden="true"><Icon name="phone" size={18} /></span>
        </a>
        <button
          className="fab-item"
          onClick={() => { setOpen(false); booking.open(); }}
        >
          {f.book}
          <span className="fab-dot accent" aria-hidden="true"><Icon name="calendar" size={18} /></span>
        </button>
      </div>

      <button
        className="fab-main fab-main-contact"
        aria-expanded={open}
        aria-label={open ? f.close : f.open}
        onClick={() => setOpen(!open)}
      >
        {open
          ? <Icon name="close" size={22} stroke={2} />
          : <><Icon name="phone" size={20} /><span className="fab-main-label">{f.label}</span></>
        }
      </button>
    </div>
    </>
  );
}

/**
 * Bong bóng liên hệ trên điện thoại.
 *   Đóng: viên thuốc xanh "Liên hệ"; cuộn xuống → thu thành nút tròn chỉ còn icon điện thoại, cuộn lên / về đầu trang → hiện lại chữ.
 *   Bảng menu điện thoại đang mở: bong bóng vẫn nằm góc phải dưới (trên đáy bảng menu), bấm mới xổ Gọi / Zalo.
 *   Mở: "Gọi 0902 317 767" + "Chat Zalo" xếp dọc phía trên, lớp phủ mờ (không khoá cuộn).
 *   Đóng khi: bấm X, bấm ra ngoài, Esc, nút Back (history state), cuộn trang, chọn một lựa chọn.
 */
function ContactBubble({ site }: { site: Pick<Site, 'zalo' | 'phone' | 'phoneDisplay'> }) {
  const f = useT().fab;
  const [open, setOpen] = useState(false);
  const [compact, setCompact] = useState(false);
  const btnRef = useRef<HTMLButtonElement>(null);
  const firstRef = useRef<HTMLAnchorElement>(null);
  const pushed = useRef(false);

  /** Đóng: lùi mục lịch sử đã thêm (trừ khi đóng do chính nút Back hoặc do chọn link). */
  const close = useCallback((opts: { focus?: boolean; viaHistory?: boolean; viaLink?: boolean } = {}) => {
    setOpen(false);
    if (pushed.current) {
      pushed.current = false;
      if (!opts.viaHistory && !opts.viaLink && window.history.state?.cbub) window.history.back();
    }
    if (opts.focus) btnRef.current?.focus();
  }, []);

  const show = () => {
    window.history.pushState({ ...(window.history.state ?? {}), cbub: true }, '');
    pushed.current = true;
    setCompact(false);
    setOpen(true);
  };

  useEffect(() => {
    if (!open) return;
    firstRef.current?.focus();
    const onPop = () => close({ viaHistory: true });
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') close({ focus: true }); };
    const y0 = window.scrollY;
    const onScroll = () => { if (Math.abs(window.scrollY - y0) > 24) close(); };
    window.addEventListener('popstate', onPop);
    window.addEventListener('keydown', onKey);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.removeEventListener('popstate', onPop);
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('scroll', onScroll);
    };
  }, [open, close]);

  // Thu gọn khi cuộn xuống; hiện đủ chữ khi ở gần đầu trang (scrollY < 50) hoặc khi cuộn lên (bug sheet STT 43).
  useEffect(() => {
    let last = window.scrollY;
    const onScroll = () => {
      const y = window.scrollY;
      if (y < 50) { setCompact(false); last = y; return; }
      if (Math.abs(y - last) < 6) return;
      setCompact(y > last);
      last = y;
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  return (
    <div className={`cbub${open ? ' is-open' : ''}${compact && !open ? ' is-compact' : ''}`}>
      {open && <button type="button" className="cbub-veil" aria-label={f.close} tabIndex={-1} onClick={() => close()} />}
      <div id="cbub-menu" className="cbub-menu" hidden={!open}>
        <a ref={firstRef} className="cbub-item cbub-call" href={`tel:${site.phone}`} onClick={() => close({ viaLink: true })}>
          <Icon name="phone" size={18} /> {f.call} {site.phoneDisplay}
        </a>
        <a className="cbub-item cbub-zalo" href={site.zalo} target="_blank" rel="noopener noreferrer" onClick={() => close({ viaLink: true })}>
          <span className="mnav-zalo" aria-hidden="true">Z</span> {f.zalo}
        </a>
      </div>
      <button
        ref={btnRef}
        type="button"
        className="cbub-main"
        aria-expanded={open}
        aria-controls="cbub-menu"
        aria-label={open ? f.close : f.label}
        onClick={() => (open ? close({ focus: true }) : show())}
      >
        <span className="cbub-icon" aria-hidden="true"><Icon name={open ? 'close' : 'phone'} size={24} stroke={open ? 2 : 1.7} /></span>
        {!open && <span className="cbub-label" aria-hidden="true">{f.label}</span>}
      </button>
    </div>
  );
}
