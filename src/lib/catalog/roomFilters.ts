// Bộ lọc "Danh mục" của trang phòng chia nhóm (bug sheet STT 20). Thuần TypeScript để test được.
import { MIN_ROOM_CAT_PRODUCTS, ROOM_FILTER_FIXED, ROOM_FILTER_GROUPS, ROOM_GROUPS, ROOM_SLUGS, roomFilterSlugs, type RoomSlug } from '@/data/catalog';
import type { MegaGroup } from '@/data/site';
import type { Locale } from '../i18n/config';

/** Danh mục trong menu CMS, dùng mặc định khi phòng chưa cấu hình. */
export function menuCategorySlugs(room: string, mega: Pick<MegaGroup, 'href' | 'items'>[]): string[] {
  const group = mega.find((g) => g.href.replace(/\/$/, '') === `/${room}`);
  const fromCms = (group?.items ?? [])
    .map((it) => (typeof it === 'string' ? '' : it.href ?? ''))
    .map((href) => /^\/danh-muc\/([a-z0-9-]+)\/?$/.exec(href)?.[1])
    .filter((x): x is string => !!x);
  return fromCms.length ? [...new Set(fromCms)] : ROOM_GROUPS.find((r) => r.slug === room)?.cats ?? [];
}

/** Quy tắc cũ bao gồm cả nhóm đi kèm và danh mục con. Dùng chung cho truy vấn và dry run. */
export function legacyRoomCategories(mega: Pick<MegaGroup, 'href' | 'items'>[], bySlug: Record<string, number[]>) {
  const result = {} as Record<RoomSlug, number[]>;
  for (const room of ROOM_SLUGS) {
    const slugs = [...menuCategorySlugs(room, mega), ...roomFilterSlugs(room)];
    result[room] = [...new Set(slugs.flatMap((slug) => bySlug[slug] ?? []))];
  }
  return result;
}

/** null = bỏ qua sản phẩm đã gán phòng, [] = cần người duyệt chọn phòng. */
export function suggestLegacyRooms(
  product: { rooms?: unknown; categories?: unknown },
  fallback: Record<RoomSlug, number[]>,
): RoomSlug[] | null {
  if (Array.isArray(product.rooms) && product.rooms.length) return null;
  const categories: unknown[] = Array.isArray(product.categories) ? product.categories : [];
  const ids = new Set(categories.map((c) => Number(c && typeof c === 'object' && 'id' in c ? c.id : c)));
  return ROOM_SLUGS.filter((room) => fallback[room].some((id) => ids.has(id)));
}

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
 * - `counts`: số sản phẩm của phòng thuộc từng danh mục; dưới MIN_ROOM_CAT_PRODUCTS thì ẩn, trừ mục `pinned`.
 */
export function groupRoomCategories(
  room: RoomSlug,
  roomSlugs: string[],
  titles: Record<string, string>,
  counts: Record<string, number>,
  locale: Locale,
  min = MIN_ROOM_CAT_PRODUCTS,
): FacetCategory[] {
  const fixed = ROOM_FILTER_FIXED[room];
  if (fixed) return fixed.filter((slug) => titles[slug]).map((slug) => ({ slug, title: titles[slug] }));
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
      if (seen.has(slug) || !titles[slug] || ((counts[slug] ?? 0) < min && !g.pinned?.includes(slug))) continue;
      seen.add(slug);
      out.push({ slug, title: titles[slug], ...(label ? { group: label } : {}), ...(g.extra ? { extra: true } : {}) });
    }
  }
  return out;
}
