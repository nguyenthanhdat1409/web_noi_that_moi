'use client';
import { useT } from '@/components/i18n/LocaleProvider';
import Link from '@/components/i18n/Link';
import { useCallback, useEffect, useRef, useState } from 'react';
import { gsap } from 'gsap';
import { SPACES, type SpaceItem } from '@/data/home';
import Icon from './Icon';
import CmsImage, { CameraGlyph } from './CmsImage';

// Băng chuyền "Khám phá không gian": luôn hiện TRỌN số ảnh mỗi khung (3 desktop / 2 tablet / 1 mobile – xem
// .sc-card trong globals.css). Tự chạy theo từng bước một ảnh (khớp mép thẻ), không trôi liên tục để khỏi
// lộ ảnh bị cắt dở; tạm dừng khi rê chuột / chạm; không tự chạy nếu người dùng bật giảm chuyển động.
const AUTOPLAY_MS = 4000;

export default function SpacesCarousel({ items = SPACES }: { items?: SpaceItem[] }) {
  const t = useT();
  const trackRef = useRef<HTMLDivElement>(null);
  const pausedRef = useRef(false);
  const [canPrev, setCanPrev] = useState(false);
  const [canNext, setCanNext] = useState(true);

  const syncArrows = useCallback(() => {
    const el = trackRef.current;
    if (!el) return;
    setCanPrev(el.scrollLeft > 4);
    setCanNext(el.scrollLeft < el.scrollWidth - el.clientWidth - 4);
  }, []);

  /** Bước = 1 thẻ + khoảng cách (đọc từ layout thật để đúng ở mọi khổ màn hình). */
  const stepOf = (el: HTMLDivElement) => {
    const cards = el.querySelectorAll<HTMLElement>('.sc-card');
    if (cards.length > 1) return cards[1].offsetLeft - cards[0].offsetLeft;
    return cards[0]?.offsetWidth ?? el.clientWidth;
  };

  const scrollToX = useCallback(
    (x: number) => {
      const el = trackRef.current;
      if (!el) return;
      const max = el.scrollWidth - el.clientWidth;
      // Tắt snap trong lúc tween để trình duyệt không giật về mép cũ.
      el.style.scrollSnapType = 'none';
      gsap.to(el, {
        scrollLeft: Math.max(0, Math.min(max, x)),
        duration: 0.65,
        ease: 'power3.out',
        onUpdate: syncArrows,
        onComplete: () => {
          el.style.scrollSnapType = '';
          syncArrows();
        },
      });
    },
    [syncArrows],
  );

  const move = useCallback(
    (dir: 'prev' | 'next') => {
      const el = trackRef.current;
      if (!el) return;
      const step = stepOf(el);
      const idx = Math.round(el.scrollLeft / step) + (dir === 'next' ? 1 : -1);
      scrollToX(idx * step);
    },
    [scrollToX],
  );

  useEffect(() => {
    const el = trackRef.current;
    if (!el) return;
    syncArrows();
    el.addEventListener('scroll', syncArrows, { passive: true });
    const ro = new ResizeObserver(syncArrows);
    ro.observe(el);

    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const timer = reduce
      ? null
      : window.setInterval(() => {
          if (pausedRef.current || document.hidden) return;
          const atEnd = el.scrollLeft >= el.scrollWidth - el.clientWidth - 4;
          if (atEnd) scrollToX(0);
          else move('next');
        }, AUTOPLAY_MS);

    return () => {
      el.removeEventListener('scroll', syncArrows);
      ro.disconnect();
      if (timer) window.clearInterval(timer);
    };
  }, [syncArrows, scrollToX, move]);

  const pause = () => { pausedRef.current = true; };
  const resume = () => { pausedRef.current = false; };

  return (
    <div
      className="sc-wrap"
      onMouseEnter={pause}
      onMouseLeave={resume}
      onTouchStart={pause}
      onTouchEnd={resume}
    >
      <button
        className="sc-btn sc-btn-prev"
        onClick={() => move('prev')}
        disabled={!canPrev}
        aria-label={t.home.prevSpace}
      >
        <Icon name="left" size={18} stroke={2} />
      </button>

      <div ref={trackRef} className="sc-track">
        {items.map((s, i) => (
          <Link key={`${s.name}-${i}`} href={s.href} className="sc-card card">
            {s.img ? (
              <span className={`sc-img sc-img-photo${s.cutout ? ' cutout' : ''}`}>
                <CmsImage src={s.img} alt={s.alt} sizes="(max-width: 760px) 92vw, (max-width: 1024px) 46vw, 380px" />
              </span>
            ) : (
              <span className="sc-img space-img-empty">
                <CameraGlyph size={30} />
                <span className="space-img-label">{t.common.imageComing}</span>
              </span>
            )}
            <span className="sc-name card-title">{s.name}</span>
          </Link>
        ))}
      </div>

      <button
        className="sc-btn sc-btn-next"
        onClick={() => move('next')}
        disabled={!canNext}
        aria-label={t.home.nextSpace}
      >
        <Icon name="right" size={18} stroke={2} />
      </button>
    </div>
  );
}
