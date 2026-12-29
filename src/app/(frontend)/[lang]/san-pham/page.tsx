import type { Metadata } from 'next';
import ProductListing from '@/components/ProductListing';
import { listingTitles } from '@/data/menu';
import type { Locale } from '@/lib/i18n/config';
import { getDict } from '@/lib/i18n/dict';
import { localeOf, pageMetadata, type LangProps } from '@/lib/i18n/page';

const META: Record<Locale, { title: string; description: string; ogTitle: string; ogDescription: string }> = {
  vi: {
    title: 'Sản phẩm Nội thất Gỗ Tự nhiên Đông Dương',
    description: 'Giường, tủ, bàn ăn, bàn cafe, bàn thờ gỗ tự nhiên phong cách Đông Dương – có sẵn tại showroom và nhận đặt làm theo kích thước. 67 Xuân Thuỷ, Phường An Khánh, TP.HCM.',
    ogTitle: "Sản phẩm Nội thất Gỗ Đông Dương | Linh's Furniture",
    ogDescription: 'Nội thất gỗ tự nhiên có sẵn và đặt làm. Showroom 67 Xuân Thuỷ, Phường An Khánh, TP.HCM.',
  },
  en: {
    title: 'Indochine Solid-Wood Furniture – All Products',
    description: 'Indochine-style solid-wood beds, cabinets, dining tables, coffee tables and altars – in stock at our showroom and made to measure. 67 Xuan Thuy, An Khanh Ward, Ho Chi Minh City.',
    ogTitle: "Indochine Solid-Wood Furniture | Linh's Furniture",
    ogDescription: 'Solid-wood furniture in stock and made to order. Showroom at 67 Xuan Thuy, An Khanh Ward, Ho Chi Minh City.',
  },
};

export async function generateMetadata({ params }: LangProps): Promise<Metadata> {
  const locale = await localeOf(params);
  return pageMetadata(locale, '/san-pham', META[locale]);
}

// ISR 60 giây; bộ lọc chạy ở client qua /api/catalog (URL query).
export const revalidate = 60;

export default async function SanPhamPage({ params }: LangProps) {
  const locale = await localeOf(params);
  const t = getDict(locale).listing;
  return <ProductListing locale={locale} title={t.allProductsTitle} menuTitles={listingTitles(locale)} />;
}
