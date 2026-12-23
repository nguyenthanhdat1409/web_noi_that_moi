import type { Metadata } from 'next';
import Link from '@/components/i18n/Link';
import { isDraftPreview } from '@/lib/draftPreview';
import { notFound } from 'next/navigation';
import BookingButton from '@/components/BookingButton';
import CmsImage from '@/components/CmsImage';
import { PostCardItem } from '@/components/PostCard';
import ProductCell from '@/components/ProductCard';
import RichText from '@/components/RichText';
import { getPostPage } from '@/lib/catalog';
import { getSiteData } from '@/lib/cms';
import { asLocale } from '@/lib/i18n/config';
import { getDict } from '@/lib/i18n/dict';
import { formatDate } from '@/lib/i18n/format';
import { pageMetadata } from '@/lib/i18n/page';
import { localizePath } from '@/lib/i18n/routing';

// ISR 60 giây; draft mode (xem trước) render động.
export const revalidate = 60;
// Mảng rỗng = không build sẵn lúc deploy, nhưng mỗi đường dẫn được render lần đầu rồi CACHE (ISR)
// thay vì render lại + truy vấn DB ở MỌI lượt xem (thiếu hàm này Next coi route là dynamic).
export function generateStaticParams() {
  return [];
}

const missingTranslation = 'This article is not yet available in English.';

type Props = { params: Promise<{ lang: string; slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { lang, slug } = await params;
  const locale = asLocale(lang);
  const draft = await isDraftPreview();
  const data = await getPostPage(slug, draft, locale);
  if (!data) return { title: getDict(locale).post.notFound, robots: { index: false } };
  if (data.translationMissing) return { title: missingTranslation, robots: { index: false } };
  const title = data.seo.title || data.post.title;
  const description = data.seo.description || data.post.desc || undefined;
  return pageMetadata(locale, `/cam-hung/${slug}`, {
    title,
    ...(description ? { description } : {}),
    type: 'article',
    ...(data.seo.image ? { images: [data.seo.image] } : {}),
    ...(data.post.date ? { publishedTime: data.post.date } : {}),
  });
}

export default async function PostPage({ params }: Props) {
  const { lang, slug } = await params;
  const locale = asLocale(lang);
  const t = getDict(locale);
  const draft = await isDraftPreview();
  const [data, { site }] = await Promise.all([getPostPage(slug, draft, locale), getSiteData(locale)]);
  if (!data) notFound();
  if (data.translationMissing) {
    return (
      <header className="wrap page-head">
        <h1 className="h2">{missingTranslation}</h1>
        <Link href="/cam-hung" className="link-more">{t.post.allPosts}</Link>
      </header>
    );
  }
  const { post, content, related, more } = data;

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'BlogPosting',
    headline: post.title,
    ...(post.desc ? { description: post.desc } : {}),
    ...(post.img ? { image: /^https?:/.test(post.img) ? post.img : `${site.url}${post.img}` } : {}),
    ...(post.date ? { datePublished: post.date } : {}),
    inLanguage: locale,
    mainEntityOfPage: `${site.url}${localizePath(`/cam-hung/${slug}`, locale)}`,
    publisher: { '@type': 'Organization', name: site.name, logo: { '@type': 'ImageObject', url: `${site.url}/images/logo.png` } },
    ...(data.author ? { author: { '@type': 'Person', name: data.author } } : { author: { '@type': 'Organization', name: site.name } }),
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <article className="post">
        <header className="wrap post-head">
          <nav className="crumbs small" aria-label={t.common.breadcrumb}>
            <Link href="/">{t.common.home}</Link> / <Link href="/cam-hung">{t.post.inspiration}</Link>
          </nav>
          <p className="kicker accent">
            {post.cat}
            {post.date && <span className="ch-date"> · {formatDate(post.date, locale)}</span>}
          </p>
          <h1 className="h2 post-title">{post.title}</h1>
          {post.desc && <p className="lead post-lead">{post.desc}</p>}
        </header>

        {post.img && (
          <div className="wrap">
            <div className={`post-cover${post.cutout ? ' cutout' : ''}`}>
              <CmsImage src={post.img} alt={post.alt} sizes="(max-width: 1280px) 100vw, 1216px" priority />
            </div>
          </div>
        )}

        <div className="wrap">
          <div className="post-body">
            {content ? <RichText data={content} /> : <p className="muted">{t.common.contentUpdating}</p>}
            <div className="post-cta">
              <p className="small muted">{t.post.wantToSee}</p>
              <BookingButton className="btn btn-primary btn-square">{t.header.bookVisit}</BookingButton>
            </div>
          </div>
        </div>
      </article>

      {related.length > 0 && (
        <section className="wrap section">
          <div className="section-head split">
            <h2 className="h2">{t.post.productsInPost}</h2>
            <Link href="/san-pham" className="link-more">{t.common.allProducts}</Link>
          </div>
          <div className="pgrid">
            {related.map((p) => <ProductCell key={p.id} p={p} />)}
          </div>
        </section>
      )}

      {more.length > 0 && (
        <section className="wrap section post-more">
          <div className="section-head split">
            <h2 className="h2">{t.post.morePosts}</h2>
            <Link href="/cam-hung" className="link-more">{t.post.allPosts}</Link>
          </div>
          <div className="ch-grid">
            {more.map((a) => <PostCardItem key={a.href} article={a} />)}
          </div>
        </section>
      )}
    </>
  );
}
