import { permanentRedirect } from 'next/navigation';
import { categoryPath } from '@/data/catalog';
import { localeOf, type LangProps } from '@/lib/i18n/page';
import { localizePath } from '@/lib/i18n/routing';

// "Phụ kiện trang trí" giờ là nhóm "Đèn & trang trí" (CR danh mục 12/2026).
export default async function Page({ params }: LangProps) {
  permanentRedirect(localizePath(categoryPath('den-trang-tri'), await localeOf(params)));
}
