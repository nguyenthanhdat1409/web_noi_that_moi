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
import { stackColumns, staticMenu, type HeaderMenu, type MenuColumn, type MenuLink, type RoomCard } from '@/data/menu';
import MobileMenu from './MobileMenu';
import Icon from './Icon';
import CmsImage, { CameraGlyph } from './CmsImage';
import ImageSlot from './ImageSlot';
import { CartButton } from './cart/MiniCart';

type Panel = 'products' | 'rooms' | 'collections' | 'about';
const PANELS: readonly string[] = ['products', 'rooms', 'collections', 'about'];
const isPanel = (k: string): k is Panel => PANELS.includes(k);
/** Hover-intent: trễ mở / đóng (ms). Thời gian fade nằm ở CSS (.mega). */
const HOVER_DELAY = 150;

type Props = { menu?: HeaderMenu; brands?: BrandLink[]; site?: Site };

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

function MegaColumn({ c, onClick }: { c: MenuColumn; onClick: () => void }) {
  return (
    <div className="mega-col">
      {c.href ? <Link href={c.href} className="mega-title" onClick={onClick}>{c.title}</Link> : <span className="mega-title">{c.title}</span>}
      {c.items.length > 0 && <ul className="mega-list">
        {c.items.map((it) => <li key={it.href + it.label}><Link href={it.href} className="mega-item" onClick={onClick}>{it.label}</Link></li>)}
      </ul>}
    </div>
  );
}

