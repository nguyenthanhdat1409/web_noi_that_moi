'use client';
// Header: thanh thông tin 1 dòng + menu 5 mục. Toàn bộ chữ / link / cấu trúc menu: src/data/menu.ts
// (dựng ở server bằng src/lib/menu.ts → prop `menu`).
//
// Menu xổ ra trên máy tính (≥ 1024px):
//   - rê chuột có trễ ~150ms (hover-intent) để lướt qua không bật menu; đang mở thì chuyển mục ngay;
//   - mở / đóng bằng fade 150ms, nền trang phía sau tối nhẹ; đóng khi bấm ra ngoài, nhấn Esc (trả focus về nút).
// Điện thoại / máy tính bảng (< 1024px): nút ba gạch → ngăn kéo, mỗi mục là accordion.
import Image from 'next/image';
import Link from '@/components/i18n/Link';
import { useCallback, useEffect, useRef, useState } from 'react';
import LanguageSwitcher from './i18n/LanguageSwitcher';
import { useT } from './i18n/LocaleProvider';
import SearchBox from './search/SearchBox';
import { WishlistButton } from './wishlist/WishlistButton';
import { BRAND_LINKS, SITE, type BrandLink, type Site } from '@/data/site';
import { staticMenu, type HeaderMenu, type MenuColumn, type MenuLink, type RoomCard } from '@/data/menu';
import { useBooking } from './Booking';
import Icon from './Icon';
import CmsImage, { CameraGlyph } from './CmsImage';
import { CartButton } from './cart/MiniCart';

type Panel = 'products' | 'rooms' | 'collections' | 'about';
const PANELS: readonly string[] = ['products', 'rooms', 'collections', 'about'];
const isPanel = (k: string): k is Panel => PANELS.includes(k);
/** Hover-intent: trễ mở / đóng (ms). Thời gian fade nằm ở CSS (.mega). */
const HOVER_DELAY = 150;

type Props = { menu?: HeaderMenu; brands?: BrandLink[]; site?: Site };

/** Mục xổ xuống trong menu điện thoại (accordion). */
function DrawerSection({ id, label, open, onToggle, level = 1, children }: { id: string; label: string; open: boolean; onToggle: () => void; level?: 1 | 2; children: React.ReactNode }) {
  return (
    <div className={level === 1 ? 'drawer-acc' : 'drawer-group'}>
      <button type="button" className={level === 1 ? 'drawer-link drawer-acc-btn' : 'drawer-sublink drawer-group-btn'} aria-expanded={open} aria-controls={id} onClick={onToggle}>
        <span>{label}</span><Icon name="down" size={level === 1 ? 16 : 14} stroke={1.8} />
      </button>
      {open && <div id={id} className={level === 1 ? 'drawer-acc-panel' : 'drawer-group-items'}>{children}</div>}
    </div>
  );
}

