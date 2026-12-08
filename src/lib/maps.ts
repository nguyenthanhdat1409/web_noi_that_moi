// Link Google Maps của showroom (thuần, dùng chung server/client).
//
// Không dựa vào toạ độ: toạ độ cũ lệch ~100m khỏi 67 Xuân Thuỷ và bản đồ nhúng viết tay (pb=… 0x0:0x0) không có ghim.
// Tìm theo "Tên + Địa chỉ" thì Google ra đúng trang doanh nghiệp (Linh's Furniture, 67 Xuân Thuỷ, có đánh giá),
// nên mọi link đều tạo từ hai trường này trong CMS (Cài đặt doanh nghiệp) → đổi địa chỉ là bản đồ đổi theo.

/** Link mặc định cũ (theo toạ độ) – coi như "chưa đặt" để dùng link tự tạo. */
export const LEGACY_MAPS_URL = 'https://www.google.com/maps/place/Linh%27s+Furniture/@10.803745,106.7313128,17z';

type SiteLike = { name: string; address: string; maps?: string | null };

export const mapsQuery = (site: SiteLike) => [site.name, site.address].map((x) => x?.trim()).filter(Boolean).join(', ');

export function mapsLinks(site: SiteLike, locale: 'vi' | 'en' = 'vi') {
  const q = encodeURIComponent(mapsQuery(site));
  const custom = site.maps?.trim();
  return {
    /** Trang địa điểm (JSON-LD hasMap, "Mở trong Maps"): link admin tự dán nếu có, không thì tự tạo. */
    place: custom && custom !== LEGACY_MAPS_URL ? custom : `https://www.google.com/maps/search/?api=1&query=${q}`,
    /** Chỉ đường tới showroom (điện thoại mở app Google Maps). */
    directions: `https://www.google.com/maps/dir/?api=1&destination=${q}`,
    /** Bản đồ nhúng có ghim + thẻ doanh nghiệp. */
    embed: `https://www.google.com/maps?q=${q}&hl=${locale}&z=17&output=embed`,
  };
}
