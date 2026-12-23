'use client';
import { usePathname } from 'next/navigation';
import { LOCALE_COOKIE, LOCALE_COOKIE_MAX_AGE, type Locale } from '@/lib/i18n/config';
import { switchLocalePath } from '@/lib/i18n/routing';
import { PREVIEW_PARAM } from '@/lib/draftPreviewScope';
import './LanguageSwitcher.css';
import { useLocale, useT } from './LocaleProvider';

/** Ghi nhớ lựa chọn ngôn ngữ (cookie 1 năm). */
export function rememberLocale(locale: Locale) {
  document.cookie = `${LOCALE_COOKIE}=${locale}; path=/; max-age=${LOCALE_COOKIE_MAX_AGE}; samesite=lax`;
}

/**
 * Nút chuyển VI ↔ EN: giữ đúng trang hiện tại (kể cả bộ lọc trên URL), lưu cookie.
 * Dùng <a> thường (tải lại trang) để <html lang>, metadata và dữ liệu CMS đổi trọn vẹn theo ngôn ngữ mới.
 */
export default function LanguageSwitcher({ className, long = false, showBoth = false, onSwitch }: { className?: string; long?: boolean; showBoth?: boolean; onSwitch?: () => void }) {
  const locale = useLocale();
  const t = useT();
  const pathname = usePathname() || '/';
  const target: Locale = locale === 'vi' ? 'en' : 'vi';
  const href = switchLocalePath(pathname, target);
  const link = (
    <a
      href={href}
      hrefLang={target}
      lang={target}
      className={showBoth ? undefined : className}
      aria-label={t.header.switchTo}
      onClick={(event) => {
        rememberLocale(target);
        onSwitch?.();
        // Preserve filters and anchors, never carry an admin preview to a different URL.
        const current = new URL(window.location.href);
        current.searchParams.delete(PREVIEW_PARAM);
        event.currentTarget.href = switchLocalePath(current.pathname + current.search + current.hash, target);
      }}
    >
      {long ? t.header.switchLong : t.header.switchLabel}
    </a>
  );
  if (!showBoth) return link;
  const active = <span lang={locale} aria-current="true">{locale.toUpperCase()}</span>;
  return (
    <span className={`locale-choice ${className || ''}`}>
      {locale === 'vi' ? active : link}
      <span aria-hidden="true">|</span>
      {locale === 'en' ? active : link}
    </span>
  );
}
