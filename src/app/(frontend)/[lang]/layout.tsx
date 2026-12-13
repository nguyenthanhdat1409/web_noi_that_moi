import type { Metadata, Viewport } from 'next';
import { Suspense } from 'react';
import { draftMode } from 'next/headers';
import { notFound } from 'next/navigation';
import { Be_Vietnam_Pro, Playfair_Display } from 'next/font/google';
import { BookingProvider } from '@/components/Booking';
import { CartProvider } from '@/components/cart/CartProvider';
import MiniCart from '@/components/cart/MiniCart';
import ContactFab from '@/components/ContactFab';
import CustomCursor from '@/components/CustomCursor';
import DraftBar from '@/components/DraftBar';
import Footer from '@/components/Footer';
import Header from '@/components/Header';
import RouteProgress from '@/components/RouteProgress';
import { LocaleProvider } from '@/components/i18n/LocaleProvider';
import SmoothScroll from '@/components/SmoothScroll';
import { SITE } from '@/data/site';
import { getFooterData, getNavigationData, getSiteData } from '@/lib/cms';
import { getHeaderMenu } from '@/lib/menu';
import { LOCALES, OG_LOCALE, isLocale, type Locale } from '@/lib/i18n/config';
import { getDict } from '@/lib/i18n/dict';
import { localeAlternates } from '@/lib/i18n/routing';
import { storeJsonLd } from '@/lib/jsonld';
import '../globals.css';

// Font tiêu đề không preload: 8 file (2 độ đậm × thường/nghiêng × 2 bộ chữ) preload cùng lúc tranh băng thông với ảnh hero (LCP).
// Tiêu đề hiện ngay bằng font dự phòng đã chỉnh cỡ (adjustFontFallback) rồi đổi sang Playfair → không nhảy bố cục.
const display = Playfair_Display({ subsets: ['latin', 'latin-ext', 'vietnamese'], weight: ['500', '600'], style: ['normal', 'italic'], variable: '--font-display', display: 'swap', preload: false });
// latin-ext: chứa đ, ơ, ư (U+0100–02BA) – thiếu thì phần chữ này tải font muộn, cả trang dàn lại (CLS ~0,2–0,4).
const body = Be_Vietnam_Pro({ subsets: ['latin', 'latin-ext', 'vietnamese'], weight: ['400', '500', '600'], variable: '--font-body', display: 'swap' });

// Hai ngôn ngữ được build tĩnh (ISR); giá trị khác (VD /xx/...) → 404 trong RootLayout.
// KHÔNG đặt dynamicParams = false ở đây: cấu hình này kế thừa xuống các route con ([slug] sản phẩm, bài viết...)
// và làm mọi trang chưa build sẵn trả 404.
export function generateStaticParams() {
  return LOCALES.map((lang) => ({ lang }));
}

type Props = { children: React.ReactNode; params: Promise<{ lang: string }> };

