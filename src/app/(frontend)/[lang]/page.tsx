import CustomerReviews from '@/components/CustomerReviews';
import { homepageFaq } from '@/lib/socialProof';
import type { Metadata } from 'next';
import { isDraftPreview } from '@/lib/draftPreview';
import SectionRenderer from '@/components/SectionRenderer';
import HomeFaq from '@/components/home/HomeFaq';
import { RoomsGrid } from '@/components/HomeSections';
import { getRoomImages, mapShowroomImage } from '@/lib/cms';
import HomeShowroom from '@/components/home/HomeShowroom';
import RecentlyViewed from '@/components/recent/RecentlyViewed';
import { getHomepage, getSiteData, mediaUrl } from '@/lib/cms';
import { getHeaderMenu } from '@/lib/menu';
import { getHomeView } from '@/lib/home';
import type { Locale } from '@/lib/i18n/config';
import { localeOf, pageMetadata, type LangProps } from '@/lib/i18n/page';

// ISR 60 giây; khi bật draft mode (xem trước từ admin) Next tự render động mỗi request.
export const revalidate = 60;

export async function generateMetadata({ params }: LangProps): Promise<Metadata> {
  const locale = await localeOf(params);
  const draft = await isDraftPreview();
  // seo.* là field localized: bản EN trống → Payload trả bản tiếng Việt (fallback).
  const seo = (await getHomepage({ draft, locale }))?.seo as { title?: string | null; description?: string | null; image?: unknown } | undefined;
  const image = mediaUrl(seo?.image, 'large');
  return pageMetadata(locale, '/', {
    ...(seo?.title ? { title: { absolute: seo.title } } : {}),
    ...(seo?.description ? { description: seo.description } : {}),
    ...(image ? { images: [image] } : {}),
  });
}

const faqSchema = (locale: Locale, items: ReturnType<typeof homepageFaq>) => ({
  '@context': 'https://schema.org',
  '@type': 'FAQPage',
  inLanguage: locale,
  mainEntity: items.map(({ q, a }) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })),
});

export default async function HomePage({ params }: LangProps) {
  const locale = await localeOf(params);
  const draft = await isDraftPreview();
  // CMS trống / lỗi → HOME_SECTIONS_DEFAULT. "Sản phẩm mới", "Chọn theo phòng", dải Bộ sưu tập + Phong cách: src/lib/home.ts.
  const [sections, siteData, menu] = await Promise.all([getHomeView({ draft, locale }), getSiteData(locale), getHeaderMenu(locale)]);
  const [homepageImages, roomImages] = await Promise.all([getHomepage({ draft, locale }), getRoomImages(locale)]);
  const items = homepageFaq(homepageImages);
  return (
    <>
      {items.length > 0 && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema(locale, items)).replace(/</g, '\\u003c') }} />}
      {sections.map((s, i) => s.type === 'rooms'
        ? <RoomsGrid key={`rooms-${i}`} data={s.data} images={roomImages} />
        : <SectionRenderer key={`${s.type}-${i}`} section={s} />)}
      <RecentlyViewed limit={4} variant="home" />
      {/* Figma Hi-fi 17/12: sau "Đã xem gần đây" là "Ghé showroom" rồi "Câu hỏi thường gặp". */}
      <CustomerReviews locale={locale} />
      <HomeShowroom image={mapShowroomImage(homepageImages)} data={siteData} img={menu.about.showroom.img} locale={locale} />
      <HomeFaq items={items} locale={locale} />
    </>
  );
}
