import { permanentRedirect } from 'next/navigation';
import { localeOf, type LangProps } from '@/lib/i18n/page';
import { localizePath } from '@/lib/i18n/routing';

// "Tủ sơn màu" giờ là dòng thiết kế trong Bộ sưu tập (CR danh mục 12/2026).
export default async function Page({ params }: LangProps) {
  permanentRedirect(localizePath('/bo-suu-tap/tu-son-mau', await localeOf(params)));
}
