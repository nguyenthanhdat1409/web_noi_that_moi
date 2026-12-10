'use client';
// Danh sách bài viết trang Cảm hứng – bug sheet STT 49.
//   - Tab chủ đề: một hàng cuộn ngang (ẩn thanh cuộn, mép phải mờ dần), gạch chân 2px tab đang chọn, tab chọn tự cuộn vào
//     giữa; dính dưới header khi cuộn (nền đục).
//   - Tab "Tất cả": bài nổi bật (bài mới nhất – CMS chưa có cờ "nổi bật") phía trên, lưới 3 cột các bài còn lại.
//   - > 9 bài: nút "Xem thêm bài viết" (tải thêm tại chỗ, không nhảy trang).
import { useEffect, useRef, useState } from 'react';
import { useT } from './i18n/LocaleProvider';
import { PostCardItem, type PostCardView } from './PostCard';

const PAGE = 9;

export default function PostGrid({ posts }: { posts: PostCardView[] }) {
  const t = useT().post;
  const cats = [...new Set(posts.map((p) => p.cat).filter(Boolean))];
  const ALL = '__all__';
  const [tab, setTab] = useState(ALL);
  const [shown, setShown] = useState(PAGE);
  const tabsRef = useRef<HTMLDivElement>(null);

  const isAll = tab === ALL;
  const filtered = isAll ? posts : posts.filter((p) => p.cat === tab);
  const feature = isAll && filtered.length > 3 ? filtered[0] : null;
  const rest = feature ? filtered.slice(1) : filtered;
  const list = rest.slice(0, shown);

  // Tab đang chọn cuộn vào giữa hàng tab.
  useEffect(() => {
    const row = tabsRef.current;
    const el = row?.querySelector<HTMLElement>('[aria-selected="true"]');
    if (!row || !el) return;
    row.scrollTo({ left: el.offsetLeft - (row.clientWidth - el.offsetWidth) / 2, behavior: 'smooth' });
  }, [tab]);

  const choose = (label: string) => { setTab(label); setShown(PAGE); };

  return (
    <>
      {cats.length > 1 && (
        <div className="ch-tabs-wrap" role="navigation" aria-label={t.filterAria}>
          <div className="wrap ch-tabs-in">
            <div ref={tabsRef} className="tabs ch-tabs" role="tablist">
              {[ALL, ...cats].map((label) => (
                <button key={label} role="tab" className="tab" aria-selected={tab === label} type="button" onClick={() => choose(label)}>
                  {label === ALL ? t.all : label}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
      {feature && (
        <div className="wrap ch-feature-wrap" aria-label={t.featured}>
          <PostCardItem article={feature} priority featured />
        </div>
      )}
      <div className="wrap ch-grid-wrap">
        <div className="ch-grid">
          {list.map((a, i) => <PostCardItem key={a.href} article={a} priority={!feature && i < 3} />)}
        </div>
        {rest.length > shown && (
          <div className="ch-more">
            <button type="button" className="btn btn-ghost" onClick={() => setShown((n) => n + PAGE)}>{t.loadMore}</button>
          </div>
        )}
      </div>
    </>
  );
}
