import { getPayloadClient, mediaUrl } from '@/lib/cms';
import { reviewSource } from '@/lib/socialProof';
import type { Locale } from '@/lib/i18n/config';
import CmsImage from './CmsImage';
import styles from './CustomerReviews.module.css';

export default async function CustomerReviews({ locale, productId }: { locale: Locale; productId?: string }) {
  const payload = await getPayloadClient().catch(() => null);
  if (!payload) return null;
  const doc = await payload.findGlobal({ slug: 'reviews', locale, depth: 1, fallbackLocale: false, overrideAccess: true })
    .catch(() => null);
  const rows = doc?.entries?.filter(r => r.approved && r.quote && reviewSource(r.source) &&
    (!productId || r.products?.some(p => String(typeof p === 'object' ? p.id : p) === productId)));
  if (!rows?.length) return null;
  return <section className="wrap section">
    <h2 className="h2">{locale === 'vi' ? 'Khách hàng nói gì' : 'What our customers say'}</h2>
    <div className={styles.grid}>
      {rows.map(r => {
        const img = r.photoConsent && mediaUrl(r.photo, 'card');
        return <figure key={r.id ?? r.source}>
          {img && <div><CmsImage src={img} alt="" sizes="(max-width: 768px) 95vw, 420px" /></div>}
          <blockquote>{r.quote}</blockquote>
          <figcaption>{r.author} · <a href={r.source} rel="noopener noreferrer" target="_blank">Google Maps ↗</a></figcaption>
        </figure>;
      })}
    </div>
  </section>;
}