const META: Record<Locale, { title: string; description: string; ogTitle: string; ogDescription: string; keywords: string[] }> = {
  vi: {
    title: "Nội thất gỗ Đông Dương | Showroom An Khánh, TP.HCM | Linh's Furniture",
    description: 'Showroom nội thất gỗ tự nhiên tại 67 Xuân Thuỷ, Phường An Khánh, TP.HCM. Giường, tủ, bàn ăn, bàn thờ phong cách Đông Dương – có sẵn và đặt làm theo kích thước từ 2016. Mở cửa cả tuần.',
    ogTitle: "Nội thất gỗ Đông Dương – Showroom Phường An Khánh, TP.HCM | Linh's Furniture",
    ogDescription: 'Giường, tủ, bàn ăn gỗ tự nhiên phong cách Đông Dương. Showroom 67 Xuân Thuỷ, Phường An Khánh, TP.HCM. Có sẵn và đặt làm theo yêu cầu.',
    keywords: ['nội thất quận 2', 'nội thất thảo điền', 'nội thất gỗ tự nhiên', 'nội thất đông dương', 'showroom nội thất quận 2', 'giường gỗ thảo điền', 'tủ gỗ quận 2', 'bàn ăn gỗ tự nhiên', 'nội thất gỗ hcm', "linh's furniture"],
  },
  en: {
    title: "Indochine Solid-Wood Furniture | An Khanh showroom, Ho Chi Minh City | Linh's Furniture",
    description: 'Solid-wood furniture showroom at 67 Xuan Thuy, An Khanh Ward, Ho Chi Minh City. Indochine-style beds, cabinets, dining tables and altars – in stock and made to measure since 2016. Open every day.',
    ogTitle: "Indochine Solid-Wood Furniture – An Khanh showroom, Ho Chi Minh City | Linh's Furniture",
    ogDescription: 'Indochine-style solid-wood beds, cabinets and dining tables. Showroom at 67 Xuan Thuy, An Khanh Ward, Ho Chi Minh City. In stock and made to order.',
    keywords: ['furniture district 2', 'furniture thao dien', 'solid wood furniture saigon', 'indochine furniture', 'furniture showroom ho chi minh city', "linh's furniture"],
  },
};

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> {
  const { lang } = await params;
  const locale: Locale = isLocale(lang) ? lang : 'vi';
  const m = META[locale];
  return {
    metadataBase: new URL(SITE.url),
    title: { default: m.title, template: "%s | Linh's Furniture" },
    description: m.description,
    keywords: m.keywords,
    alternates: localeAlternates('/', locale),
    openGraph: {
      type: 'website',
      locale: OG_LOCALE[locale],
      alternateLocale: OG_LOCALE[locale === 'vi' ? 'en' : 'vi'],
      siteName: SITE.name,
      images: ['/images/hero.webp'],
      title: m.ogTitle,
      description: m.ogDescription,
    },
  };
}
export const viewport: Viewport = { themeColor: '#FBF8F3', width: 'device-width', initialScale: 1 };

// ISR: nội dung CMS (thông tin showroom, menu, chân trang) làm mới tối đa mỗi 60 giây.
// Khi bật draft mode, Next tự render động theo từng request.
export const revalidate = 60;

export default async function RootLayout({ children, params }: Props) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const locale = lang;
  const t = getDict(locale);
  // Mỗi fetcher tự bắt lỗi → DB tắt / CMS trống vẫn render bằng dữ liệu mặc định.
  // Payload trả nội dung theo locale; field chưa dịch tự rơi về tiếng Việt (fallbackLocale).
  const [{ site, hours, hoursText }, { brands }, menu, footer, draft] = await Promise.all([
    getSiteData(locale),
    getNavigationData(locale),
    getHeaderMenu(locale),
    getFooterData(locale),
    draftMode().then((d) => d.isEnabled),
  ]);
  const jsonLd = storeJsonLd(site, hours, locale);
  // Chỉ truyền các field cần thiết (dữ liệu thuần, serializable) cho client component.
  const bookingSite = { phoneDisplay: site.phoneDisplay, addressShort: site.addressShort, directions: site.directions };
  const fabSite = { zalo: site.zalo, phone: site.phone, phoneDisplay: site.phoneDisplay };
  return (
    <html lang={locale} className={`${display.variable} ${body.variable}`}>
      <body>
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
        <a href="#main" className="skip">{t.common.skipToContent}</a>
        <LocaleProvider locale={locale}>
          <Suspense fallback={null}>
            <RouteProgress />
          </Suspense>
          <SmoothScroll>
            <CustomCursor />
            <BookingProvider site={bookingSite} hours={hours}>
              {/* Giỏ hàng: localStorage, đồng bộ giữa các tab. Chuỗi giao diện + email xác nhận theo ngôn ngữ trang. */}
              <CartProvider locale={locale}>
                <Header menu={menu} brands={brands} site={site} />
                <main id="main">{children}</main>
                <Footer site={site} hoursText={hoursText} footer={footer} locale={locale} brands={brands} />
                <ContactFab site={fabSite} />
                <MiniCart />
              </CartProvider>
            </BookingProvider>
          </SmoothScroll>
          {draft && <DraftBar />}
        </LocaleProvider>
      </body>
    </html>
  );
}
