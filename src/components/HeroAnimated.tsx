'use client';
import { useT } from '@/components/i18n/LocaleProvider';
import Link from '@/components/i18n/Link';
import { useEffect, useRef, useState, type TouchEvent } from 'react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { HERO_DEFAULT, type HeroData } from '@/data/home';
import { withEm } from './Em';
import BookingButton from './BookingButton';
import ImageSlot from './ImageSlot';
import { safeImageUrl } from '@/lib/roomImages';
import styles from './HeroAnimated.module.css';

gsap.registerPlugin(ScrollTrigger);


const INTERVAL = 5000; // ms mỗi slide

/** Mô tả rút gọn cho điện thoại (bug sheet STT 32): câu đầu, cắt trước dấu gạch "–" → "Gỗ trầm màu, tay nắm đồng, đường chạm mềm." */
export function shortLead(text: string): string {
  const first = text.split(/(?<=[.!?])\s+/)[0] ?? text;
  const clause = first.split(/\s+[–—-]\s+/)[0].trim().replace(/[.,;:!?]+$/, '');
  return clause ? `${clause}.` : text;
}

/**
 * Dòng nhỏ (kicker) trên điện thoại: chỉ giữ ý đầu + "từ <năm>" (bug sheet STT 44),
 * vd. "Nội thất gỗ · Phường An Khánh, TP.HCM từ 2020" → "Nội thất gỗ · Từ 2020".
 */
export function shortKicker(text: string): string {
  const parts = text.split('·').map((x) => x.trim()).filter(Boolean);
  if (parts.length < 2) return text;
  const year = text.match(/\b(từ|since)\s+(\d{4})\b/i);
  if (!year) return parts[0];
  const since = year[1].charAt(0).toUpperCase() + year[1].slice(1).toLowerCase();
  return `${parts[0]} · ${since} ${year[2]}`;
}

