'use client';
import Link from '@/components/i18n/Link';
import { formatDate } from '@/lib/i18n/format';
import { useLocale, useT } from './i18n/LocaleProvider';
import CmsImage from './CmsImage';

export type PostCardView = { cat: string; title: string; desc: string; img: string; alt: string; href: string; cutout: boolean; date?: string; products?: number };

function CameraIcon() {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z" />
      <circle cx="12" cy="13" r="4" />
    </svg>
  );
}

/**
 * Thẻ bài viết (trang Cảm hứng, "Bài viết khác") – bug sheet STT 49:
 *   - Cả thẻ là một link (link tiêu đề phủ toàn thẻ), :focus-visible viền rõ quanh thẻ.
 *   - Hover (chỉ chuột): ảnh phóng nhẹ 1.04 trong khung, tiêu đề đổi màu nhấn, mũi tên "Đọc tiếp →" dịch 4px. Không khung / bóng.
 *   - Ảnh 3:2; ảnh sản phẩm trên nền be (cutout) → contain, chiếm ~75% khung.
 *   - `featured`: khối bài nổi bật (máy tính: ảnh trái ~58%, chữ phải).
 */
export function PostCardItem({ article, priority, featured }: { article: PostCardView; priority?: boolean; featured?: boolean }) {
  const locale = useLocale();
  const t = useT();
  return (
    <article className={`ch-card${featured ? ' ch-feature' : ''}`}>
      <span className={`ch-img-wrap${article.cutout ? ' cutout' : ''}`} aria-hidden="true">
        {article.img ? (
          <CmsImage src={article.img} alt="" sizes={featured ? '(max-width: 1023px) 100vw, 680px' : '(max-width: 600px) 100vw, (max-width: 1024px) 50vw, 400px'} priority={priority} />
        ) : (
          <span className="ch-img-placeholder">
            <CameraIcon />
            <span className="ch-img-label">{t.common.illustration}</span>
          </span>
        )}
      </span>
      <div className="ch-card-body">
        <p className="ch-meta">
          <span className="ch-cat">{article.cat}</span>
          {article.date && <span className="ch-date"> · {formatDate(article.date, locale)}</span>}
        </p>
        <h2 className="ch-card-title">
          <Link href={article.href} className="ch-card-title-link">{article.title}</Link>
        </h2>
        {article.desc && <p className="ch-card-desc muted">{article.desc}</p>}
        {!!article.products && <p className="ch-products small">{t.post.productsCount(article.products)}</p>}
        <span className="ch-read-more" aria-hidden="true">{t.post.readMore} <span className="ch-arrow">→</span></span>
      </div>
    </article>
  );
}
