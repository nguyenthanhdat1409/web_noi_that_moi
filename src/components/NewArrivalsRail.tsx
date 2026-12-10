'use client';
// "Sản phẩm mới" trên trang chủ.
//   - Máy tính (≥ 1024px): lưới 4 thẻ/hàng như cũ + nút "Xem tất cả hàng mới" bên dưới.
//   - Điện thoại / tablet: carousel cuộn ngang có snap, mỗi lần 1 thẻ (~88vw, lộ mép thẻ kế tiếp),
//     thẻ cuối "Xem tất cả hàng mới →", chỉ báo "n / tổng", vuốt bằng bàn phím (← →).
import { useEffect, useRef, useState, type KeyboardEvent } from 'react';
import Link from '@/components/i18n/Link';
import { useT } from '@/components/i18n/LocaleProvider';
import type { ProductCard } from '@/data/home';
import type { CardProduct } from '@/lib/product';
import ProductCell from './ProductCard';

const SIZES = '(max-width: 767px) 88vw, (max-width: 1023px) 40vw, 25vw';

export default function NewArrivalsRail({ items, viewAll }: { items: (CardProduct | ProductCard)[]; viewAll: { label: string; href: string } }) {
  const t = useT();
  const railRef = useRef<HTMLDivElement>(null);
  const [current, setCurrent] = useState(0);
  const total = items.length + 1; // + thẻ "Xem tất cả"

  // Thẻ đang hiện = thẻ hiện nhiều nhất trong khung carousel.
  useEffect(() => {
    const rail = railRef.current;
    if (!rail || typeof IntersectionObserver === 'undefined') return;
    const cells = Array.from(rail.children) as HTMLElement[];
    const ratios = new Map<Element, number>();
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) ratios.set(e.target, e.intersectionRatio);
        let best = -1;
        let bestRatio = 0;
        cells.forEach((c, i) => {
          const r = ratios.get(c) ?? 0;
          if (r > bestRatio + 0.01) { best = i; bestRatio = r; }
        });
        if (best >= 0) setCurrent(best);
      },
      { root: rail, threshold: [0, 0.25, 0.5, 0.75, 1] },
    );
    cells.forEach((c) => io.observe(c));
    return () => io.disconnect();
  }, [items.length]);

  const step = (dir: 1 | -1) => {
    const rail = railRef.current;
    const cell = rail?.children[0] as HTMLElement | undefined;
    if (!rail || !cell) return;
    const gap = parseFloat(getComputedStyle(rail).columnGap) || 0;
    rail.scrollBy({ left: dir * (cell.offsetWidth + gap), behavior: 'smooth' });
  };
  const onKey = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.target !== e.currentTarget) return;
    if (e.key === 'ArrowRight') { e.preventDefault(); step(1); }
    else if (e.key === 'ArrowLeft') { e.preventDefault(); step(-1); }
  };

  return (
    <>
      <div
        ref={railRef}
        className="pgrid new-rail"
        role="region"
        aria-roledescription="carousel"
        aria-label={t.home.newRail}
        tabIndex={0}
        onKeyDown={onKey}
      >
        {items.map((p, i) => (
          <ProductCell key={p.id} p={p} priority={i === 0} sizes={SIZES} hideNewTag ariaLabel={`${p.name}, ${t.home.railPos(i + 1, total)}`} />
        ))}
        <Link href={viewAll.href} className="pcell new-rail-all" aria-label={`${viewAll.label}, ${t.home.railPos(total, total)}`}>
          <span className="new-rail-all-in">
            {viewAll.label} <span aria-hidden="true">→</span>
          </span>
        </Link>
      </div>
      <p className="new-rail-pos" aria-hidden="true">
        {current + 1} / {total}
      </p>
    </>
  );
}
