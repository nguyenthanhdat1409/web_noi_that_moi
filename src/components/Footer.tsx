import Image from 'next/image';
import Link from '@/components/i18n/Link';
import { FOOTER, HOURS_TEXT, SITE, type FooterData, type Site } from '@/data/site';
import type { Locale } from '@/lib/i18n/config';
import { getDict } from '@/lib/i18n/dict';
import Icon from './Icon';
import { hoursLines } from '@/lib/hours';

const SOCIAL_ICON: Record<string, string> = { facebook: 'fb', instagram: 'ig' };
const SOCIAL_TEXT: Record<string, string> = { zalo: 'Z', tiktok: 'TT', youtube: 'YT', pinterest: 'P' };

type Props = { site?: Site; hoursText?: string; footer?: FooterData; locale?: Locale };

export default function Footer({ site = SITE, hoursText = HOURS_TEXT, footer = FOOTER, locale = 'vi' }: Props) {
  const t = getDict(locale).footer;
  const year = new Date().getFullYear();
  const legal = footer.copyright
    ? footer.copyright.replace(/\{year\}/g, String(year))
    : `${site.company} · ${t.taxId} ${site.taxId} · © 2016 – ${year} ${site.name}`;
  return (
    <footer className="footer">
      <div className="wrap footer-grid">
        <div>
          <Image src="/images/logo.png" alt="Linh's Furniture" width={177} height={30} />
          <p className="footer-about">{footer.about}</p>
          <div className="social">
            {footer.social.map((l) => (
              <a key={`${l.platform}-${l.url}`} href={l.url} aria-label={l.label} className="icon-btn bordered">
                {SOCIAL_ICON[l.platform] ? <Icon name={SOCIAL_ICON[l.platform]} size={18} /> : <span aria-hidden="true">{SOCIAL_TEXT[l.platform] ?? l.platform.slice(0, 2).toUpperCase()}</span>}
              </a>
            ))}
          </div>
        </div>
        {footer.columns.map((c) => (
          <nav key={c.title} aria-label={c.ariaLabel ?? c.title}><p className="footer-h">{c.title}</p>{c.links.map((l) => <Link key={l.href} href={l.href}>{l.label}</Link>)}</nav>
        ))}
        <div>
          <p className="footer-h">{t.showroom}</p>
          <address>{site.address}<br />{hoursLines(hoursText).map((l) => <span key={l}>{l}<br /></span>)}<a href={`tel:${site.phone}`}><b>{site.phoneDisplay}</b></a> {t.callZalo}<br /><a href={`mailto:${site.email}`}>{site.email}</a></address>
          <a href={site.directions} target="_blank" rel="noopener" className="link-more">{t.directions}</a>
        </div>
      </div>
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
