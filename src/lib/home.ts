// Chỉ dùng ở server. Khối trang chủ từ CMS → khối hiển thị (CR trang chủ 12/2026):
//   - "Sản phẩm nổi bật" chế độ "Mới về" → newArrivals (sản phẩm có nhãn "Mới về", mới nhất trước; không có → ẩn).
//   - "Không gian" (spaces) → rooms: lưới "Chọn theo phòng", dữ liệu lấy từ CÙNG Menu "Theo phòng" với header.
//   - "Bộ sưu tập nổi bật" + "Phong cách" đứng liền nhau → một dải collectionsStrip.
// Thứ tự khối vẫn do admin sắp trong CMS (Trang chủ → Bố cục).
import { NEW_ARRIVALS_DEFAULT, type HomeSection, type RoomCardData } from '@/data/home';
import { getHomeSections, getNavigationData, type Locale } from './cms';
import { EMPTY_FILTERS } from './catalog/filters';
import { searchProducts } from './catalog/search';

const NEW_LIMIT = 8;

export async function getHomeView({ draft = false, locale = 'vi' }: { draft?: boolean; locale?: Locale } = {}): Promise<HomeSection[]> {
  const sections = await getHomeSections({ draft, locale });
  const needsNew = sections.some((s) => s.type === 'featuredProducts' && s.data.source === 'new');
  const needsRooms = sections.some((s) => s.type === 'spaces');
  const [fresh, nav] = await Promise.all([
    needsNew ? searchProducts({ filters: { ...EMPTY_FILTERS, avail: ['new'], sort: 'newest' }, locale, pageSize: NEW_LIMIT }) : null,
    needsRooms ? getNavigationData(locale) : null,
  ]);
  const rooms: RoomCardData[] = (nav?.mega ?? []).map((g) => ({ title: g.title, href: g.href, img: g.imgCard || g.img, note: g.note ?? '' }));

  const out: HomeSection[] = [];
  for (let i = 0; i < sections.length; i++) {
    const s = sections[i];
    if (s.type === 'featuredProducts' && s.data.source === 'new') {
      const items = fresh?.items ?? [];
      if (!items.length) continue; // chưa có hàng "Mới về" → ẩn cả khối, không để trống
      const viewAll = s.data.viewAll ?? NEW_ARRIVALS_DEFAULT.viewAll;
      out.push({ type: 'newArrivals', data: { heading: s.data.heading, viewAll, items } });
    } else if (s.type === 'spaces') {
      if (!rooms.length) continue;
      out.push({ type: 'rooms', data: { kicker: s.data.kicker, heading: s.data.heading, viewAll: s.data.viewAll, rooms } });
    } else if (s.type === 'featuredCollections' && sections[i + 1]?.type === 'styles') {
      const next = sections[++i] as Extract<HomeSection, { type: 'styles' }>;
      out.push({ type: 'collectionsStrip', data: { collections: s.data, styles: next.data } });
    } else {
      out.push(s);
    }
  }
  return out;
}
