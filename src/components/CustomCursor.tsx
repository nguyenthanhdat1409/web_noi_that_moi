'use client';
import { useEffect, useRef } from 'react';
import { gsap } from 'gsap';

// Con trỏ tuỳ biến (chỉ máy có chuột, không bật "giảm chuyển động").
// - quickTo: một tween dùng lại cho mỗi trục, thay vì tạo 2 tween mới ở MỖI lần di chuột (trước đây ~120 tween/giây).
// - Bắt hover bằng uỷ quyền sự kiện (pointerover/pointerout trên document) thay cho MutationObserver quét lại toàn bộ
//   link/nút và gắn lại listener mỗi khi DOM đổi (slide hero, carousel, React render…) – nguồn giật chính khi cuộn.
const HOVER_SEL = 'a, button, [role="tab"], .card';

export default function CustomCursor() {
  const dotRef = useRef<HTMLDivElement>(null);
  const ringRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const dot = dotRef.current;
    const ring = ringRef.current;
    if (!dot || !ring) return;
    if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    document.documentElement.style.cursor = 'none';

    const dotX = gsap.quickTo(dot, 'x', { duration: 0.1, ease: 'power3.out' });
    const dotY = gsap.quickTo(dot, 'y', { duration: 0.1, ease: 'power3.out' });
    const ringX = gsap.quickTo(ring, 'x', { duration: 0.45, ease: 'power3.out' });
    const ringY = gsap.quickTo(ring, 'y', { duration: 0.45, ease: 'power3.out' });

    const onMove = (e: PointerEvent) => {
      dotX(e.clientX);
      dotY(e.clientY);
      ringX(e.clientX);
      ringY(e.clientY);
    };

    let hovering = false;
    const setHover = (on: boolean) => {
      if (on === hovering) return;
      hovering = on;
      gsap.to(ring, on ? { scale: 2.2, opacity: 0.5, duration: 0.3, ease: 'power2.out', overwrite: 'auto' } : { scale: 1, opacity: 1, duration: 0.4, ease: 'power2.out', overwrite: 'auto' });
      gsap.to(dot, { scale: on ? 0.4 : 1, duration: 0.3, overwrite: 'auto' });
    };
    const target = (n: EventTarget | null) => (n instanceof Element ? n.closest(HOVER_SEL) : null);
    const onOver = (e: PointerEvent) => setHover(Boolean(target(e.target)));
    const onOut = (e: PointerEvent) => {
      if (!target(e.relatedTarget)) setHover(false);
    };

    window.addEventListener('pointermove', onMove, { passive: true });
    document.addEventListener('pointerover', onOver, { passive: true });
    document.addEventListener('pointerout', onOut, { passive: true });

    return () => {
      window.removeEventListener('pointermove', onMove);
      document.removeEventListener('pointerover', onOver);
      document.removeEventListener('pointerout', onOut);
      gsap.killTweensOf([dot, ring]);
      document.documentElement.style.cursor = '';
    };
  }, []);

  return (
    <>
      <div ref={dotRef} className="cursor-dot" aria-hidden="true" />
      <div ref={ringRef} className="cursor-ring" aria-hidden="true" />
    </>
  );
}
