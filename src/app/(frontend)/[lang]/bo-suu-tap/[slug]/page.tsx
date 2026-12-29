import type { Metadata } from 'next';
import { isDraftPreview } from '@/lib/draftPreview';
import { notFound } from 'next/navigation';
import CmsImage from '@/components/CmsImage';
import Link from '@/components/i18n/Link';
import ProductCell from '@/components/ProductCard';
import RichText from '@/components/RichText';
import { slug as toSlug } from '@/data/site';
import { getCollectionPage } from '@/lib/catalog/collections';
import { asLocale } from '@/lib/i18n/config';
import { pageMetadata } from '@/lib/i18n/page';

// Một bộ sưu tập / dòng thiết kế (vd. /bo-suu-tap/phan-nan): mô tả + sản phẩm admin chọn trong CMS.
export const revalidate = 60;
export function generateStaticParams() {
  return [];
}

type Props = { params: Promise<{ lang: string; slug: string }> };

const COPY = {
  vi: { home: 'Trang chủ', collections: 'Bộ sưu tập', empty: 'Các mẫu của bộ sưu tập đang được cập nhật. Ghé showroom 67 Xuân Thuỷ, Phường An Khánh, TP.HCM để xem trực tiếp.' },
  en: { home: 'Home', collections: 'Collections', empty: 'Pieces in this collection are being updated. Visit our showroom at 67 Xuan Thuy, An Khanh Ward, Ho Chi Minh City to see them in person.' },
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { lang, slug } = await params;
  const locale = asLocale(lang);
  const col = await getCollectionPage(toSlug(decodeURIComponent(slug)), locale);
  if (!col) return {};
  const title = (col.seo?.title as string) || `${col.title} – ${COPY[locale].collections}`;
  const description = (col.seo?.description as string) || col.lead || col.kicker || col.title;
  return pageMetadata(locale, `/bo-suu-tap/${col.slug}`, { title, description, ...(col.img ? { images: [col.img] } : {}) });
}

export default async function CollectionPage({ params }: Props) {
  const { lang, slug } = await params;
  const locale = asLocale(lang);
  const c = COPY[locale];
  const draft = await isDraftPreview();
  const col = await getCollectionPage(toSlug(decodeURIComponent(slug)), locale, draft);
  if (!col) notFound();

  return (
    <section className="wrap section plist" style={{ minHeight: '60vh' }}>
      <nav className="crumbs small" aria-label="Breadcrumb">
        <Link href="/">{c.home}</Link> / <Link href="/bo-suu-tap">{c.collections}</Link>
      </nav>
      <p className="kicker accent">{col.kicker || c.collections}</p>
      <h1 className="h2">{col.title}</h1>
      {col.img && <div className="bst-cover"><CmsImage src={col.img} alt={col.alt} sizes="(max-width: 1280px) 100vw, 1280px" priority /></div>}
      {typeof col.description === 'string' ? (
        <p className="plist-intro">{col.description}</p>
      ) : <RichText data={col.description} className="plist-intro" />}
      {col.products.length ? (
        <div className="pgrid" style={{ marginTop: 24 }}>
          {col.products.map((p, i) => <ProductCell key={p.id} p={p} priority={i < 4} />)}
        </div>
      ) : (
        <p className="muted" style={{ marginTop: 12 }}>{c.empty}</p>
      )}
    </section>
  );
}