/** Link sang website thương hiệu khác: thẻ <a> thường (không gắn tiền tố ngôn ngữ), có biểu tượng ↗. */
function BrandAnchor({ b, className, newTabLabel, onClick }: { b: BrandLink; className: string; newTabLabel: string; onClick?: () => void }) {
  const host = b.url.replace(/^https?:\/\//, '').replace(/\/$/, '');
  return (
    <a href={b.url} className={className} onClick={onClick} {...(b.newTab ? { target: '_blank', rel: 'noopener', 'aria-label': `${b.label} (${newTabLabel})` } : {})}>
      <span className="brand-link-text">
        <span className="brand-link-label">{b.label}</span>
        <span className="brand-link-note">{b.note || host}</span>
      </span>
      <Icon name="external" size={15} stroke={1.7} />
    </a>
  );
}

/** Ảnh thẻ phòng; chưa có ảnh chụp trong không gian thật → placeholder (không thay bằng ảnh sản phẩm nền trắng). */
function RoomImage({ r, sizes }: { r: RoomCard; sizes: string }) {
  return r.img ? <CmsImage src={r.img} alt="" sizes={sizes} /> : <span className="room-ph"><CameraGlyph size={26} /></span>;
}

/** Link "Tất cả … >" ở góc trên trái (cùng vị trí ở mọi menu có link này). */
function AllLink({ l, onClick }: { l: MenuLink; onClick: () => void }) {
  return <Link href={l.href} className="mega-all" onClick={onClick}>{l.label}<Icon name="right" size={14} stroke={1.8} /></Link>;
}

function DrawerAll({ l, onClick }: { l: MenuLink; onClick: () => void }) {
  return (
    <Link href={l.href} className="drawer-sublink drawer-sublink-all" onClick={onClick}>
      <span>{l.label}</span><Icon name="right" size={14} stroke={1.8} />
    </Link>
  );
}

function MegaColumn({ c, onClick }: { c: MenuColumn; onClick: () => void }) {
  return (
    <div className="mega-col">
      {c.href ? <Link href={c.href} className="mega-title" onClick={onClick}>{c.title}</Link> : <span className="mega-title">{c.title}</span>}
      <ul className="mega-list">
        {c.items.map((it) => <li key={it.href + it.label}><Link href={it.href} className="mega-item" onClick={onClick}>{it.label}</Link></li>)}
      </ul>
    </div>
  );
}

export default function Header({ menu: M = staticMenu(), brands = BRAND_LINKS, site: SITE_INFO = SITE }: Props) {
  const [panel, setPanel] = useState<Panel | null>(null);
  const [drawer, setDrawer] = useState(false);
  // Menu điện thoại: mục cấp 1 đang mở + nhóm cấp 2 đang mở (chỉ mở 1 mục mỗi cấp cho danh sách ngắn).
  const [acc, setAcc] = useState<string | null>(null);
  const [sub, setSub] = useState<string | null>(null);
  const booking = useBooking();
  const t = useT();
  const h = t.header;
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const triggers = useRef<Partial<Record<Panel, HTMLButtonElement | null>>>({});
  const headerRef = useRef<HTMLElement>(null);
  const panelRef = useRef<Panel | null>(null);
  // Thời điểm menu vừa mở bằng rê chuột: cú bấm ngay sau đó (rê tới rồi bấm) giữ menu mở, không đóng lại.
  const hoverOpenedAt = useRef(0);
  useEffect(() => { panelRef.current = panel; }, [panel]);
  const showByHover = (key: Panel) => { hoverOpenedAt.current = Date.now(); setPanel(key); };

  const close = () => setDrawer(false);
  const toggleAcc = (k: string) => { setAcc((o) => (o === k ? null : k)); setSub(null); };
  const toggleSub = (k: string) => setSub((o) => (o === k ? null : k));

  const clearTimer = () => { if (timer.current) { clearTimeout(timer.current); timer.current = null; } };
  /** Rê chuột vào nút: đang mở menu khác → chuyển ngay; chưa mở → chờ HOVER_DELAY (lướt qua thì không mở). */
  const hoverOpen = (key: Panel) => {
    clearTimer();
    if (panelRef.current) { if (panelRef.current !== key) showByHover(key); }
    else timer.current = setTimeout(() => showByHover(key), HOVER_DELAY);
  };
  /** Rời khỏi header / rê sang mục không có menu: đóng sau HOVER_DELAY (quay lại kịp thì giữ). */
  const hoverClose = () => { clearTimer(); timer.current = setTimeout(() => setPanel(null), HOVER_DELAY); };
  const hidePanel = useCallback(() => { clearTimer(); setPanel(null); }, []);

  useEffect(() => clearTimer, []);

  useEffect(() => {
    document.body.style.overflow = drawer ? 'hidden' : '';
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      const open = panelRef.current;
      setDrawer(false);
      if (open) { hidePanel(); triggers.current[open]?.focus(); }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [drawer, hidePanel]);

  // Bấm ra ngoài header (kể cả lớp nền tối) → đóng menu.
  useEffect(() => {
    if (!panel) return;
    const onDown = (e: PointerEvent) => { if (!headerRef.current?.contains(e.target as Node)) hidePanel(); };
    document.addEventListener('pointerdown', onDown);
    return () => document.removeEventListener('pointerdown', onDown);
  }, [panel, hidePanel]);

  // Thu nhỏ sang khổ điện thoại / máy tính bảng → đóng menu máy tính.
  useEffect(() => {
    const mq = window.matchMedia('(max-width: 1023px)');
    const onChange = () => { if (mq.matches) hidePanel(); };
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, [hidePanel]);

  const C = M.collections;
  const A = M.about;
  // Luôn render cả 4 menu (ẩn bằng CSS) để có fade khi đóng; menu đang đóng là inert (không focus / đọc được).
  const megaProps = (key: Panel) => ({ id: `mega-${key}`, className: `mega nav-wide${panel === key ? ' is-open' : ''}`, inert: panel !== key });

  return (
    <>
      <div className="topbar">
        <div className="wrap topbar-in">
          <p className="topbar-line">
            {M.topbar}
            <span aria-hidden="true"> · </span>
            <a href={`tel:${SITE_INFO.phone}`} className="topbar-phone">{SITE_INFO.phoneDisplay}</a>
          </p>
        </div>
      </div>

      <div className={`mega-overlay nav-wide${panel ? ' is-open' : ''}`} aria-hidden="true" />

      <header ref={headerRef} className="header" onMouseLeave={() => { if (panelRef.current) hoverClose(); else clearTimer(); }} onMouseEnter={() => { if (panelRef.current) clearTimer(); }}>
        <div className="wrap header-in">
          <button className="icon-btn nav-narrow" aria-label={h.openMenu} aria-haspopup="dialog" aria-expanded={drawer} onClick={() => setDrawer(true)}><Icon name="menu" size={22} stroke={1.7} /></button>
          <Link href="/" aria-label={h.homeAria} className="logo">
            <Image src="/images/logo.png" alt="Linh's Furniture" width={177} height={30} priority />
          </Link>
          <nav aria-label={h.mainMenu} className="nav nav-wide">
            {M.bar.map((b) => {
              const key = b.key;
              if (b.panel && isPanel(key)) {
                return (
                  <button
                    key={key}
                    ref={(el) => { triggers.current[key] = el; }}
                    type="button"
                    className="nav-link"
                    aria-haspopup="true"
                    aria-expanded={panel === key}
                    aria-controls={`mega-${key}`}
                    onMouseEnter={() => hoverOpen(key)}
                    onMouseLeave={() => { if (!panelRef.current) clearTimer(); }}
                    onClick={() => {
                      clearTimer();
                      const justHovered = Date.now() - hoverOpenedAt.current < 400;
                      setPanel(panel === key && !justHovered ? null : key);
                    }}
                  >
                    {b.label} <Icon name="down" size={12} stroke={2} />
                  </button>
                );
              }
              return <Link key={key} href={b.href} className="nav-link" onMouseEnter={() => { if (panelRef.current) hoverClose(); }} onClick={hidePanel}>{b.label}</Link>;
            })}
          </nav>
          <div className="header-actions">
            <SearchBox />
            <LanguageSwitcher className="icon-btn desk-only lang" />
            <WishlistButton />
            <CartButton />
          </div>
        </div>

        <div {...megaProps('products')}>
          <div className="wrap mega-in">
            <AllLink l={M.products.all} onClick={hidePanel} />
            <div className="mega-grid mega-products" style={{ '--cols': Math.max(M.products.columns.length, 1) } as React.CSSProperties}>
              {M.products.columns.map((c) => <MegaColumn key={c.key} c={c} onClick={hidePanel} />)}
            </div>
            <div className="mega-shortcuts">
              {M.products.shortcuts.map((it) => <Link key={it.href} href={it.href} className="mega-item" onClick={hidePanel}>{it.label}</Link>)}
            </div>
          </div>
        </div>

        <div {...megaProps('rooms')}>
          <div className="wrap mega-in">
            <AllLink l={M.rooms.all} onClick={hidePanel} />
            <div className="mega-grid mega-rooms" style={{ '--cols': M.rooms.rooms.length } as React.CSSProperties}>
              {M.rooms.rooms.map((r) => (
                <Link key={r.href} href={r.href} className="mega-room" onClick={hidePanel}>
                  <span className="mega-thumb"><RoomImage r={r} sizes="240px" /></span>
                  <span className="mega-room-name">{r.title}</span>
                  {r.note && <span className="mega-note">{r.note}</span>}
                </Link>
              ))}
            </div>
          </div>
        </div>

        <div {...megaProps('collections')}>
          <div className="wrap mega-in">
            <AllLink l={C.all} onClick={hidePanel} />
            <div className="mega-grid mega-collections">
              {C.columns.map((c) => <MegaColumn key={c.key} c={c} onClick={hidePanel} />)}
              {C.feature && (
                <Link href={C.feature.href} className="mega-feature" onClick={hidePanel}>
                  <span className="mega-thumb"><CmsImage src={C.feature.img} alt="" sizes="300px" /></span>
                  <span className="mega-note">{C.feature.kicker}</span>
                  <span className="mega-room-name">{C.feature.title}</span>
                </Link>
              )}
            </div>
          </div>
        </div>

        <div {...megaProps('about')}>
          <div className="wrap mega-in">
            <div className="mega-grid mega-about">
              {A.columns.map((c) => <MegaColumn key={c.key} c={c} onClick={hidePanel} />)}
              <Link href={A.showroom.href} className="mega-promo" onClick={hidePanel}>
                <Image src={A.showroom.img} alt="" fill sizes="360px" />
                <span className="mega-promo-text">
                  <span className="kicker light">{A.showroom.kicker}</span>
                  <span className="mega-promo-title">{A.showroom.title}</span>
                  <span className="underline">{A.showroom.link}</span>
                </span>
              </Link>
            </div>
            {brands.length > 0 && (
              <div className="mega-brands">
                <span className="mega-brands-label">{A.brandsLabel}</span>
                {brands.map((b) => <BrandAnchor key={b.url} b={b} className="mega-brand" newTabLabel={h.newTab} />)}
              </div>
            )}
          </div>
        </div>
      </header>

      {drawer && (
        <div className="drawer-wrap">
          <button className="drawer-backdrop" aria-label={h.closeMenu} onClick={close} />
          <nav className="drawer" aria-label={h.menu}>
            <div className="drawer-head">
              <Image src="/images/logo.png" alt="Linh's Furniture" width={141} height={24} />
              <button className="icon-btn" aria-label={h.closeMenu} onClick={close}><Icon name="close" stroke={1.8} /></button>
            </div>
            <SearchBox variant="drawer" onNavigate={close} />
            <div className="drawer-links">
              {M.bar.map((b) => {
                if (b.key === 'products') {
                  return (
                    <DrawerSection key={b.key} id="drawer-products" label={b.label} open={acc === b.key} onToggle={() => toggleAcc(b.key)}>
                      <DrawerAll l={M.products.all} onClick={close} />
                      {M.products.columns.map((g) => (
                        <DrawerSection key={g.key} id={`drawer-group-${g.key}`} label={g.title} level={2} open={sub === g.key} onToggle={() => toggleSub(g.key)}>
                          {g.href && <Link href={g.href} className="drawer-cat drawer-cat-all" onClick={close}>{h.allIn(g.title)}</Link>}
                          {g.items.map((it) => <Link key={it.href} href={it.href} className="drawer-cat" onClick={close}>{it.label}</Link>)}
                        </DrawerSection>
                      ))}
                      <div className="drawer-shortcuts">
                        {M.products.shortcuts.map((it) => <Link key={it.href} href={it.href} className="drawer-cat" onClick={close}>{it.label}</Link>)}
                      </div>
                    </DrawerSection>
                  );
                }
                if (b.key === 'rooms') {
                  return (
                    <DrawerSection key={b.key} id="drawer-rooms" label={b.label} open={acc === b.key} onToggle={() => toggleAcc(b.key)}>
                      <DrawerAll l={M.rooms.all} onClick={close} />
                      <div className="drawer-rooms">
                        {M.rooms.rooms.map((r) => (
                          <Link key={r.href} href={r.href} className="drawer-room" onClick={close}>
                            <span className="drawer-room-img"><RoomImage r={r} sizes="148px" /></span>
                            <span className="drawer-room-text">{r.title}{r.note && <span className="drawer-room-note">{r.note}</span>}</span>
                          </Link>
                        ))}
                      </div>
                    </DrawerSection>
                  );
                }
                if (b.key === 'collections' || b.key === 'about') {
                  const cols = b.key === 'collections' ? C.columns : A.columns;
                  return (
                    <DrawerSection key={b.key} id={`drawer-${b.key}`} label={b.label} open={acc === b.key} onToggle={() => toggleAcc(b.key)}>
                      {b.key === 'collections' && <DrawerAll l={C.all} onClick={close} />}
                      {cols.map((g) => (
                        <DrawerSection key={g.key} id={`drawer-col-${g.key}`} label={g.title} level={2} open={sub === g.key} onToggle={() => toggleSub(g.key)}>
                          {g.items.map((it) => <Link key={it.href + it.label} href={it.href} className="drawer-cat" onClick={close}>{it.label}</Link>)}
                        </DrawerSection>
                      ))}
                      {b.key === 'about' && brands.length > 0 && (
                        <>
                          <p className="drawer-label drawer-label-brands">{A.brandsLabel}</p>
                          <div className="drawer-brands">
                            {brands.map((br) => <BrandAnchor key={br.url} b={br} className="drawer-brand" newTabLabel={h.newTab} onClick={close} />)}
                          </div>
                        </>
                      )}
                    </DrawerSection>
                  );
                }
                return (
                  <Link key={b.key} href={b.href} className="drawer-link" onClick={close}>
                    <span>{b.label}</span><Icon name="right" size={16} stroke={1.8} />
                  </Link>
                );
              })}
            </div>
            <div className="drawer-foot">
              <div className="drawer-actions">
                <button className="btn btn-primary btn-sm" onClick={() => { close(); booking.open(); }}>{h.bookVisit}</button>
                <a className="icon-btn bordered" href={SITE_INFO.directions} target="_blank" rel="noopener" aria-label={h.directions}><Icon name="pin" size={18} /></a>
                <a className="icon-btn bordered" href={`tel:${SITE_INFO.phone}`} aria-label={h.call(SITE_INFO.phoneDisplay)}><Icon name="phone" size={18} /></a>
              </div>
              <div className="drawer-foot-links">
                <Link href="/yeu-thich" className="drawer-en" onClick={close}>{h.wishlist}</Link>
                <LanguageSwitcher className="drawer-en" long onSwitch={close} />
              </div>
            </div>
          </nav>
        </div>
      )}
    </>
  );
}
