// Bộ lọc "Danh mục" của trang phòng chia nhóm (bug sheet STT 20). Thuần TypeScript để test được.
import { MIN_ROOM_CAT_PRODUCTS, ROOM_FILTER_GROUPS, type RoomSlug } from '@/data/catalog';
import type { Locale } from '../i18n/config';

export type FacetCategory = {
  slug: string;
  title: string;
  /** Tên nhóm nhỏ trên trang phòng (vd. "Sofa và ghế"); trống = món chính không cần tên nhóm. */
  group?: string;
  /** Món đi kèm (đèn, tranh…): xếp sau cùng, hiện nhãn "Đi kèm". */
  extra?: boolean;
};

/**
 * Danh mục để lọc trên trang phòng, theo nhóm của ROOM_FILTER_GROUPS.
 * - `roomSlugs`: danh mục của phòng (CMS Menu "Theo phòng" hoặc mặc định). Danh mục admin thêm mà chưa có
 *   trong nhóm nào → xếp vào nhóm món chính đầu tiên.
 * - `counts`: số sản phẩm của phòng thuộc từng danh mục; dưới MIN_ROOM_CAT_PRODUCTS thì ẩn.
 */
export function groupRoomCategories(
  room: RoomSlug,
  roomSlugs: string[],
  titles: Record<string, string>,
  counts: Record<string, number>,
  locale: Locale,
  min = MIN_ROOM_CAT_PRODUCTS,
): FacetCategory[] {
  const groups = ROOM_FILTER_GROUPS[room].map((g) => ({ ...g, cats: [...g.cats] }));
  const known = new Set(groups.flatMap((g) => g.cats));
  const main = groups.find((g) => !g.extra) ?? groups[0];
  for (const slug of roomSlugs) if (!known.has(slug)) { main.cats.push(slug); known.add(slug); }
  groups.sort((a, b) => Number(!!a.extra) - Number(!!b.extra));
  const out: FacetCategory[] = [];
  const seen = new Set<string>();
  for (const g of groups) {
    const label = locale === 'en' ? g.en : g.title;
    for (const slug of g.cats) {
      if (seen.has(slug) || !titles[slug] || (counts[slug] ?? 0) < min) continue;
      seen.add(slug);
      out.push({ slug, title: titles[slug], ...(label ? { group: label } : {}), ...(g.extra ? { extra: true } : {}) });
    }
  }
  return out;
}
