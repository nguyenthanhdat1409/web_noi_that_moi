import type { Metadata } from 'next';
import { headers } from 'next/headers';
import NextLink from 'next/link';
import { notFound } from 'next/navigation';
import wikiMd from '@/content/wiki.md';
import { getPayloadClient } from '@/lib/cms';
import { localeOf, type LangProps } from '@/lib/i18n/page';
import { renderWiki } from '@/lib/wiki/render';

// Trang /wiki: hướng dẫn sử dụng website + admin (nội dung: src/content/wiki.md, ảnh: public/wiki/).
// Chỉ nhân viên đã đăng nhập admin (Admin / Sale) xem được vì mô tả quy trình nội bộ; không cho Google lập chỉ mục.
export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Hướng dẫn sử dụng',
  robots: { index: false, follow: false },
};

const { html, toc, title } = renderWiki(wikiMd);

export default async function WikiPage({ params }: LangProps) {
  if ((await localeOf(params)) !== 'vi') notFound(); // tài liệu chỉ có tiếng Việt

  type StaffUser = { name?: string | null; email?: string | null };
  let user: StaffUser | null = null;
  try {
    const payload = await getPayloadClient();
    const res = await payload.auth({ headers: await headers() });
    user = (res.user as StaffUser | null) ?? null;
  } catch {
    user = null;
  }

  if (!user) {
    return (
      <section className="wrap wiki-gate">
        <p className="kicker accent">Hướng dẫn sử dụng</p>
        <h1 className="h2">Trang dành cho nhân viên</h1>
        <p className="muted">Đăng nhập tài khoản quản trị (Admin hoặc Sale) để xem hướng dẫn sử dụng website và trang quản trị.</p>
        <div className="actions">
          <NextLink className="btn btn-primary btn-square" href="/admin/login?redirect=%2Fwiki">Đăng nhập</NextLink>
        </div>
      </section>
    );
  }

  return (
    <div className="wrap wiki">
      <aside className="wiki-side" aria-label="Mục lục">
        <details className="wiki-toc" open>
          <summary>Mục lục</summary>
          <nav>
            <ol>
              {toc.map((t) => (
                <li key={t.id} className={t.depth === 3 ? 'wiki-toc-sub' : undefined}>
                  <a href={`#${t.id}`}>{t.text}</a>
                </li>
              ))}
            </ol>
          </nav>
        </details>
      </aside>
      <article className="wiki-body">
        <p className="kicker accent">Wiki nội bộ · Xin chào {user.name || user.email}</p>
        <h1 className="h2 wiki-title">{title}</h1>
        <div className="wiki-content" dangerouslySetInnerHTML={{ __html: html }} />
        <p className="wiki-foot muted small">
          <NextLink href="/admin">← Vào trang quản trị</NextLink> · <a href="#">Lên đầu trang ↑</a>
        </p>
      </article>
    </div>
  );
}
