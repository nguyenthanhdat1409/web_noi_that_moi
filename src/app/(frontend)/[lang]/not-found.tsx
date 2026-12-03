'use client';
import Link from '@/components/i18n/Link';
import { useLocale, useT } from '@/components/i18n/LocaleProvider';
import NotFoundView from '@/components/NotFoundView';
import { localizePath } from '@/lib/i18n/routing';

export default function NotFound() {
  const t = useT().notFound;
  const locale = useLocale();
  return <NotFoundView t={t} Link={Link} searchAction={localizePath('/tim-kiem', locale)} />;
}
