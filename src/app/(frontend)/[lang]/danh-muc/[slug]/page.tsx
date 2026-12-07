import type { Metadata } from 'next';
import { CategoryListing, categoryMetadata } from '@/components/CategoryPage';
import { asLocale } from '@/lib/i18n/config';

// Trang danh mục loại: /danh-muc/ban (nhóm) hoặc /danh-muc/ban-an (mục con). ISR 60 giây.
export const revalidate = 60;
// Mảng rỗng = không build sẵn lúc deploy, mỗi đường dẫn render lần đầu rồi cache (ISR).
export function generateStaticParams() {
  return [];
}

type Props = { params: Promise<{ lang: string; slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { lang, slug } = await params;
  return categoryMetadata(slug, asLocale(lang));
}

export default async function Page({ params }: Props) {
  const { lang, slug } = await params;
  return <CategoryListing slug={slug} locale={asLocale(lang)} />;
}
