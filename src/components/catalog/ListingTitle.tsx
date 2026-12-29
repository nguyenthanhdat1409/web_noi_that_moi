'use client';
import { useSearchParams } from 'next/navigation';
import { listingTitle } from '@/lib/catalog/listingTitle';

/**
 * Tiêu đề trang /san-pham theo bộ lọc trên URL (khách vào từ "Sản phẩm mới" hoặc lối tắt cuối menu).
 * Đặt trong <Suspense fallback={title}>: trang tĩnh (ISR) vẫn render tiêu đề mặc định ở server.
 */
export default function ListingTitle({ title, titles }: { title: string; titles: Record<string, string> }) {
  return listingTitle(useSearchParams() ?? new URLSearchParams(), titles) ?? title;
}
