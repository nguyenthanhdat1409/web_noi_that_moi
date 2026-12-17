import type { Metadata } from 'next';
import { draftMode } from 'next/headers';
import SectionRenderer from '@/components/SectionRenderer';
import HomeFaq from '@/components/home/HomeFaq';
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
  const { isEnabled: draft } = await draftMode();
  // seo.* là field localized: bản EN trống → Payload trả bản tiếng Việt (fallback).
  const seo = (await getHomepage({ draft, locale }))?.seo as { title?: string | null; description?: string | null; image?: unknown } | undefined;
  const image = mediaUrl(seo?.image, 'large');
  return pageMetadata(locale, '/', {
    ...(seo?.title ? { title: { absolute: seo.title } } : {}),
    ...(seo?.description ? { description: seo.description } : {}),
    ...(image ? { images: [image] } : {}),
  });
}

const FAQ: Record<Locale, { q: string; a: string }[]> = {
  vi: [
    { q: "Showroom Linh's Furniture ở đâu?", a: 'Showroom tại 67 Xuân Thuỷ, Phường An Khánh, TP.HCM. Mở cửa Thứ 2 – Thứ 7: 9:00–19:00, Chủ nhật: 9:00–18:00.' },
    { q: "Linh's Furniture có nhận đặt làm nội thất theo kích thước không?", a: 'Có – chúng tôi nhận đặt làm giường, tủ, bàn ăn, bàn thờ theo kích thước và màu gỗ theo yêu cầu. Thời gian sản xuất thông thường 3–5 tuần.' },
    { q: "Nội thất tại Linh's Furniture dùng loại gỗ gì?", a: 'Chúng tôi sử dụng gỗ tự nhiên (gỗ gõ đỏ, căm xe, hương, óc chó tùy dòng sản phẩm) và ghi rõ chủng loại gỗ trên từng sản phẩm. Không dùng gỗ công nghiệp cho dòng chính.' },
    { q: 'Có giao hàng và lắp đặt tại nhà không?', a: 'Có – miễn phí giao hàng và lắp đặt trong nội khu Quận 2 và Thủ Đức. Các quận khác trong TP.HCM có phí vận chuyển tùy khoảng cách.' },
    { q: 'Nội thất phong cách Đông Dương có phù hợp với căn hộ hiện đại không?', a: "Phù hợp – các sản phẩm của Linh's Furniture được thiết kế với tỉ lệ vừa vặn căn hộ từ 60–150m², đường chạm tiết chế, kích thước tùy chỉnh nên dễ phối với không gian đương đại." },
  ],
  en: [
    { q: "Where is Linh's Furniture showroom?", a: 'Our showroom is at 67 Xuan Thuy, An Khanh Ward, Ho Chi Minh City. Open Monday – Saturday 9:00–19:00, Sunday 9:00–18:00.' },
    { q: "Does Linh's Furniture make furniture to custom sizes?", a: 'Yes – we make beds, cabinets, dining tables and altars to your measurements and preferred wood colour. Production usually takes 3–5 weeks.' },
    { q: "What wood does Linh's Furniture use?", a: 'We use solid wood (red padauk, Burmese ironwood, rosewood or walnut depending on the line) and label the species on every product. Our main lines do not use engineered wood.' },
    { q: 'Do you deliver and assemble at home?', a: 'Yes – delivery and assembly are free within District 2 and Thu Duc. Other districts of Ho Chi Minh City are charged by distance.' },
    { q: 'Does Indochine-style furniture suit modern apartments?', a: "Yes – Linh's Furniture pieces are proportioned for 60–150 m² apartments, with restrained carving and custom sizes, so they blend easily with contemporary interiors." },
  ],
};

const faqSchema = (locale: Locale) => ({
  '@context': 'https://schema.org',
  '@type': 'FAQPage',
  inLanguage: locale,
  mainEntity: FAQ[locale].map(({ q, a }) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })),
});

export default async function HomePage({ params }: LangProps) {
  const locale = await localeOf(params);
  const { isEnabled: draft } = await draftMode();
  // CMS trống / lỗi → HOME_SECTIONS_DEFAULT. "Sản phẩm mới", "Chọn theo phòng", dải Bộ sưu tập + Phong cách: src/lib/home.ts.
  const [sections, siteData, menu] = await Promise.all([getHomeView({ draft, locale }), getSiteData(locale), getHeaderMenu(locale)]);
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema(locale)) }} />
      {sections.map((s, i) => <SectionRenderer key={`${s.type}-${i}`} section={s} />)}
      <RecentlyViewed limit={4} variant="home" />
      {/* Figma Hi-fi 17/12: sau "Đã xem gần đây" là "Ghé showroom" rồi "Câu hỏi thường gặp". Ảnh showroom dùng chung với mega menu "Về chúng tôi". */}
      <HomeShowroom data={siteData} img={menu.about.showroom.img} locale={locale} />
      <HomeFaq items={FAQ[locale]} locale={locale} />
    </>
  );
}