export default function Header({ menu: M = staticMenu(), brands = BRAND_LINKS, site: SITE_INFO = SITE }: Props) {
  const [panel, setPanel] = useState<Panel | null>(null);
  const [drawer, setDrawer] = useState(false);
  // Menu điện thoại: mục cấp 1 đang mở + nhóm cấp 2 đang mở (chỉ mở 1 mục mỗi cấp cho danh sách ngắn).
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

  // Chiều cao thật của header dính → biến CSS --header-h (dùng cho scroll-padding khi cuộn tới anchor, bug sheet STT 52).
  useEffect(() => {
    const el = headerRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const root = document.documentElement;
    const set = () => root.style.setProperty('--header-h', `${Math.round(el.getBoundingClientRect().height)}px`);
    set();
    const ro = new ResizeObserver(set);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Menu điện thoại: mở → thêm 1 mục lịch sử để nút Back của trình duyệt đóng menu (không rời trang).
  const openDrawer = () => {
    hidePanel();
    window.history.pushState({ ...(window.history.state ?? {}), mnav: true }, '');
    setDrawer(true);
  };
  /** Đóng bằng X / Esc / nền: lùi mục lịch sử đã thêm. Đóng vì bấm link: để điều hướng tự chạy. */
  const closeDrawer = useCallback((viaLink?: boolean) => {
    setDrawer(false);
    if (!viaLink && window.history.state?.mnav) window.history.back();
  }, []);
  useEffect(() => {
    if (!drawer) return;
    // Back đóng bong bóng liên hệ (mục lịch sử riêng) thì vẫn còn trạng thái mnav → giữ menu mở.
    const onPop = () => { if (!window.history.state?.mnav) setDrawer(false); };
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, [drawer]);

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
    const onKey = (e: KeyboardEvent) => {
      const open = panelRef.current;
      if (e.key !== 'Escape' || !open) return;
      hidePanel();
      triggers.current[open]?.focus();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [hidePanel]);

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

  const productColumns = stackColumns(M.products.columns);
  const promo = M.rooms.rooms.find((r) => r.inProducts);
  const rooms = M.rooms.rooms.filter((r) => !r.inProducts);
  const C = M.collections;
  const A = M.about;
  // Luôn render cả 4 menu (ẩn bằng CSS) để có fade khi đóng; menu đang đóng là inert (không focus / đọc được).
  const megaProps = (key: Panel) => ({ id: `mega-${key}`, className: `mega nav-wide${panel === key ? ' is-open' : ''}`, inert: panel !== key });

  return (
    <>
      <div className="topbar">
        <div className="wrap topbar-in">
          <p className="topbar-line">{M.topbar}</p>
          <div className="topbar-right">
            <a href={`tel:${SITE_INFO.phone}`} className="topbar-phone">{SITE_INFO.phoneDisplay}</a>
            <LanguageSwitcher className="topbar-lang" showBoth />
          </div>
        </div>
      </div>

      <div className={`mega-overlay nav-wide${panel ? ' is-open' : ''}`} aria-hidden="true" />

      <header ref={headerRef} className="header" onMouseLeave={() => { if (panelRef.current) hoverClose(); else clearTimer(); }} onMouseEnter={() => { if (panelRef.current) clearTimer(); }}>
        <div className="wrap header-in">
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
            <WishlistButton />
            <CartButton />
            <button type="button" className="icon-btn nav-narrow" aria-label={h.openMenu} aria-haspopup="dialog" aria-expanded={drawer} onClick={openDrawer}><Icon name="menu" size={22} stroke={1.7} /></button>
          </div>
        </div>

        <div {...megaProps('products')}>
          <div className="wrap mega-in">
            <AllLink l={M.products.all} onClick={hidePanel} />
            <div className={`mega-grid mega-products${promo ? ' has-promo' : ''}`} style={{ '--cols': Math.max(productColumns.length, 1) } as React.CSSProperties}>
              {productColumns.map((group) => (
                <div key={group[0].key} className="mega-stack">
                  {group.map((c) => <MegaColumn key={c.key} c={c} onClick={hidePanel} />)}
                </div>
              ))}
              {/* Thẻ ảnh cuối menu (Mền gối nhung). Ảnh: Cấu hình web → Ảnh loại phòng; chưa có → ô tạm. */}
              {promo && (
                <Link href={promo.href} className="mega-feature" onClick={hidePanel}>
                  <span className="mega-thumb"><ImageSlot src={promo.img} alt="" sizes="220px" /></span>
                  <span className="mega-room-name">{promo.title}</span>
                </Link>
              )}
            </div>
            <div className="mega-shortcuts">
              {M.products.shortcuts.map((it) => <Link key={it.href} href={it.href} className="mega-item" onClick={hidePanel}>{it.label}</Link>)}
            </div>
          </div>
        </div>

        <div {...megaProps('rooms')}>
          <div className="wrap mega-in">
            <AllLink l={M.rooms.all} onClick={hidePanel} />
            {/* Phòng chưa có ảnh: không hiện ô camera trống, chỉ link chữ bên dưới (bug sheet STT 52). */}
            <div className="mega-grid mega-rooms" style={{ '--cols': Math.max(rooms.filter((r) => r.img).length, 5) } as React.CSSProperties}>
              {rooms.filter((r) => r.img).map((r) => (
                <Link key={r.href} href={r.href} className="mega-room" onClick={hidePanel}>
                  <span className="mega-thumb"><RoomImage r={r} sizes="240px" /></span>
                  <span className="mega-room-name">{r.title}</span>
                  {r.note && <span className="mega-note">{r.note}</span>}
                </Link>
              ))}
            </div>
            {rooms.some((r) => !r.img) && (
              <ul className="mega-rooms-text">
                {rooms.filter((r) => !r.img).map((r) => (
                  <li key={r.href}><Link href={r.href} className="mega-room-link" onClick={hidePanel}>{r.title} <Icon name="right" size={14} stroke={1.8} /></Link></li>
                ))}
              </ul>
            )}
          </div>
        </div>

        <div {...megaProps('collections')}>
          <div className="wrap mega-in">
            <AllLink l={C.all} onClick={hidePanel} />
            <div className="mega-grid mega-collections" style={{ '--cols': Math.max(C.columns.length, 3) } as React.CSSProperties}>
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

      {drawer && <MobileMenu menu={M} brands={brands} site={SITE_INFO} onClose={closeDrawer} />}
    </>
  );
}
