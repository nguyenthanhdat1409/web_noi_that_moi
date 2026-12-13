'use client';
import { useEffect } from 'react';
import { useSearchParams } from 'next/navigation';

/**
 * Đọc query string của URL và báo lên component cha. Đặt trong <Suspense fallback={null}> RIÊNG:
 * useSearchParams trên trang tĩnh (ISR) khiến Next bỏ render server tới Suspense gần nhất – để nó bọc cả lưới
 * sản phẩm thì server chỉ render được "fallback", tới khi JS chạy React THAY lưới mới (ảnh vẽ lại sau ~3 giây, lưới
 * nháy). Bọc riêng component rỗng này thì lưới + bộ lọc render thẳng ở server và được giữ nguyên khi hydrate.
 */
export default function SearchParamsSync({ onChange }: { onChange: (qs: string) => void }) {
  const qs = useSearchParams()?.toString() ?? '';
  useEffect(() => {
    onChange(qs);
    // Bỏ cờ ẩn lưới mặc định (đặt bởi script trong ProductListing khi URL có bộ lọc / sắp xếp).
    document.documentElement.removeAttribute('data-plist-wait');
  }, [qs, onChange]);
  return null;
}
