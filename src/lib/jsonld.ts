import { HOURS, SITE, type Hours, type Site } from '@/data/site';
import { openingHoursSpec } from './hours';
import type { Locale } from './i18n/config';
import { localizePath } from './i18n/routing';
import { priceParts, type ProductDetailView } from './product';

/** "0902317767" → "+84902317767". */
export const intlPhone = (phone: string) => {
  const digits = phone.replace(/[^\d+]/g, '');
  return digits.startsWith('+') ? digits : digits.startsWith('0') ? `+84${digits.slice(1)}` : digits;
};

const POSTAL_ADDRESS = {
  '@type': 'PostalAddress',
  streetAddress: '67 Xuân Thủy',
  addressLocality: 'Thảo Điền, Quận 2',
  addressRegion: 'TP. Hồ Chí Minh',
  postalCode: '700000',
  addressCountry: 'VN',
};

/** Địa chỉ có cấu trúc: giữ bản chi tiết mặc định khi địa chỉ CMS trùng mặc định, còn lại dùng chuỗi CMS. */
const postalAddress = (site: Site) =>
  site.address === SITE.address ? POSTAL_ADDRESS : { '@type': 'PostalAddress', streetAddress: site.address, addressCountry: 'VN' };

/** JSON-LD FurnitureStore cho layout chung. */
const STORE_DESCRIPTION: Record<Locale, string> = {
  vi: 'Showroom nội thất gỗ tự nhiên phong cách Đông Dương tại Thảo Điền, Quận 2, TP.HCM. Chuyên giường, tủ, bàn ăn, bàn thờ gỗ – có sẵn và đặt làm theo kích thước từ năm 2016.',
  en: 'Indochine-style solid-wood furniture showroom in Thao Dien, District 2, Ho Chi Minh City. Beds, cabinets, dining tables and altars – in stock and made to measure since 2016.',
};
const AREA_SERVED: Record<Locale, string[]> = {
  vi: ['Quận 2', 'Thảo Điền', 'An Phú', 'Thủ Đức', 'TP. Hồ Chí Minh'],
  en: ['District 2', 'Thao Dien', 'An Phu', 'Thu Duc', 'Ho Chi Minh City'],
};

const absUrl = (site: Site, src: string) => (/^https?:\/\//.test(src) ? src : `${site.url.replace(/\/$/, '')}${src.startsWith('/') ? '' : '/'}${src}`);

export function storeJsonLd(site: Site = SITE, hours: Hours = HOURS, locale: Locale = 'vi') {
  return {
    '@context': 'https://schema.org',
    '@type': 'FurnitureStore',
    name: site.name,
    url: absUrl(site, localizePath('/', locale)),
    inLanguage: locale,
    logo: `${site.url}/images/logo.png`,
    image: `${site.url}/images/hero.webp`,
    telephone: intlPhone(site.phone),
    email: site.email,
    description: STORE_DESCRIPTION[locale],
    address: postalAddress(site),
    geo: { '@type': 'GeoCoordinates', latitude: site.geo.lat, longitude: site.geo.lng },
    hasMap: site.maps,
    priceRange: '₫₫₫',
    currenciesAccepted: 'VND',
    paymentAccepted: 'Cash, Bank Transfer',
    areaServed: AREA_SERVED[locale],
    openingHoursSpecification: openingHoursSpec(hours),
    sameAs: [site.facebook, site.instagram].filter(Boolean),
    foundingDate: '2016',
  };
}

/** JSON-LD rút gọn cho trang Liên hệ. */
export function contactJsonLd(site: Site = SITE, hours: Hours = HOURS) {
  return {
    '@context': 'https://schema.org',
    '@type': 'FurnitureStore',
    name: site.name,
    url: site.url,
    telephone: intlPhone(site.phone),
    email: site.email,
    address: postalAddress(site),
    geo: { '@type': 'GeoCoordinates', latitude: site.geo.lat, longitude: site.geo.lng },
    hasMap: site.maps,
    openingHoursSpecification: openingHoursSpec(hours),
  };
}

const AVAIL_SCHEMA: Record<string, string> = {
  'Có sẵn tại showroom': 'https://schema.org/InStock',
  'Mới về': 'https://schema.org/InStock',
  'Nhận đặt làm': 'https://schema.org/MadeToOrder',
};

/** JSON-LD Product cho trang chi tiết sản phẩm (có Offer khi có giá; nhiều biến thể có giá → AggregateOffer). */
export function productJsonLd(p: ProductDetailView, site: Site = SITE, description?: string, locale: Locale = 'vi') {
  const url = absUrl(site, localizePath(`/san-pham/${p.slug}`, locale));
  const availability = AVAIL_SCHEMA[p.status] ?? 'https://schema.org/InStock';
  const seller = { '@type': 'FurnitureStore', name: site.name, url: site.url };
  const base = priceParts(p.price, p.salePrice).now;
  const variantPrices = p.variants
    .map((v) => priceParts(v.price ?? p.price, v.price !== undefined ? v.salePrice : v.salePrice ?? p.salePrice).now)
    .filter((x): x is number => x !== undefined);
  const prices = [...(base !== undefined ? [base] : []), ...variantPrices];
  const offers = !prices.length
    ? undefined
    : new Set(prices).size > 1
      ? { '@type': 'AggregateOffer', priceCurrency: 'VND', lowPrice: Math.min(...prices), highPrice: Math.max(...prices), offerCount: Math.max(p.variants.length, 1), availability, url, seller }
      : { '@type': 'Offer', priceCurrency: 'VND', price: prices[0], availability, url, seller, itemCondition: 'https://schema.org/NewCondition' };
  return {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: p.name,
    sku: p.code,
    mpn: p.code,
    url,
    inLanguage: locale,
    image: p.images.map((im) => absUrl(site, im.src)),
    ...(description || p.shortDescription ? { description: description || p.shortDescription } : {}),
    ...(p.material ? { material: p.material } : {}),
    brand: { '@type': 'Brand', name: site.name },
    ...(offers ? { offers } : {}),
  };
}