export default function HeroAnimated({ data = HERO_DEFAULT }: { data?: HeroData }) {
  const t = useT();
  const valid = data.slides.filter(slide => safeImageUrl(slide?.src));
  const SLIDES = valid.length ? valid : [{ src: '/images/hero.webp', alt: '' }];
  const [current, setCurrent] = useState(0);
  const slidesRef = useRef<(HTMLDivElement | null)[]>([]);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const kickerRef = useRef<HTMLParagraphElement>(null);
  const h1Ref = useRef<HTMLHeadingElement>(null);
  const leadRef = useRef<HTMLParagraphElement>(null);
  const actionsRef = useRef<HTMLDivElement>(null);
  const picksRef = useRef<HTMLDivElement>(null);
  const heroRef = useRef<HTMLElement>(null);
  // Không tự chuyển slide: người dùng đã chạm / vuốt, hoặc bật "giảm chuyển động" / tiết kiệm dữ liệu.
  const pausedRef = useRef(false);
  const touchX = useRef<number | null>(null);
  // Ảnh slide 2..n chỉ tải sau khi trang tải xong (rảnh) → ảnh đầu (LCP) không phải chia băng thông.
  const [restReady, setRestReady] = useState(false);
  useEffect(() => {
    if (SLIDES.length < 2) return;
    let idle: number | undefined;
    const go = () => {
      const ric = (window as Window & { requestIdleCallback?: (cb: () => void, o?: { timeout: number }) => number }).requestIdleCallback;
      if (ric) idle = ric(() => setRestReady(true), { timeout: 2500 });
      else idle = window.setTimeout(() => setRestReady(true), 300);
    };
    if (document.readyState === 'complete') go();
    else window.addEventListener('load', go, { once: true });
    return () => {
      window.removeEventListener('load', go);
      if (idle !== undefined) {
        const cic = (window as Window & { cancelIdleCallback?: (id: number) => void }).cancelIdleCallback;
        if (cic) cic(idle);
        else clearTimeout(idle);
      }
    };
  }, [SLIDES.length]);

  // Auto-play
  const startTimer = () => {
    if (timerRef.current) clearTimeout(timerRef.current);
    if (pausedRef.current || SLIDES.length < 2) return;
    timerRef.current = setTimeout(() => {
      setCurrent((c) => (c + 1) % SLIDES.length);
    }, INTERVAL);
  };

  // Khi current thay đổi → cross-fade từ slide ĐANG HIỆN (không giả định là current - 1: bấm chấm / vuốt lùi) + reset timer.
  const shownRef = useRef(0);
  useEffect(() => {
    const prev = shownRef.current;
    shownRef.current = current;
    const prevEl = slidesRef.current[prev];
    const curEl = slidesRef.current[current];
    if (prev !== current && prevEl && curEl) {
      SLIDES.forEach((_, i) => {
        const el = slidesRef.current[i];
        if (el && i !== prev && i !== current) gsap.set(el, { opacity: 0 });
      });
      gsap.to(prevEl, { opacity: 0, scale: 1, duration: 1.2, ease: 'power2.inOut' });
      gsap.fromTo(curEl,
        { opacity: 0, scale: 1.06 },
        { opacity: 1, scale: 1, duration: 1.4, ease: 'power2.inOut' }
      );
    }

    startTimer();
    return () => { if (timerRef.current) clearTimeout(timerRef.current); };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [current]);

  // Text intro animation khi load trang
  useEffect(() => {
    const saveData = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches || saveData) {
      pausedRef.current = true;
      if (timerRef.current) clearTimeout(timerRef.current);
    }
    // Set trạng thái ban đầu cho các slides
    SLIDES.forEach((_, i) => {
      const el = slidesRef.current[i];
      if (el) gsap.set(el, { opacity: i === 0 ? 1 : 0, scale: i === 0 ? 1 : 1.06 });
    });

    // Chữ hero + 3 sản phẩm nổi bật hiện dần bằng CSS (globals.css: .hero-copy > *, .hero-picks .pick) – chạy ngay từ
    // lần vẽ đầu, không chờ tải JS; trước đây chữ bị ẩn (opacity 0) tới khi GSAP chạy → chậm 1–3 giây trên điện thoại.

    // Parallax trên toàn bộ hero bg – chỉ máy tính / tablet (điện thoại: ảnh nằm trên khối chữ, không trượt).
    if (window.matchMedia('(min-width: 768px)').matches) gsap.to('.hero-slides', {
      yPercent: 16,
      ease: 'none',
      scrollTrigger: {
        trigger: '.hero',
        start: 'top top',
        end: 'bottom top',
        scrub: true,
      },
    });

    return () => { if (timerRef.current) clearTimeout(timerRef.current); };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleDot = (i: number) => {
    if (timerRef.current) clearTimeout(timerRef.current);
    setCurrent(i);
  };

  // Vuốt ngang trên ảnh để đổi slide (điện thoại); chạm vào là dừng tự chuyển.
  const onTouchStart = (e: TouchEvent) => {
    pausedRef.current = true;
    if (timerRef.current) clearTimeout(timerRef.current);
    touchX.current = e.touches[0]?.clientX ?? null;
  };
  const onTouchEnd = (e: TouchEvent) => {
    const x0 = touchX.current;
    touchX.current = null;
    const x1 = e.changedTouches[0]?.clientX;
    if (x0 == null || x1 == null || Math.abs(x1 - x0) < 40 || SLIDES.length < 2) return;
    setCurrent((c) => (x1 < x0 ? c + 1 : c - 1 + SLIDES.length) % SLIDES.length);
  };

  return (
    <section ref={heroRef} className={`hero ${styles.hero}`}>
      {/* Slideshow background */}
      <div className="hero-slides" aria-hidden="true" onTouchStart={onTouchStart} onTouchEnd={onTouchEnd}>
        {SLIDES.map((slide, i) => (
          <div
            key={i}
            ref={(el) => { slidesRef.current[i] = el; }}
            className="hero-slide"
          >
            {(i === 0 || restReady || i === current) && (
              <ImageSlot src={slide.src} fallback={['/images/hero.webp']} alt={slide.alt}
                priority={i === 0} sizes="100vw" className="hero-img" />
            )}
          </div>
        ))}
      </div>

      <div className="hero-veil" aria-hidden="true" />

      {/* Dots */}
      {SLIDES.length > 1 && <div className="hero-dots" aria-label={t.home.chooseSlide}>
        {SLIDES.map((_, i) => (
          <button
            key={i}
            className={`hero-dot${i === current ? ' hero-dot-active' : ''}`}
            onClick={() => handleDot(i)}
            aria-label={t.home.slide(i + 1)}
            aria-pressed={i === current}
          />
        ))}
      </div>}

      {/* Content */}
      <div className="wrap hero-in">
        <div className="hero-copy">
          <p ref={kickerRef} className="kicker">
            <span className="kicker-full">{data.kicker}</span>
            <span className="kicker-short">{shortKicker(data.kicker)}</span>
          </p>
          <h1 ref={h1Ref} className="display">
            {withEm(data.heading)}
          </h1>
          <p ref={leadRef} className="lead">
            <span className="lead-full">{data.subheading}</span>
            <span className="lead-short">{shortLead(data.subheading)}</span>
          </p>
          <div ref={actionsRef} className="actions">
            {data.buttons.map((b, i) =>
              b.kind === 'booking' ? (
                <BookingButton key={i} className={b.className}>{b.label}</BookingButton>
              ) : b.external ? (
                <a key={i} href={b.href} className={b.className} target="_blank" rel="noopener noreferrer">{b.label}</a>
              ) : (
                <Link key={i} href={b.href || '#'} className={b.className}>
                  {b.label}
                </Link>
              ),
            )}
          </div>
        </div>
        {data.picks.length > 0 && (
        <div ref={picksRef} className="hero-picks desk-only">
          <p className="kicker small">{data.picksHeading}</p>
          <div className="hero-picks-row">
            {data.picks.map((p, i) => (
              <Link key={`${p.code}-${i}`} href={p.href} className="pick">
                <span className="pick-img">
                  <ImageSlot src={p.img} alt={p.alt || p.name} sizes="56px" />
                </span>
                <span className="pick-name">{p.name}</span>
                <span className="pick-meta">{p.price ? <b className="pick-price">{p.price}</b> : t.common.contactPrice}</span>
              </Link>
            ))}
          </div>
        </div>
        )}
      </div>
    </section>
  );
}
