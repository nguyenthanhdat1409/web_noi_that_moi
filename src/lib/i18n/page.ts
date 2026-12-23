// Tiện ích cho page/layout trong app/(frontend)/[lang]: đọc locale từ params + metadata theo ngôn ngữ.
import type { Metadata } from 'next';
import { OG_LOCALE, asLocale, type Locale } from './config';
import { localeAlternates } from './routing';

export type LangParams = { lang: string };
export type LangProps = { params: Promise<LangParams> };

export async function localeOf(params: Promise<{ lang?: string }>): Promise<Locale> {
  return asLocale((await params).lang);
}

type MetaInput = {
  title?: string | { absolute: string };
  description?: string;
  ogTitle?: string;
  ogDescription?: string;
  images?: string[];
  type?: 'website' | 'article';
  publishedTime?: string;
  noindex?: boolean;
};

/**
 * Metadata theo ngôn ngữ: canonical đúng URL của locale, hreflang vi / en / x-default, og:locale.
 * `viPath` là đường dẫn tiếng Việt (không tiền tố) của trang.
 */
export function pageMetadata(locale: Locale, viPath: string, m: MetaInput = {}): Metadata {
  const ogTitle = m.ogTitle ?? (typeof m.title === 'string' ? m.title : m.title?.absolute);
  const ogDescription = m.ogDescription ?? m.description;
  return {
    ...(m.title ? { title: typeof m.title === 'string' && /linh['’]s furniture/i.test(m.title)
      ? { absolute: m.title.replace(/(linh['’]s furniture)(?:\s*\|\s*linh['’]s furniture)+/gi, '$1') } : m.title } : {}),
    ...(m.description ? { description: m.description } : {}),
    alternates: localeAlternates(viPath, locale),
    openGraph: {
      type: m.type ?? 'website',
      siteName: "Linh's Furniture",
      locale: OG_LOCALE[locale],
      ...(ogTitle ? { title: ogTitle } : {}),
      ...(ogDescription ? { description: ogDescription } : {}),
      images: m.images?.length ? m.images : ['/images/hero.webp'],
      ...(m.publishedTime ? { publishedTime: m.publishedTime } : {}),
    },
    ...(m.noindex ? { robots: { index: false, follow: false } } : {}),
  };
}
