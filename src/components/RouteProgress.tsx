'use client';
import { useEffect, useState } from 'react';
import { usePathname, useSearchParams } from 'next/navigation';

/**
 * Thanh tiến trình mảnh trên cùng khi bấm link chuyển trang (thay cho app/(frontend)/[lang]/loading.tsx).
 * loading.tsx bọc CẢ nội dung mọi trang trong Suspense → kể cả lần tải đầu, trình duyệt vẽ header + footer trước,
 * nội dung trang chỉ được chèn vào khi đã tải gần hết HTML (~2,4s trên 3G) → LCP trễ, footer bị đẩy (CLS ~0,2–0,4).
 * Component này chỉ hiện thanh khi đang chuyển trang, không giữ nội dung lại.
 * Đặt trong <Suspense fallback={null}> riêng (useSearchParams).
 */
export default function RouteProgress() {
  const pathname = usePathname();
  const search = useSearchParams()?.toString() ?? '';
  const [active, setActive] = useState(false);

  // Tới trang mới (đường dẫn hoặc query đổi) → tắt thanh.
  useEffect(() => setActive(false), [pathname, search]);

  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = (e.target as Element | null)?.closest?.('a[href]') as HTMLAnchorElement | null;
      if (!a || (a.target && a.target !== '_self') || a.hasAttribute('download')) return;
      const url = new URL(a.href, location.href);
      if (url.origin !== location.origin || url.pathname.startsWith('/api/') || url.pathname.startsWith('/admin')) return;
      if (url.pathname === location.pathname && url.search === location.search) return; // cùng trang / chỉ đổi #anchor
      setActive(true);
    };
    document.addEventListener('click', onClick);
    return () => document.removeEventListener('click', onClick);
  }, []);

  // Phòng khi điều hướng bị huỷ / lỗi: tự tắt sau 10 giây.
  useEffect(() => {
    if (!active) return;
    const id = setTimeout(() => setActive(false), 10000);
    return () => clearTimeout(id);
  }, [active]);

  return active ? <span className="route-loading-bar" role="progressbar" aria-label="Đang tải trang" /> : null;
}
