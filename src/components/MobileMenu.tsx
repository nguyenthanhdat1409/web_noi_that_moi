'use client';
// Bảng menu điện thoại / máy tính bảng (< 1024px). Dữ liệu: CÙNG cấu hình menu với máy tính (src/data/menu.ts).
//   - Phủ toàn màn hình (máy tính bảng: tối đa 480px + nền tối), trượt từ phải ~200ms.
//   - Khoá cuộn trang phía sau, focus trap, đóng bằng X / bấm ra ngoài / Esc / nút Back (Header giữ history state).
//   - Trên: ô tìm kiếm · giữa (cuộn): 5 dòng ≥ 48px, accordion 1 mục · dưới (cố định, safe-area): Gọi · Zalo · Đặt lịch + EN.
import Image from 'next/image';
import Link from '@/components/i18n/Link';
import { useEffect, useRef, useState } from 'react';
import type { HeaderMenu, MenuLink, RoomCard } from '@/data/menu';
import type { BrandLink, Site } from '@/data/site';
import { useBooking } from './Booking';
import CmsImage from './CmsImage';
import Icon from './Icon';
import LanguageSwitcher from './i18n/LanguageSwitcher';
import { useT } from './i18n/LocaleProvider';
import SearchBox from './search/SearchBox';

const FOCUSABLE = 'a[href], button:not([disabled]), input, select, textarea, [tabindex]:not([tabindex="-1"])';

type Props = {
  menu: HeaderMenu;
  brands: BrandLink[];
  site: Pick<Site, 'phone' | 'phoneDisplay' | 'zalo'>;
  /** viaLink = đóng vì bấm link (không lùi lịch sử, để điều hướng chạy bình thường). */
  onClose: (viaLink?: boolean) => void;
};

function Row({ label, open, onToggle, id }: { label: string; open: boolean; onToggle: () => void; id: string }) {
  return (
    <button type="button" className="mnav-row" aria-expanded={open} aria-controls={id} onClick={onToggle}>
      <span>{label}</span>
      <Icon name="down" size={18} stroke={1.8} />
    </button>
  );
}

function AllRow({ l, onClick }: { l: MenuLink; onClick: () => void }) {
  return (
    <Link href={l.href} className="mnav-sub mnav-all" onClick={onClick}>
      <span>{l.label}</span><Icon name="right" size={16} stroke={1.8} />
    </Link>
  );
}

function RoomRow({ r, onClick }: { r: RoomCard; onClick: () => void }) {
  return (
    <Link href={r.href} className={`mnav-room${r.img ? '' : ' mnav-room-noimg'}`} onClick={onClick}>
      {r.img && <RoomThumb r={r} />}
      <span className="mnav-room-text"><span className="mnav-room-name">{r.title}</span>{r.note && <span className="mnav-room-note">{r.note}</span>}</span>
    </Link>
  );
}

function RoomThumb({ r }: { r: RoomCard }) {
  return (
    <span className="mnav-room-img">
      <CmsImage src={r.img ?? ''} alt="" sizes="56px" />
    </span>
  );
}

