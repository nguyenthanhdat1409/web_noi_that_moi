'use client';
// "Sản phẩm mới" trên trang chủ.
//   - Máy tính (≥ 1024px): 1 hàng 3 thẻ, cùng kiểu với "Đã xem gần đây", link "Xem tất cả hàng mới" ở đầu khối.
//   - Điện thoại / tablet: carousel cuộn ngang có snap, mỗi lần 1 thẻ (lộ mép thẻ kế tiếp); bên dưới là
//     "n / tổng" + 2 nút tròn ‹ › (Figma), rồi nút "Xem tất cả hàng mới". Bàn phím: ← →.
import { useEffect, useRef, useState, type KeyboardEvent } from 'react';
import Icon from '@/components/Icon';
import { useT } from '@/components/i18n/LocaleProvider';
import type { ProductCard } from '@/data/home';
import type { CardProduct } from '@/lib/product';
import ProductCell from './ProductCard';

const SIZES = '(max-width: 767px) 88vw, (max-width: 1023px) 40vw, (max-width: 1280px) 33vw, 405px';

export default function NewArrivalsRail({ items }: { items: (CardProduct | ProductCard)[] }) {
  const t = useT();
  const railRef = useRef<HTMLDivElement>(null);
  const [current, setCurrent] = useState(0);
  const total = items.length;

  // Thẻ đang hiện = thẻ hiện nhiều nhất trong khung carousel.
  useEffect(() => {
    const rail = railRef.current;
    if (!rail || items.length < 4 || typeof IntersectionObserver === 'undefined') return;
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

  if (total < 4) {
    return total ? (
      <div className="pgrid" role="region" aria-label={t.home.newRail}>
        {items.map((p, i) => <ProductCell key={p.id} p={p} priority={i === 0} sizes="(max-width: 560px) 100vw, 50vw" hideNewTag noHoverPhoto />)}
      </div>
    ) : null;
  }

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
          <ProductCell key={p.id} p={p} priority={i === 0} sizes={SIZES} hideNewTag noHoverPhoto ariaLabel={`${p.name}, ${t.home.railPos(i + 1, total)}`} />
        ))}
      </div>
      <div className="new-rail-nav">
        <p className="new-rail-pos" aria-hidden="true">
          {current + 1} / {total}
        </p>
        <button type="button" className="new-rail-btn" data-dir="prev" onClick={() => step(-1)} disabled={current === 0} aria-label={t.home.railPrev}>
          <Icon name="left" size={18} stroke={1.6} />
        </button>
        <button type="button" className="new-rail-btn" data-dir="next" onClick={() => step(1)} disabled={current >= total - 1} aria-label={t.home.railNext}>
          <Icon name="right" size={18} stroke={1.6} />
        </button>
      </div>
    </>
  );
}
