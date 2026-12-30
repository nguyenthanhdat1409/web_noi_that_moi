'use client';
import { useEffect, useState } from 'react';
import { useT } from '@/components/i18n/LocaleProvider';
import ProductCell from '@/components/ProductCard';
import { pruneIds, pushRecent } from '@/lib/saved/list';
import { RECENT_MAX, recentStore, useIdList } from '../wishlist/store';
import { useCards } from '../wishlist/useCards';

/**
 * "Sản phẩm đã xem gần đây" (tối đa 12, localStorage). Ở trang chi tiết: truyền `currentId` để ghi nhận lượt xem
 * và không hiện chính sản phẩm đó. Sản phẩm đã xoá / ngừng bán bị loại khỏi danh sách.
 * Chỉ render sau khi hydrate và khi có từ 3 sản phẩm → không đẩy layout lúc tải trang (CLS), không còn khối 1 thẻ lẻ loi
 * (bug sheet STT 44). Cùng kiểu thẻ với carousel "Sản phẩm mới" (điện thoại: cuộn ngang 1 thẻ mỗi lần), không nhãn trạng thái.
 */
const MIN_SHOWN = 3;

/** `home`: trang chủ – máy tính 1 hàng 3 thẻ như "Sản phẩm mới"; điện thoại lưới 2 cột (4 thẻ) thay vì carousel. */
export default function RecentlyViewed({ currentId, limit = 8, variant }: { currentId?: string; limit?: number; variant?: 'home' }) {
  const t = useT().product;
  const [ids, update] = useIdList(recentStore);
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  useEffect(() => {
    if (currentId) update((prev) => pushRecent(prev, currentId, RECENT_MAX));
  }, [currentId, update]);

  const shown = ids.filter((id) => id !== currentId).slice(0, limit);
  const { items } = useCards(mounted ? shown : [], (alive) => update((prev) => pruneIds(prev, [...alive, ...(currentId ? [currentId] : []), ...prev.filter((x) => !shown.includes(x))])));

  if (!mounted || items.length < MIN_SHOWN) return null;
  return (
    <section className={`wrap section recent${variant === 'home' ? ' recent-home' : ''}`} aria-labelledby="recent-h">
      <div className="section-head split">
        <h2 id="recent-h" className="h2">{t.recentlyViewed}</h2>
        <button type="button" className="link-more small" onClick={() => update((prev) => prev.filter((x) => x === currentId))}>{t.clearRecent}</button>
      </div>
      <div className="pgrid new-rail recent-rail" role="region" aria-labelledby="recent-h" tabIndex={0}>
        {items.map((p) => <ProductCell key={p.id} p={p} hideTag sizes={`(max-width: 767px) 88vw, (max-width: 1023px) 40vw, ${variant === 'home' ? '(max-width: 1280px) 33vw, 405px' : '25vw'}`} />)}
      </div>
    </section>
  );
}
