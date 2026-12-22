import { localeOf, pageMetadata, type LangProps } from '@/lib/i18n/page';
import Lookup from './Lookup';

export async function generateMetadata({ params }: LangProps) {
  const locale = await localeOf(params);
  return pageMetadata(locale, '/tra-cuu-don-hang', { title: locale === 'en' ? 'Track your order' : 'Tra cứu đơn hàng', noindex: true });
}

export default async function OrderLookup({ params }: LangProps) {
  return <Lookup locale={await localeOf(params)} />;
}
