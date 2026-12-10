'use client';
// Lưới sản phẩm trang phong cách (bug sheet STT 47 mục 4): chip lọc MỘT hàng cuộn ngang.
//   - Chip tình trạng: Tất cả · Có sẵn · Đặt làm · Mới về (kèm số); chỉ chip lọc ra ≥ 2 sản phẩm.
//   - Chip danh mục: chỉ khi tổng ≥ 12 sản phẩm, mỗi chip ≥ 2 sản phẩm.
//   - Thẻ: ProductCell dùng chung; món chưa có ảnh xếp cuối danh sách.
import { useMemo, useState } from 'react';
import { useLocale } from '@/components/i18n/LocaleProvider';
import { statusShortText } from '@/lib/i18n/dict';
import { STATUS_LABEL, type CardProduct } from '@/lib/product';
import ProductCell from './ProductCard';

const COPY = {
  vi: { all: 'Tất cả', byStatus: 'Lọc theo tình trạng', empty: 'Chưa có sản phẩm phù hợp. Ghé showroom để xem thêm mẫu đang trưng bày.', group: 'Danh mục' },
  en: { all: 'All', byStatus: 'Filter by availability', empty: 'No matching products yet. Visit the showroom to see more pieces on display.', group: 'Category' },
};

type Group = { slug: string; title: string };

/** Thứ tự chip: Có sẵn · Đặt làm · Mới về. */
const AVAILABILITY = ['in-stock', 'made-to-order', 'new'].filter((v) => v in STATUS_LABEL);
const MIN_CHIP = 2;
const MIN_FOR_GROUPS = 12;

export default function ProductGrid({ items, groups = [], groupLabel }: { items: CardProduct[]; groups?: Group[]; groupLabel?: string }) {
  const locale = useLocale();
  const c = COPY[locale];
  const [avail, setAvail] = useState<string>('all');
  const [group, setGroup] = useState<string>('all');

  const sorted = useMemo(() => [...items.filter((p) => p.img), ...items.filter((p) => !p.img)], [items]);
  const availChips = useMemo(
    () => AVAILABILITY.map((value) => ({ value, count: items.filter((p) => p.availability === value).length })).filter((a) => a.count >= MIN_CHIP),
    [items],
  );
  const groupChips = useMemo(
    () => (items.length < MIN_FOR_GROUPS ? [] : groups.map((g) => ({ ...g, count: items.filter((p) => p.cats?.includes(g.slug)).length })).filter((g) => g.count >= MIN_CHIP)),
    [groups, items],
  );

  const list = sorted.filter((p) => (avail === 'all' || p.availability === avail) && (group === 'all' || p.cats?.includes(group)));
  const showAvail = availChips.length > 0 && !(availChips.length === 1 && availChips[0].count === items.length);

  return (
    <>
      {(showAvail || groupChips.length > 1) && (
        <div className="plist-filters sd-filters">
          {showAvail && (
            <div className="chips chips-row" role="group" aria-label={c.byStatus}>
              <button type="button" className="chip" aria-pressed={avail === 'all'} onClick={() => setAvail('all')}>
                {c.all} <span className="chip-n">{items.length}</span>
              </button>
              {availChips.map((a) => (
                <button key={a.value} type="button" className="chip" aria-pressed={avail === a.value} onClick={() => setAvail(a.value)}>
                  {statusShortText(a.value, locale)} <span className="chip-n">{a.count}</span>
                </button>
              ))}
            </div>
          )}
          {groupChips.length > 1 && (
            <div className="chips chips-row" role="group" aria-label={groupLabel ?? c.group}>
              <button type="button" className="chip chip-sm" aria-pressed={group === 'all'} onClick={() => setGroup('all')}>{c.all}</button>
              {groupChips.map((g) => (
                <button key={g.slug} type="button" className="chip chip-sm" aria-pressed={group === g.slug} onClick={() => setGroup(g.slug)}>
                  {g.title} <span className="chip-n">{g.count}</span>
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {list.length ? (
        <div className="pgrid">
          {list.map((p, i) => <ProductCell key={p.id} p={p} priority={i < 4} />)}
        </div>
      ) : (
        <p className="plist-empty muted">{c.empty}</p>
      )}
    </>
  );
}
