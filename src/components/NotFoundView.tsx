import type { ComponentType, ReactNode } from 'react';
import type { Dict } from '@/lib/i18n/dict';

type LinkLike = ComponentType<{ href: string; className?: string; children: ReactNode }>;

/**
 * Giao diện "Không tìm thấy trang" (404) dùng chung cho:
 * - app/(frontend)/[lang]/not-found.tsx (có header/footer, đúng ngôn ngữ, Link tự gắn /en);
 * - app/global-not-found.tsx (URL không khớp route nào, chỉ tiếng Việt, next/link thường).
 */
export default function NotFoundView({ t, Link, searchAction }: { t: Dict['notFound']; Link: LinkLike; searchAction: string }) {
  return (
    <section className="wrap notfound" aria-labelledby="nf-title">
      <p className="notfound-code" aria-hidden="true">404</p>
      <p className="kicker accent">{t.kicker}</p>
      <h1 id="nf-title" className="h2">{t.title}</h1>
      <p className="muted notfound-text">{t.text}</p>

      <form className="notfound-search" action={searchAction} method="get" role="search">
        <label htmlFor="nf-q" className="sr-only">{t.searchLabel}</label>
        <input id="nf-q" name="q" type="search" placeholder={t.searchPlaceholder} autoComplete="off" />
        <button type="submit" className="btn btn-primary">{t.searchButton}</button>
      </form>

      <p className="notfound-label">{t.browse}</p>
      <ul className="notfound-links">
        {t.links.map((l) => (
          <li key={l.href}><Link href={l.href} className="chip">{l.label}</Link></li>
        ))}
      </ul>

      <div className="actions">
        <Link href="/" className="btn btn-primary btn-square">{t.home}</Link>
        <Link href="/lien-he" className="btn-text">{t.contact}</Link>
      </div>
    </section>
  );
}
