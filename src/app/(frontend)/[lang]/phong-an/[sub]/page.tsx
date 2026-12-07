import { redirectLegacySub } from '@/components/CategoryPage';
import { asLocale } from '@/lib/i18n/config';

// Link cũ theo phòng (trước CR danh mục 12/2026) → trang danh mục loại /danh-muc/<slug> (301).
export const dynamic = 'force-dynamic';

type Props = { params: Promise<{ lang: string; sub: string }> };

export default async function Page({ params }: Props) {
  const { lang, sub } = await params;
  redirectLegacySub(sub, asLocale(lang));
}