export default function MobileMenu({ menu: M, brands, site, onClose }: Props) {
  const t = useT();
  const h = t.header;
  const booking = useBooking();
  const [acc, setAcc] = useState<string | null>(null);
  const [group, setGroup] = useState<string | null>(null);
  const ref = useRef<HTMLDivElement>(null);
  const go = () => onClose(true);
  const toggle = (k: string) => { setAcc((o) => (o === k ? null : k)); setGroup(null); };

  // Khoá cuộn trang phía sau (cả <html> cho iOS Safari) + focus vào ô đầu tiên + focus trap + Esc.
  useEffect(() => {
    const html = document.documentElement;
    const prev = [html.style.overflow, document.body.style.overflow];
    html.style.overflow = 'hidden';
    document.body.style.overflow = 'hidden';
    const opener = document.activeElement as HTMLElement | null;
    // Chỉ trả focus về nút ba gạch khi đóng bằng Esc (bàn phím). Đóng bằng chạm / X / Back: không focus() lại
    // – tránh vòng viền focus hiện quanh nút sau khi chạm (bug sheet STT 46 C2).
    let byEsc = false;
    ref.current?.querySelector<HTMLElement>('.mnav-close')?.focus({ preventScroll: true });
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { e.preventDefault(); byEsc = true; onClose(); return; }
      if (e.key !== 'Tab' || !ref.current) return;
      const els = [...ref.current.querySelectorAll<HTMLElement>(FOCUSABLE)].filter((el) => el.offsetParent !== null);
      if (!els.length) return;
      const first = els[0];
      const last = els[els.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    };
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('keydown', onKey);
      [html.style.overflow, document.body.style.overflow] = prev;
      if (byEsc) opener?.focus?.();
      else (document.activeElement as HTMLElement | null)?.blur?.();
    };
  }, [onClose]);

  return (
    <div className="mnav-wrap">
      <button type="button" className="mnav-backdrop" aria-label={h.closeMenu} tabIndex={-1} onClick={() => onClose()} />
      <div ref={ref} className="mnav" role="dialog" aria-modal="true" aria-label={h.menu}>
        <div className="mnav-head">
          <Image src="/images/logo.png" alt="Linh's Furniture" width={141} height={24} />
          <button type="button" className="icon-btn mnav-close" aria-label={h.closeMenu} onClick={() => onClose()}><Icon name="close" stroke={1.8} /></button>
        </div>
        <div className="mnav-search"><SearchBox variant="drawer" onNavigate={go} /></div>

        <nav className="mnav-body" aria-label={h.mainMenu}>
          {M.bar.map((b) => {
            const id = `mnav-${b.key}`;
            if (!b.panel) {
              return (
                <Link key={b.key} href={b.href} className="mnav-row" onClick={go}>
                  <span>{b.label}</span><Icon name="right" size={18} stroke={1.8} />
                </Link>
              );
            }
            const open = acc === b.key;
            return (
              <div key={b.key} className={`mnav-item${open ? ' is-open' : ''}`}>
                <Row label={b.label} open={open} onToggle={() => toggle(b.key)} id={id} />
                {open && (
                  <div id={id} className="mnav-panel">
                    {b.key === 'products' && (
                      <>
                        <AllRow l={M.products.all} onClick={go} />
                        {M.products.columns.map((g) => {
                          const gid = `mnav-g-${g.key}`;
                          const gOpen = group === g.key;
                          return (
                            <div key={g.key} className="mnav-group">
                              {/* 2 vùng bấm: chữ → trang cả nhóm; mũi tên → xổ mục con */}
                              <div className="mnav-split">
                                {g.href ? <Link href={g.href} className="mnav-sub" onClick={go}>{g.title}</Link> : <span className="mnav-sub">{g.title}</span>}
                                {g.items.length > 0 && <button type="button" className="mnav-caret" aria-expanded={gOpen} aria-controls={gid} aria-label={h.expandGroup(g.title)} onClick={() => setGroup(gOpen ? null : g.key)}>
                                  <Icon name="down" size={16} stroke={1.8} />
                                </button>}
                              </div>
                              {gOpen && g.items.length > 0 && (
                                <ul id={gid} className="mnav-list">
                                  {g.items.map((it) => <li key={it.href + it.label}><Link href={it.href} className="mnav-leaf" onClick={go}>{it.label}</Link></li>)}
                                </ul>
                              )}
                            </div>
                          );
                        })}
                        {M.rooms.rooms.filter((r) => r.inProducts).map((r) => <RoomRow key={r.href} r={r} onClick={go} />)}
                        {/* Lối tắt lọc nhanh: cùng hàng dưới cùng của menu máy tính */}
                        <ul className="mnav-list mnav-shortcuts">
                          {M.products.shortcuts.map((it) => <li key={it.href}><Link href={it.href} className="mnav-leaf" onClick={go}>{it.label}</Link></li>)}
                        </ul>
                      </>
                    )}

                    {b.key === 'rooms' && (
                      <ul className="mnav-list">
                        {M.rooms.rooms.filter((r) => !r.inProducts).map((r) => <li key={r.href}><RoomRow r={r} onClick={go} /></li>)}
                      </ul>
                    )}

                    {b.key === 'collections' && (
                      <>
                        {M.collections.columns.map((g) => (
                          <div key={g.key} className="mnav-block">
                            <p className="mnav-label">{g.title}</p>
                            <ul className="mnav-list">
                              {g.items.map((it) => <li key={it.href + it.label}><Link href={it.href} className="mnav-leaf" onClick={go}>{it.label}</Link></li>)}
                            </ul>
                          </div>
                        ))}
                        <AllRow l={M.collections.all} onClick={go} />
                      </>
                    )}

                    {b.key === 'about' && (
                      <>
                        <ul className="mnav-list">
                          {M.about.mobile.map((it) => <li key={it.label}><Link href={it.href} className="mnav-leaf" onClick={go}>{it.label}</Link></li>)}
                        </ul>
                        {brands.length > 0 && (
                          <div className="mnav-brands" aria-label={M.about.brandsLabel}>
                            {brands.map((br) => (
                              <a key={br.url} href={br.url} className="mnav-brand" onClick={go} {...(br.newTab ? { target: '_blank', rel: 'noopener', 'aria-label': `${br.label} (${h.newTab})` } : {})}>
                                {br.label} <Icon name="external" size={14} stroke={1.7} />
                              </a>
                            ))}
                          </div>
                        )}
                      </>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </nav>

        <div className="mnav-foot">
          <div className="mnav-actions">
            <a className="mnav-act mnav-act-contact" href={`tel:${site.phone}`} aria-label={h.call(site.phoneDisplay)}><Icon name="phone" size={18} /> {h.callShort}</a>
            <a className="mnav-act mnav-act-contact" href={site.zalo} target="_blank" rel="noopener"><span className="mnav-zalo" aria-hidden="true">Z</span> {h.zalo}</a>
            <LanguageSwitcher className="mnav-lang" onSwitch={go} />
            <button type="button" className="mnav-act mnav-act-primary" onClick={() => { onClose(); booking.open(); }}><Icon name="calendar" size={18} /> {h.bookVisit}</button>
          </div>
        </div>
      </div>
    </div>
  );
}
