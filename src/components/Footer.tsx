import Image from 'next/image';
import { BRAND_LINKS, FOOTER, HOURS_TEXT, SITE, type BrandLink, type FooterData, type Site } from '@/data/site';
import type { Locale } from '@/lib/i18n/config';
import { getDict } from '@/lib/i18n/dict';
import Icon from './Icon';
import { compactHours } from '@/lib/hours';
import FooterNav from './FooterNav';

const SOCIAL_ICON: Record<string, string> = { facebook: 'fb', instagram: 'ig', zalo: 'zalo' };
const SOCIAL_TEXT: Record<string, string> = { tiktok: 'TT', youtube: 'YT', pinterest: 'P' };

type Props = { site?: Site; hoursText?: string; footer?: FooterData; locale?: Locale; brands?: BrandLink[] };

export default function Footer({ site = SITE, hoursText = HOURS_TEXT, footer = FOOTER, locale = 'vi', brands = BRAND_LINKS }: Props) {
  const t = getDict(locale).footer;
  const year = new Date().getFullYear();
  const legal = footer.copyright
    ? footer.copyright.replace(/\{year\}/g, String(year))
    : `${site.company} · ${t.taxId} ${site.taxId} · © ${year} ${site.name}`;
  const hours = compactHours(hoursText);
  return (
    <footer className="footer">
      <div className="wrap footer-grid">
        <div className="footer-brand">
          <Image src="/images/logo.png" alt="Linh's Furniture" width={177} height={30} />
          <p className="footer-about">{footer.about}{site.foundingYear && ` · ${locale === 'en' ? 'Since' : 'Từ'} ${site.foundingYear}`}</p>
          <div className="social">
            {footer.social.map((l) => (
              <a key={`${l.platform}-${l.url}`} href={l.url} aria-label={l.label} className="icon-btn bordered" target="_blank" rel="noopener">
                {SOCIAL_ICON[l.platform] ? <Icon name={SOCIAL_ICON[l.platform]} size={18} /> : <span aria-hidden="true">{SOCIAL_TEXT[l.platform] ?? l.platform.slice(0, 2).toUpperCase()}</span>}
              </a>
            ))}
          </div>
        </div>
        {/* Showroom: điện thoại nằm ngay dưới thương hiệu, luôn mở; máy tính là cột cuối (CSS order). */}
        <div className="footer-showroom">
          <p className="footer-h">{t.showroom}</p>
          <dl className="footer-info">
            <div><dt>{t.address}</dt><dd className="footer-addr">{site.address}</dd></div>
            <div><dt>{t.hours}</dt><dd>{hours}</dd></div>
            <div className="footer-contact">
              <dt>{t.contact}</dt>
              <dd>
                <a href={`tel:${site.phone}`} className="footer-tel"><b>{site.phoneDisplay}</b></a> <span className="footer-tel-note">{t.callZalo}</span><br />
                <a href={`mailto:${site.email}`} className="footer-mail">{site.email}</a>
              </dd>
            </div>
          </dl>
          <a href={site.directions} target="_blank" rel="noopener" className="link-more footer-dir">{t.directions}</a>
          {/* Điện thoại: hai nút cạnh nhau [Gọi] [Chỉ đường] */}
          <div className="footer-btns">
            <a href={`tel:${site.phone}`} className="btn btn-ghost"><Icon name="phone" size={18} /> {t.call}</a>
            <a href={site.directions} target="_blank" rel="noopener" className="btn btn-ghost"><Icon name="pin" size={18} /> {t.directionsShort}</a>
          </div>
        </div>
        <FooterNav columns={footer.columns.map((column, i) => i !== 1 ? column : {
          ...column,
          links: [...column.links.filter(l => l.href !== '/tra-cuu-don-hang'), { href: '/tra-cuu-don-hang', label: locale === 'en' ? 'Track your order' : 'Tra cứu đơn hàng' }],
        })} />
      </div>
      {brands.length > 0 && (
        <div className="wrap footer-brands">
          <span className="footer-brands-label">{t.otherBrands}</span>
          {brands.map((b) => (
            <a key={b.url} href={b.url} {...(b.newTab ? { target: '_blank', rel: 'noopener' } : {})}>{b.label} <span aria-hidden="true">↗</span></a>
          ))}
        </div>
      )}
      <div className="footer-legal">
        <div className="wrap footer-legal-in">
          <span>{legal}</span>
          {site.moitLogo && (
            site.moitUrl ? (
              <a href={site.moitUrl} target="_blank" rel="noopener" className="footer-moit" aria-label={t.registered}>
                <Image src={site.moitLogo} alt={t.registered} width={150} height={57} className="footer-moit-img" unoptimized={/^https?:\/\//.test(site.moitLogo)} />
              </a>
            ) : (
              <span className="footer-moit">
                <Image src={site.moitLogo} alt={t.registered} width={150} height={57} className="footer-moit-img" unoptimized={/^https?:\/\//.test(site.moitLogo)} />
              </span>
            )
          )}
        </div>
      </div>
    </footer>
  );
}
