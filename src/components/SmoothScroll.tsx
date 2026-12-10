'use client';
import { useEffect, useRef } from 'react';
import { usePathname } from 'next/navigation';
import Lenis from 'lenis';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

export default function SmoothScroll({ children }: { children: React.ReactNode }) {
  const lenisRef = useRef<Lenis | null>(null);
  const pathname = usePathname();

  useEffect(() => {
    const lenis = new Lenis({
      duration: 1.3,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      orientation: 'vertical',
      smoothWheel: true,
      touchMultiplier: 1.4,
    });
    lenisRef.current = lenis;

    // Kết nối Lenis với GSAP ticker để ScrollTrigger đồng bộ.
    // Giữ cùng một tham chiếu hàm để gỡ ra được khi unmount.
    const raf = (time: number) => lenis.raf(time * 1000);
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add(raf);
    gsap.ticker.lagSmoothing(0);

    return () => {
      gsap.ticker.remove(raf);
      lenis.destroy();
      lenisRef.current = null;
    };
  }, []);

  // Khi chuyển trang: dừng quán tính cuộn của trang cũ và đưa về đầu trang ngay,
  // nếu không Lenis sẽ tiếp tục cuộn trang mới tới vị trí cũ (gây giật).
  // Sau đó tính lại vị trí các ScrollTrigger cho nội dung mới.
  useEffect(() => {
    const lenis = lenisRef.current;
    if (lenis && !window.location.hash) {
      lenis.stop();
      lenis.scrollTo(0, { immediate: true, force: true });
      lenis.start();
    }
    const id = requestAnimationFrame(() => {
      lenis?.resize();
      ScrollTrigger.refresh();
    });

    // Vào trang bằng link có anchor (vd. /#chon-theo-phong từ trang khác – bug sheet STT 52): khi trang đã render và tải xong
    // (ảnh, font, ScrollTrigger ổn định) đưa mục về đúng vị trí – thử lại vài lần vì khi chuyển trang phía client
    // URL / nội dung mới có thể cập nhật sau effect này. Dừng nếu người dùng tự cuộn (wheel / chạm / phím).
    // Vị trí trừ chiều cao header dính nhờ html { scroll-padding-top }.
    const timers: ReturnType<typeof setTimeout>[] = [];
    let userMoved = false;
    const stop = () => { userMoved = true; };
    const align = () => {
      const hash = window.location.hash;
      if (userMoved || hash.length < 2) return;
      const el = document.getElementById(decodeURIComponent(hash.slice(1)));
      if (!el) return;
      const pad = parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0;
      if (Math.abs(el.getBoundingClientRect().top - pad) > 8) {
        lenis?.scrollTo(el, { immediate: true, force: true }); // Lenis đã tự trừ scroll-padding-top
        if (Math.abs(el.getBoundingClientRect().top - pad) > 8) el.scrollIntoView({ block: 'start', behavior: 'auto' });
      }
    };
    const schedule = () => { for (const ms of [150, 500, 1200]) timers.push(setTimeout(align, ms)); };
    window.addEventListener('wheel', stop, { passive: true, once: true });
    window.addEventListener('touchstart', stop, { passive: true, once: true });
    window.addEventListener('keydown', stop, { once: true });
    if (document.readyState === 'complete') schedule();
    else window.addEventListener('load', schedule, { once: true });
    return () => {
      cancelAnimationFrame(id);
      timers.forEach(clearTimeout);
      window.removeEventListener('load', schedule);
      window.removeEventListener('wheel', stop);
      window.removeEventListener('touchstart', stop);
      window.removeEventListener('keydown', stop);
    };
  }, [pathname]);

  return <>{children}</>;
}
