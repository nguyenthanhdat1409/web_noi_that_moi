import type { Metadata } from 'next';
import { draftMode } from 'next/headers';
import { notFound } from 'next/navigation';
import CmsImage from '@/components/CmsImage';
import Link from '@/components/i18n/Link';
import ProductCell from '@/components/ProductCard';
import RichText from '@/components/RichText';
import { slug as toSlug } from '@/data/site';
import { getCollectionPage } from '@/lib/catalog/collections';
import { asLocale } from '@/lib/i18n/config';
import { pageMetadata } from '@/lib/i18n/page';

// Một bộ sưu tập / dòng thiết kế (vd. /bo-suu-tap/phan-nan): mô tả + sản phẩm admin chọn trong CMS,
// rồi các bộ sưu tập con (STT 143) hiện như bài viết: ảnh bìa, tên, nội dung, sản phẩm đã chọn.
export const revalidate = 60;
export function generateStaticParams() {
  return [];
}

type Props = { params: Promise<{ lang: string; slug: string }> };

const COPY = {
  vi: { home: 'Trang chủ', collections: 'Bộ sưu tập', open: 'Xem bộ sưu tập', empty: 'Các mẫu của bộ sưu tập đang được cập nhật. Ghé showroom 67 Xuân Thuỷ, Phường An Khánh, TP.HCM để xem trực tiếp.' },
  en: { home: 'Home', collections: 'Collections', open: 'View collection', empty: 'Pieces in this collection are being updated. Visit our showroom at 67 Xuan Thuy, An Khanh Ward, Ho Chi Minh City to see them in person.' },
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { lang, slug } = await params;
  const locale = asLocale(lang);
  const col = await getCollectionPage(toSlug(decodeURIComponent(slug)), locale);
  if (!col) return {};
  const title = (col.seo?.title as string) || `${col.title} – ${COPY[locale].collections}`;
  const description = (col.seo?.description as string) || col.kicker || col.title;
  return pageMetadata(locale, `/bo-suu-tap/${col.slug}`, { title, description, ...(col.img ? { images: [col.img] } : {}) });
}

export default async function CollectionPage({ params }: Props) {
  const { lang, slug } = await params;
  const locale = asLocale(lang);
  const c = COPY[locale];
  const { isEnabled: draft } = await draftMode();
  const col = await getCollectionPage(toSlug(decodeURIComponent(slug)), locale, draft);
  if (!col) notFound();

  return (
    <section className="wrap section plist" style={{ minHeight: '60vh' }}>
      <nav className="crumbs small" aria-label="Breadcrumb">
        <Link href="/">{c.home}</Link> / <Link href="/bo-suu-tap">{c.collections}</Link>
        {col.parent && (
          <>
            {' '}/ <Link href={`/bo-suu-tap/${col.parent.slug}`}>{col.parent.title}</Link>
          </>
        )}
      </nav>
      <p className="kicker accent">{col.kicker || c.collections}</p>
      <h1 className="h2">{col.title}</h1>
      {col.img && (
        <div className="bst-card-img card" style={{ marginBlock: 24 }}>
          <CmsImage src={col.img} alt={col.alt} sizes="(max-width: 760px) 100vw, 1200px" />
        </div>
      )}
      <RichText data={col.description} className="plist-intro" />
      {col.products.length > 0 && (
        <div className="pgrid" style={{ marginTop: 24 }}>
          {col.products.map((p, i) => <ProductCell key={p.id} p={p} priority={i < 4} />)}
        </div>
      )}
      {col.children.map((child) => (
        <article key={child.slug} id={child.slug} style={{ marginTop: 56 }}>
          {child.img && (
            <Link href={`/bo-suu-tap/${child.slug}`} className="bst-card-img card" style={{ display: 'block', marginBottom: 16 }}>
              <CmsImage src={child.img} alt={child.alt} sizes="(max-width: 760px) 100vw, 1200px" />
            </Link>
          )}
          {child.kicker && <p className="kicker small">{child.kicker}</p>}
          <h2 className="bst-h">
            <Link href={`/bo-suu-tap/${child.slug}`}>{child.title}</Link>
          </h2>
          <RichText data={child.description} className="plist-intro" />
          {child.products.length > 0 && (
            <div className="pgrid" style={{ marginTop: 16 }}>
              {child.products.map((p) => <ProductCell key={p.id} p={p} />)}
            </div>
          )}
        </article>
      ))}
      {!col.description && !col.img && !col.products.length && !col.children.length && <p className="muted" style={{ marginTop: 12 }}>{c.empty}</p>}
    </section>
  );
}
