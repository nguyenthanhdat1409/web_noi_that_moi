'use client';
import { useSearchParams } from 'next/navigation';

/**
 * Tiêu đề trang /san-pham theo bộ lọc trên URL: chỉ lọc tình trạng "Mới về" (mục "Sản phẩm mới" trên menu) → `fresh`.
 * Đặt trong <Suspense fallback={title}>: trang tĩnh (ISR) vẫn render tiêu đề mặc định ở server.
 */
export default function ListingTitle({ title, fresh }: { title: string; fresh: string }) {
  return useSearchParams()?.get('avail') === 'new' ? fresh : title;
}
