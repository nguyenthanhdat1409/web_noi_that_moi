'use client';
import Image from 'next/image';
import Link from '@/components/i18n/Link';
import { useEffect, useState } from 'react';
import LanguageSwitcher from './i18n/LanguageSwitcher';
import { useT } from './i18n/LocaleProvider';
import SearchBox from './search/SearchBox';
import { WishlistButton } from './wishlist/WishlistButton';
import { BRAND_LINKS, HOURS, MEGA, NAV, SITE, type BrandLink, type Hours, type MegaGroup, type MegaItem, type NavItem, type Site } from '@/data/site';
import { useBooking } from './Booking';
import Icon from './Icon';
import { CartButton } from './cart/MiniCart';
import OpenStatus from './OpenStatus';

const megaItem = (it: MegaItem, groupHref: string) => (typeof it === 'string' ? { label: it, href: groupHref } : { label: it.label, href: it.href || groupHref });
/** Ảnh tuyệt đối (CDN/S3) không qua tối ưu ảnh của Next để khỏi cần cấu hình remotePatterns. */
const isRemote = (src: string) => /^https?:\/\//.test(src);

type Props = { nav?: NavItem[]; mega?: MegaGroup[]; brands?: BrandLink[]; site?: Site; hours?: Hours };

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

export default function Header({ nav: NAV_ITEMS = NAV, mega: MEGA_GROUPS = MEGA, brands = BRAND_LINKS, site: SITE_INFO = SITE, hours = HOURS }: Props) {
  const [mega, setMega] = useState(false);
  const [drawer, setDrawer] = useState(false);
  // Menu điện thoại: mục "Sản phẩm" xổ xuống → nhóm phòng → danh mục con (bug sheet #7).
  const [prodOpen, setProdOpen] = useState(false);
  const [openGroup, setOpenGroup] = useState<number | null>(null);
  const booking = useBooking();
  const t = useT();
  const h = t.header;

  useEffect(() => {
    document.body.style.overflow = drawer ? 'hidden' : '';
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') { setDrawer(false); setMega(false); } };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [drawer]);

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

      <header className="header" onMouseLeave={() => setMega(false)}>
        <div className="wrap header-in">
          <button className="icon-btn narrow-only" aria-label={h.openMenu} onClick={() => setDrawer(true)}><Icon name="menu" size={22} stroke={1.7} /></button>
          <Link href="/" aria-label={h.homeAria} className="logo">
            <Image src="/images/logo.png" alt="Linh's Furniture" width={177} height={30} priority />
          </Link>
          <nav aria-label={h.mainMenu} className="nav wide-only">
            <button className="nav-link" aria-expanded={mega} onMouseEnter={() => setMega(true)} onClick={() => setMega(!mega)}>
              {h.products} <Icon name="down" size={12} stroke={2} />
            </button>
            {NAV_ITEMS.map((n) => <Link key={n.label} href={n.href} className="nav-link">{n.label}</Link>)}
          </nav>
          <div className="header-actions">
            <SearchBox />
            <LanguageSwitcher className="icon-btn desk-only lang" />
            <WishlistButton />
            <CartButton />
          </div>
        </div>
        {mega && (
          <div className="mega wide-only">
            <div className="wrap mega-in">
              {MEGA_GROUPS.map((c) => (
                <div key={c.title} className="mega-col">
                  <Link href={c.href} className="mega-thumb card"><Image src={c.img} alt="" fill sizes="180px" unoptimized={isRemote(c.img)} /></Link>
                  <Link href={c.href} className="mega-title">{c.title}</Link>
                  {c.items.map((raw, i) => { const it = megaItem(raw, c.href); return <Link key={`${it.label}-${i}`} href={it.href} className="mega-item">{it.label}</Link>; })}
                </div>
              ))}
              <Link href="/lien-he" className="mega-promo card">
                <Image src="/images/hero.webp" alt="" fill sizes="320px" />
                <span className="mega-promo-text">
                  <span className="kicker light">{h.visitShowroom}</span>
                  <span className="mega-promo-title">{h.promoTitle}</span>
                  <span className="underline">{h.promoLink}</span>
                </span>
              </Link>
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
          <button className="drawer-backdrop" aria-label={h.closeMenu} onClick={() => setDrawer(false)} />
          <nav className="drawer" aria-label={h.menu}>
            <div className="drawer-head">
              <Image src="/images/logo.png" alt="Linh's Furniture" width={141} height={24} />
              <button className="icon-btn" aria-label={h.closeMenu} onClick={() => setDrawer(false)}><Icon name="close" stroke={1.8} /></button>
            </div>
            <SearchBox variant="drawer" onNavigate={() => setDrawer(false)} />
            <p className="drawer-label">{h.shopByRoom}</p>
            <div className="drawer-rooms">
              {MEGA_GROUPS.map((c) => (
                <Link key={c.title} href={c.href} className="drawer-room card" onClick={() => setDrawer(false)}>
                  <span className="drawer-room-img"><Image src={c.img} alt="" fill sizes="148px" unoptimized={isRemote(c.img)} /></span>{c.title}
                </Link>
              ))}
            </div>
            {brands.length > 0 && (
              <>
                <p className="drawer-label drawer-label-brands">{h.otherBrands}</p>
                <div className="drawer-brands">
                  {brands.map((b) => <BrandAnchor key={b.url} b={b} className="drawer-brand" newTabLabel={h.newTab} onClick={() => setDrawer(false)} />)}
                </div>
              </>
            )}
            <div className="drawer-links">
              <div className="drawer-acc">
                <button type="button" className="drawer-link drawer-acc-btn" aria-expanded={prodOpen} aria-controls="drawer-products" onClick={() => setProdOpen((o) => !o)}>
                  <span>{h.products}</span><Icon name="down" size={16} stroke={1.8} />
                </button>
                {prodOpen && (
                  <div id="drawer-products" className="drawer-acc-panel">
                    <Link href="/san-pham" className="drawer-sublink drawer-sublink-all" onClick={() => setDrawer(false)}>
                      <span>{t.common.allProducts}</span><Icon name="right" size={14} stroke={1.8} />
                    </Link>
                    {MEGA_GROUPS.map((c, gi) => {
                      const open = openGroup === gi;
                      return (
                        <div key={c.title} className="drawer-group">
                          <button type="button" className="drawer-sublink drawer-group-btn" aria-expanded={open} aria-controls={`drawer-group-${gi}`} onClick={() => setOpenGroup(open ? null : gi)}>
                            <span>{c.title}</span><Icon name="down" size={14} stroke={1.8} />
                          </button>
                          {open && (
                            <div id={`drawer-group-${gi}`} className="drawer-group-items">
                              <Link href={c.href} className="drawer-cat drawer-cat-all" onClick={() => setDrawer(false)}>{h.allIn(c.title)}</Link>
                              {c.items.map((raw, i) => {
                                const it = megaItem(raw, c.href);
                                return <Link key={`${it.label}-${i}`} href={it.href} className="drawer-cat" onClick={() => setDrawer(false)}>{it.label}</Link>;
                              })}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
              {NAV_ITEMS.map((n) => (
                <Link key={n.label} href={n.href} className="drawer-link" onClick={() => setDrawer(false)}>
                  <span>{n.label}</span><Icon name="right" size={16} stroke={1.8} />
                </Link>
              ))}
            </div>
            <div className="drawer-foot">
              <div className="drawer-card">
                <OpenStatus hours={hours} />
                <p className="small">{SITE_INFO.addressShort}</p>
                <div className="drawer-actions">
                  <button className="btn btn-primary btn-sm" onClick={() => { setDrawer(false); booking.open(); }}>{h.bookVisit}</button>
                  <a className="icon-btn bordered" href={SITE_INFO.directions} target="_blank" rel="noopener" aria-label={h.directions}><Icon name="pin" size={18} /></a>
                  <a className="icon-btn bordered" href={`tel:${SITE_INFO.phone}`} aria-label={h.call(SITE_INFO.phoneDisplay)}><Icon name="phone" size={18} /></a>
                </div>
              </div>
              <div className="drawer-foot-links">
                <Link href="/yeu-thich" className="drawer-en" onClick={() => setDrawer(false)}>{h.wishlist}</Link>
                <LanguageSwitcher className="drawer-en" long onSwitch={() => setDrawer(false)} />
              </div>
            </div>
          </nav>
        </div>
      )}
    </>
  );
}
