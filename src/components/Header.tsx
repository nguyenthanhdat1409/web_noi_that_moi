'use client';
import Image from 'next/image';
import Link from '@/components/i18n/Link';
import { useEffect, useState } from 'react';
import LanguageSwitcher from './i18n/LanguageSwitcher';
import { useLocale, useT } from './i18n/LocaleProvider';
import SearchBox from './search/SearchBox';
import { WishlistButton } from './wishlist/WishlistButton';
import { BRAND_LINKS, HOURS, MEGA, NAV, SITE, type BrandLink, type Hours, type MegaGroup, type NavItem, type Site } from '@/data/site';
import { PRODUCT_GROUPS, PRODUCT_SHORTCUTS, STATUS_LINKS, STYLE_LINKS, categoryPath, statusHref } from '@/data/catalog';
import { useBooking } from './Booking';
import Icon from './Icon';
import { CartButton } from './cart/MiniCart';
import OpenStatus from './OpenStatus';

/** Ảnh tuyệt đối (CDN/S3) không qua tối ưu ảnh của Next để khỏi cần cấu hình remotePatterns. */
const isRemote = (src: string) => /^https?:\/\//.test(src);

type MenuLink = { label: string; href: string };
export type ProductMenuGroup = { title: string; href: string; items: MenuLink[] };
/** Nhóm rỗng = ẩn (xem getCollectionMenu: quy tắc < 3 sản phẩm, Dòng thiết kế < 3 dòng). */
export type CollectionMenu = { styles: MenuLink[]; status: MenuLink[]; occasions: MenuLink[]; lines: MenuLink[] };
type Panel = 'products' | 'rooms' | 'collections' | 'about';

const DEFAULT_PRODUCTS: ProductMenuGroup[] = PRODUCT_GROUPS.map((g) => ({ title: g.title, href: categoryPath(g.slug), items: g.items.map((c) => ({ label: c.title, href: categoryPath(c.slug) })) }));
const DEFAULT_COLLECTIONS: CollectionMenu = {
  styles: STYLE_LINKS.map((c) => ({ label: c.title, href: `/phong-cach/${c.slug}` })),
  status: STATUS_LINKS.map((c) => ({ label: c.title, href: statusHref(c.query) })),
  occasions: [],
  lines: [],
};
const ABOUT_HREF = '/ve-chung-toi';
/** "Liên hệ" nằm trong menu "Về chúng tôi", không đứng riêng trên thanh menu. */
const CONTACT_HREF = '/lien-he';

/**
 * nav = menu chính (CMS), mega = menu "Theo phòng" (CMS), products = cây danh mục loại (CMS),
 * collections = Dòng thiết kế + Phong cách.
 */
type Props = { nav?: NavItem[]; mega?: MegaGroup[]; products?: ProductMenuGroup[]; collections?: CollectionMenu; brands?: BrandLink[]; site?: Site; hours?: Hours };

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

