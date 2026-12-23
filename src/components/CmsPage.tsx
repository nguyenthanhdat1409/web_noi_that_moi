// Server component: trang tĩnh từ collection "pages" (chính sách, giới thiệu...), dựng theo khối.
/* eslint-disable @typescript-eslint/no-explicit-any */
import type { Metadata } from 'next';
import Link from '@/components/i18n/Link';
import { isDraftPreview } from '@/lib/draftPreview';
import { notFound } from 'next/navigation';
import { getPageDoc, getPolicyDoc } from '@/lib/catalog';
import { getLatestPosts, getSiteData, mapHomepage, mediaUrl } from '@/lib/cms';
import { INTL_LOCALE, type Locale } from '@/lib/i18n/config';
import { getDict } from '@/lib/i18n/dict';
import { pageMetadata } from '@/lib/i18n/page';
import { warrantyContent, warrantyText } from '@/lib/warranty';
import RichText from './RichText';
import SectionRenderer from './SectionRenderer';

const HOME_BLOCKS = new Set(['hero', 'featuredCollections', 'styles', 'spaces', 'featuredProducts', 'journal', 'brandStory']);

type PageRef = { slugsKey: string } | { policy: string };
const isWarranty = (ref: PageRef, policyType: unknown) =>
  policyType === 'warranty' || ('policy' in ref && ref.policy === 'bao-hanh');

const loadDoc = (ref: PageRef, draft: boolean, locale: Locale) =>
  'policy' in ref ? getPolicyDoc(ref.policy, draft, locale) : getPageDoc(ref.slugsKey, draft, locale);

export async function cmsPageMetadata(ref: PageRef, viPath: string, locale: Locale): Promise<Metadata> {
  const draft = await isDraftPreview();
  const doc = await loadDoc(ref, draft, locale);
  if (!doc) return { title: getDict(locale).page.notFound, robots: { index: false } };
  const months = isWarranty(ref, doc.policyType) ? (await getSiteData(locale)).site.warrantyMonths : null;
  const title = warrantyText(doc.seo?.title || doc.title || getDict(locale).page.notFound, months);
  const description = warrantyText(doc.seo?.description || '', months) || undefined;
  const image = mediaUrl(doc.seo?.image, 'large');
  return pageMetadata(locale, viPath, { title, ...(description ? { description } : {}), ...(image ? { images: [image] } : {}) });
}

export default async function CmsPage({ page, crumb, locale }: { page: PageRef; crumb?: { label: string; href: string }; locale: Locale }) {
  const draft = await isDraftPreview();
  const doc = await loadDoc(page, draft, locale);
  if (!doc) notFound();
  if (locale === 'en' && !doc.title) return <section className="wrap section"><h1 className="h2">English translation coming soon</h1></section>;
  const t = getDict(locale);
  const { site } = await getSiteData(locale);
  const months = isWarranty(page, doc.policyType) ? site.warrantyMonths : null;
  const blocks: any[] = Array.isArray(doc.layout) ? doc.layout : [];
  const needsPosts = blocks.some((b) => b?.blockType === 'journal');
  const latestPosts = needsPosts ? await getLatestPosts(3, draft, locale) : [];
  const isPolicy = doc.pageType === 'policy';
  const updated = typeof doc.updatedAt === 'string' ? new Date(doc.updatedAt) : null;

  return (
    <>
      <header className="wrap page-head">
        <nav className="crumbs small" aria-label={t.common.breadcrumb}>
          <Link href="/">{t.common.home}</Link>
          {crumb && <> / <span className="muted">{crumb.label}</span></>}
        </nav>
        {isPolicy && <p className="kicker accent">{t.page.policy}</p>}
        <h1 className="h2">{warrantyText(doc.title, months)}</h1>
        {isPolicy && updated && !Number.isNaN(updated.getTime()) && (
          <p className="muted small">{t.page.updated} {updated.toLocaleDateString(INTL_LOCALE[locale], { timeZone: 'Asia/Ho_Chi_Minh' })}</p>
        )}
      </header>
      <div className="page-blocks">
        {blocks.map((b, i) => {
          if (b?.blockType === 'richText') {
            return (
              <div key={b.id ?? i} className={`wrap page-rt${b.width === 'wide' ? ' wide' : ''}`}>
                <RichText data={warrantyContent(b.content, months)} />
              </div>
            );
          }
          if (HOME_BLOCKS.has(b?.blockType)) {
            const [section] = mapHomepage({ layout: [b] }, { site, latestPosts });
            return section ? <SectionRenderer key={b.id ?? i} section={section} /> : null;
          }
          return null;
        })}
        {!blocks.length && <div className="wrap page-rt"><p className="muted">{t.common.contentUpdating}</p></div>}
      </div>
    </>
  );
}
