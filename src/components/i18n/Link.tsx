'use client';
import NextLink from 'next/link';
import type { ComponentProps } from 'react';
import { BRAND_SITES } from '@/data/brandSites';
import { localizePath } from '@/lib/i18n/routing';
import { useLocale } from './LocaleProvider';

type Props = ComponentProps<typeof NextLink>;

/**
 * next/link tự gắn ngôn ngữ: truyền đường dẫn tiếng Việt ("/san-pham/x"), ở trang tiếng Anh sẽ thành "/en/products/x".
 * Link ngoài / tel: / mailto: giữ nguyên. Thương hiệu có website riêng (BRAND_SITES) → mở website đó ở tab mới.
 */
export default function Link({ href, ...rest }: Props) {
  const locale = useLocale();
  const site = typeof href === 'string' && Object.hasOwn(BRAND_SITES, href) ? BRAND_SITES[href] : undefined;
  if (site) return <NextLink {...rest} href={site} target="_blank" rel="noopener" />;
  const to = typeof href === 'string' ? localizePath(href, locale) : href;
  return <NextLink href={to} {...rest} />;
}