export default function Header({
  nav: NAV_ITEMS = NAV,
  mega: ROOMS = MEGA,
  products = DEFAULT_PRODUCTS,
  collections = DEFAULT_COLLECTIONS,
  brands = BRAND_LINKS,
  site: SITE_INFO = SITE,
  hours = HOURS,
}: Props) {
  const [panel, setPanel] = useState<Panel | null>(null);
  const [drawer, setDrawer] = useState(false);
  // Menu điện thoại: mục cấp 1 đang mở + nhóm cấp 2 đang mở (chỉ mở 1 mục mỗi cấp cho danh sách ngắn).
  const [acc, setAcc] = useState<string | null>(null);
  const [sub, setSub] = useState<string | null>(null);
  const booking = useBooking();
  const t = useT();
  const h = t.header;
  const close = () => setDrawer(false);
  const toggleAcc = (k: string) => { setAcc((o) => (o === k ? null : k)); setSub(null); };
  const toggleSub = (k: string) => setSub((o) => (o === k ? null : k));
  const locale = useLocale();
  const shortcuts = PRODUCT_SHORTCUTS.map((c) => ({ label: locale === 'en' ? c.en : c.title, href: c.href }));
  const barItems = NAV_ITEMS.filter((n) => n.href !== CONTACT_HREF);
  const aboutLinks: MenuLink[] = [{ label: h.story, href: ABOUT_HREF }, { label: h.contact, href: CONTACT_HREF }];
  // Bộ sưu tập: Phong cách · Theo tình trạng hàng · Theo dịp · Dòng thiết kế (nhóm rỗng tự ẩn).
  const collectionGroups = [
    { key: 'styles', title: h.styles, items: collections.styles },
    { key: 'status', title: h.byStatus, items: collections.status },
    { key: 'occasions', title: h.occasions, items: collections.occasions },
    { key: 'lines', title: h.designLines, items: collections.lines },
  ].filter((g) => g.items.length > 0);

  useEffect(() => {
    document.body.style.overflow = drawer ? 'hidden' : '';
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') { setDrawer(false); setPanel(null); } };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [drawer]);

  /** Nút mở menu xổ xuống trên máy tính: rê chuột hoặc bấm. */
  const trigger = (key: Panel, label: string) => (
    <button key={key} className="nav-link" aria-expanded={panel === key} aria-controls={`mega-${key}`} onMouseEnter={() => setPanel(key)} onClick={() => setPanel(panel === key ? null : key)}>
      {label} <Icon name="down" size={12} stroke={2} />
    </button>
  );
  const hidePanel = () => setPanel(null);

  const showroomPromo = (
    <Link href="/lien-he" className="mega-promo card" onClick={hidePanel}>
      <Image src="/images/hero.webp" alt="" fill sizes="320px" />
      <span className="mega-promo-text">
        <span className="kicker light">{h.visitShowroom}</span>
        <span className="mega-promo-title">{h.promoTitle}</span>
        <span className="underline">{h.promoLink}</span>
      </span>
    </Link>
  );

  return (
    <>
      <div className="topbar">
        <div className="wrap topbar-in">
          <OpenStatus hours={hours} />
          <span className="desk-only truncate">{SITE_INFO.promo}</span>
          <span className="topbar-right">
            <Link href="/lien-he" className="desk-only icon-link"><Icon name="pin" size={15} />{SITE_INFO.addressShort}</Link>
            <a href={`tel:${SITE_INFO.phone}`} className="icon-link strong"><Icon name="phone" size={14} />{SITE_INFO.phoneDisplay}</a>
          </span>
        </div>
      </div>

      <header className="header" onMouseLeave={hidePanel}>
        <div className="wrap header-in">
          <button className="icon-btn narrow-only" aria-label={h.openMenu} onClick={() => setDrawer(true)}><Icon name="menu" size={22} stroke={1.7} /></button>
          <Link href="/" aria-label={h.homeAria} className="logo">
            <Image src="/images/logo.png" alt="Linh's Furniture" width={177} height={30} priority />
          </Link>
          <nav aria-label={h.mainMenu} className="nav wide-only">
            {trigger('products', h.products)}
            {ROOMS.length > 0 && trigger('rooms', h.byRoom)}
            {trigger('collections', h.collections)}
            {barItems.map((n) =>
              n.href === ABOUT_HREF
                ? trigger('about', n.label)
                : <Link key={n.label} href={n.href} className="nav-link" onMouseEnter={hidePanel}>{n.label}</Link>,
            )}
          </nav>
          <div className="header-actions">
            <SearchBox />
            <LanguageSwitcher className="icon-btn desk-only lang" />
            <WishlistButton />
            <CartButton />
          </div>
        </div>

        {panel === 'products' && (
          <div id="mega-products" className="mega wide-only">
            <div className="wrap mega-in mega-products" style={{ '--cols': Math.max(products.length, 1) } as React.CSSProperties}>
              <Link href="/san-pham" className="mega-all" onClick={hidePanel}>{t.common.allProducts}<Icon name="right" size={14} stroke={1.8} /></Link>
              {products.map((g) => (
                <div key={g.href} className="mega-col">
                  <Link href={g.href} className="mega-title" onClick={hidePanel}>{g.title}</Link>
                  {g.items.map((it) => <Link key={it.href} href={it.href} className="mega-item" onClick={hidePanel}>{it.label}</Link>)}
                </div>
              ))}
              <div className="mega-shortcuts">
                {shortcuts.map((it) => <Link key={it.href} href={it.href} className="mega-item" onClick={hidePanel}>{it.label}</Link>)}
              </div>
            </div>
          </div>
        )}

        {panel === 'rooms' && (
          <div id="mega-rooms" className="mega wide-only">
            <div className="wrap mega-in mega-rooms" style={{ '--cols': ROOMS.length } as React.CSSProperties}>
              {ROOMS.map((c) => (
                <Link key={c.href} href={c.href} className="mega-room" onClick={hidePanel}>
                  <span className="mega-thumb card"><Image src={c.img} alt="" fill sizes="200px" unoptimized={isRemote(c.img)} /></span>
                  <span className="mega-title">{c.title}</span>
                  {c.note && <span className="mega-note">{c.note}</span>}
                </Link>
              ))}
              {showroomPromo}
            </div>
          </div>
        )}

        {panel === 'collections' && (
          <div id="mega-collections" className="mega wide-only">
            <div className="wrap mega-in mega-collections" style={{ '--cols': Math.max(collectionGroups.length, 1) } as React.CSSProperties}>
              <Link href="/bo-suu-tap" className="mega-all" onClick={hidePanel}>{h.allCollections}<Icon name="right" size={14} stroke={1.8} /></Link>
              {collectionGroups.map((g) => (
                <div key={g.key} className="mega-col">
                  <span className="mega-title">{g.title}</span>
                  {g.items.map((it) => <Link key={it.href} href={it.href} className="mega-item" onClick={hidePanel}>{it.label}</Link>)}
                </div>
              ))}
            </div>
          </div>
        )}

        {panel === 'about' && (
          <div id="mega-about" className="mega wide-only">
            <div className="wrap mega-in mega-about">
              <div className="mega-col">
                {aboutLinks.map((it) => <Link key={it.href} href={it.href} className="mega-item" onClick={hidePanel}>{it.label}</Link>)}
              </div>
              {brands.length > 0 && (
                <div className="mega-brands">
                  <span className="mega-brands-label">{h.otherBrands}</span>
                  {brands.map((b) => <BrandAnchor key={b.url} b={b} className="mega-brand" newTabLabel={h.newTab} />)}
                </div>
              )}
            </div>
          </div>
        )}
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
              <DrawerSection id="drawer-products" label={h.products} open={acc === 'products'} onToggle={() => toggleAcc('products')}>
                <Link href="/san-pham" className="drawer-sublink drawer-sublink-all" onClick={close}>
                  <span>{t.common.allProducts}</span><Icon name="right" size={14} stroke={1.8} />
                </Link>
                {products.map((g, gi) => (
                  <DrawerSection key={g.href} id={`drawer-group-${gi}`} label={g.title} level={2} open={sub === g.href} onToggle={() => toggleSub(g.href)}>
                    <Link href={g.href} className="drawer-cat drawer-cat-all" onClick={close}>{h.allIn(g.title)}</Link>
                    {g.items.map((it) => <Link key={it.href} href={it.href} className="drawer-cat" onClick={close}>{it.label}</Link>)}
                  </DrawerSection>
                ))}
                <div className="drawer-shortcuts">
                  {shortcuts.map((it) => <Link key={it.href} href={it.href} className="drawer-cat" onClick={close}>{it.label}</Link>)}
                </div>
              </DrawerSection>

              {ROOMS.length > 0 && (
                <DrawerSection id="drawer-rooms" label={h.byRoom} open={acc === 'rooms'} onToggle={() => toggleAcc('rooms')}>
                  <div className="drawer-rooms">
                    {ROOMS.map((c) => (
                      <Link key={c.href} href={c.href} className="drawer-room card" onClick={close}>
                        <span className="drawer-room-img"><Image src={c.img} alt="" fill sizes="148px" unoptimized={isRemote(c.img)} /></span>
                        <span className="drawer-room-text">{c.title}{c.note && <span className="drawer-room-note">{c.note}</span>}</span>
                      </Link>
                    ))}
                  </div>
                </DrawerSection>
              )}

              <DrawerSection id="drawer-collections" label={h.collections} open={acc === 'collections'} onToggle={() => toggleAcc('collections')}>
                <Link href="/bo-suu-tap" className="drawer-sublink drawer-sublink-all" onClick={close}>
                  <span>{h.allCollections}</span><Icon name="right" size={14} stroke={1.8} />
                </Link>
                {collectionGroups.map((g) => (
                  <DrawerSection key={g.key} id={`drawer-col-${g.key}`} label={g.title} level={2} open={sub === g.key} onToggle={() => toggleSub(g.key)}>
                    {g.items.map((it) => <Link key={it.href} href={it.href} className="drawer-cat" onClick={close}>{it.label}</Link>)}
                  </DrawerSection>
                ))}
              </DrawerSection>

              {barItems.map((n) =>
                n.href === ABOUT_HREF ? (
                  <DrawerSection key={n.label} id="drawer-about" label={n.label} open={acc === 'about'} onToggle={() => toggleAcc('about')}>
                    {aboutLinks.map((it) => (
                      <Link key={it.href} href={it.href} className="drawer-sublink" onClick={close}>
                        <span>{it.label}</span><Icon name="right" size={14} stroke={1.8} />
                      </Link>
                    ))}
                    {brands.length > 0 && (
                      <>
                        <p className="drawer-label drawer-label-brands">{h.otherBrands}</p>
                        <div className="drawer-brands">
                          {brands.map((b) => <BrandAnchor key={b.url} b={b} className="drawer-brand" newTabLabel={h.newTab} onClick={close} />)}
                        </div>
                      </>
                    )}
                  </DrawerSection>
                ) : (
                  <Link key={n.label} href={n.href} className="drawer-link" onClick={close}>
                    <span>{n.label}</span><Icon name="right" size={16} stroke={1.8} />
                  </Link>
                ),
              )}
            </div>
            <div className="drawer-foot">
              <div className="drawer-card">
                <OpenStatus hours={hours} />
                <p className="small">{SITE_INFO.addressShort}</p>
                <div className="drawer-actions">
                  <button className="btn btn-primary btn-sm" onClick={() => { close(); booking.open(); }}>{h.bookVisit}</button>
                  <a className="icon-btn bordered" href={SITE_INFO.directions} target="_blank" rel="noopener" aria-label={h.directions}><Icon name="pin" size={18} /></a>
                  <a className="icon-btn bordered" href={`tel:${SITE_INFO.phone}`} aria-label={h.call(SITE_INFO.phoneDisplay)}><Icon name="phone" size={18} /></a>
                </div>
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
