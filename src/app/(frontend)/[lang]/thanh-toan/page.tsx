import type { Metadata } from 'next';
import Link from '@/components/i18n/Link';
import CheckoutView from '@/components/cart/CheckoutView';
import { approvedBank } from '@/lib/checkout/bankTransfer';
import { getSiteSettings } from '@/lib/cms';
import { CART_DICT } from '@/lib/cart/i18n';
import { getDict } from '@/lib/i18n/dict';
import { localeOf, pageMetadata, type LangProps } from '@/lib/i18n/page';

export async function generateMetadata({ params }: LangProps): Promise<Metadata> {
  const locale = await localeOf(params);
  return pageMetadata(locale, '/thanh-toan', { title: CART_DICT[locale].checkoutTitle, noindex: true });
}

export default async function CheckoutPage({ params }: LangProps) {
  const locale = await localeOf(params);
  const t = CART_DICT[locale];
  const c = getDict(locale).common;
  const settings = await getSiteSettings(locale);
  return (
    <section className="wrap cart-page">
      <nav className="crumbs small" aria-label={c.breadcrumb}>
        <Link href="/">{c.home}</Link> / <Link href="/gio-hang">{t.cart}</Link> / <span className="muted">{t.checkoutTitle}</span>
      </nav>
      <h1 className="h2 cart-h1">{t.checkoutTitle}</h1>
      <CheckoutView bankAvailable={!!approvedBank(settings?.bankTransfer)} />
    </section>
  );
}
