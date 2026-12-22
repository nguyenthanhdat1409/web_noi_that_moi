import type { Metadata } from 'next';
import Link from '@/components/i18n/Link';
import { isDraftPreview } from '@/lib/draftPreview';
import PostGrid from '@/components/PostGrid';
import { getPostCards } from '@/lib/catalog';
import type { Locale } from '@/lib/i18n/config';
import { localeOf, pageMetadata, type LangProps } from '@/lib/i18n/page';

const COPY: Record<Locale, { metaTitle: string; description: string; ogDescription: string; kicker: string; title: string; lead: string; ctaAria: string; cta: string; visit: string; browse: string }> = {
  vi: {
    metaTitle: "Cảm hứng Nội thất Gỗ Đông Dương | Linh's Furniture",
    description: "Góc nhìn về cách bố trí, phối màu và chọn đồ gỗ cho căn nhà của bạn – từ phòng ngủ Đông Dương đến góc làm việc tại nhà, do đội ngũ Linh's Furniture tuyển chọn.",
    ogDescription: 'Bài viết về bố trí căn hộ, phối đồ gỗ, lựa màu tủ sơn và nhận biết phong cách Đông Dương thật sự.',
    kicker: 'Cảm hứng',
    title: 'Không gian sống',
    lead: 'Góc nhìn về cách bố trí, phối màu và chọn đồ gỗ cho căn nhà của bạn.',
    ctaAria: 'Liên hệ tư vấn',
    cta: 'Có câu hỏi về nội thất cho căn nhà của bạn?',
    visit: 'Ghé showroom tư vấn',
    browse: 'Xem sản phẩm',
  },
  en: {
    metaTitle: "Indochine Solid-Wood Interior Inspiration | Linh's Furniture",
    description: "Ideas on layout, colour pairing and choosing wooden furniture for your home – from Indochine bedrooms to home offices, curated by the Linh's Furniture team.",
    ogDescription: 'Articles on apartment layouts, pairing wooden pieces, choosing painted cabinet colours and spotting true Indochine style.',
    kicker: 'Inspiration',
    title: 'Living spaces',
    lead: 'Ideas on layout, colour and choosing wooden furniture for your home.',
    ctaAria: 'Get advice',
    cta: 'Questions about furnishing your home?',
    visit: 'Visit the showroom for advice',
    browse: 'Browse products',
  },
};

export async function generateMetadata({ params }: LangProps): Promise<Metadata> {
  const locale = await localeOf(params);
  const c = COPY[locale];
  return pageMetadata(locale, '/cam-hung', { title: c.metaTitle, description: c.description, ogDescription: c.ogDescription });
}

// ISR 60 giây; draft mode (xem trước) render động.
export const revalidate = 60;

export default async function CamHungPage({ params }: LangProps) {
  const locale = await localeOf(params);
  const c = COPY[locale];
  const draft = await isDraftPreview();
  const { items } = await getPostCards(draft, locale);
  return (
    <>
      <header className="ch-header wrap">
        <p className="kicker">{c.kicker}</p>
        <h1 className="display ch-title">{c.title}</h1>
        <p className="lead ch-lead">{c.lead}</p>
      </header>

      <div className="ch-list">
        <PostGrid posts={items} />
      </div>

      <section className="ch-cta-band band section-band" aria-label={c.ctaAria}>
        <div className="wrap center-text">
          <h2 className="h2 ch-cta-heading">{c.cta}</h2>
          <div className="ch-cta-actions">
            <Link href="/lien-he" className="btn btn-primary">{c.visit}</Link>
            <Link href="/san-pham" className="btn btn-ghost">{c.browse}</Link>
          </div>
        </div>
      </section>
    </>
  );
}
