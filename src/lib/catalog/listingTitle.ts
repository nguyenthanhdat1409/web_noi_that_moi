/**
 * Tên mục menu ứng với bộ lọc đang xem. `titles`: "avail=new" → "Sản phẩm mới", "sort=popular" → "Bán chạy"…
 * Lọc theo tình trạng / giảm giá: giữ tên mục khi khách lọc thêm; bật cùng lúc nhiều mục → undefined (tiêu đề mặc định).
 * Sắp xếp: chỉ tính khi URL không có tham số nào khác (khách đổi thứ tự trong lúc lọc thì không đổi tiêu đề).
 */
export function listingTitle(params: Pick<URLSearchParams, 'get' | 'toString'>, titles: Record<string, string>): string | undefined {
  const filters = ['avail', 'sale'].filter((k) => params.get(k)).map((k) => `${k}=${params.get(k)}`);
  if (filters.length) return filters.length === 1 ? titles[filters[0]] : undefined;
  return titles[params.toString()];
}
