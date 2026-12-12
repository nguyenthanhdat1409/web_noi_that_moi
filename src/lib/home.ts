// Chỉ dùng ở server. Khối trang chủ từ CMS → khối hiển thị (CR trang chủ 12/2026):
//   - "Sản phẩm nổi bật" chế độ "Mới về" → newArrivals (sản phẩm có nhãn "Mới về", mới nhất trước; không có → ẩn).
//   - "Không gian" (spaces) → rooms: lưới "Chọn theo phòng", dữ liệu lấy từ CÙNG cấu hình menu "Theo phòng" (src/data/menu.ts).
//   - Ẩn hẳn một số khối (HIDDEN_ON_HOME bên dưới). Khối "Dòng thiết kế" (có Tủ sơn màu) đã bỏ – bug sheet STT 54, 55.
// Thứ tự khối vẫn do admin sắp trong CMS (Trang chủ → Bố cục).
import { NEW_ARRIVALS_DEFAULT, type HomeSection, type RoomCardData } from '@/data/home';
import { getHomeSections, type Locale } from './cms';
import { getHeaderMenu } from './menu';
import { EMPTY_FILTERS } from './catalog/filters';
import { searchProducts } from './catalog/search';

/** "Sản phẩm mới" trên trang chủ: 6 món (bug sheet STT 37). */
const NEW_LIMIT = 6;

/**
 * Khối KHÔNG hiển thị trên trang chủ (yêu cầu 12/2026), dù vẫn còn trong CMS:
 *   - "Bộ sưu tập nổi bật" (featuredCollections)
 *   - "Về Linh's" – "Giữ nét đẹp nhà Việt xưa, vừa vặn căn hộ hôm nay" (brandStory)
 *   - "Phong cách nội thất" (styles) – bug sheet STT 19
 *   - "Cảm hứng – Không gian sống" (journal) – bug sheet STT 19
 * Muốn hiện lại: bỏ loại khối khỏi danh sách này.
 */
const HIDDEN_ON_HOME: ReadonlySet<HomeSection['type']> = new Set(['featuredCollections', 'brandStory', 'styles', 'journal']);

export async function getHomeView({ draft = false, locale = 'vi' }: { draft?: boolean; locale?: Locale } = {}): Promise<HomeSection[]> {
  const sections = await getHomeSections({ draft, locale });
  const needsNew = sections.some((s) => s.type === 'featuredProducts' && s.data.source === 'new');
  const needsRooms = sections.some((s) => s.type === 'spaces');
  const [fresh, nav] = await Promise.all([
    needsNew ? searchProducts({ filters: { ...EMPTY_FILTERS, avail: ['new'], sort: 'newest' }, locale, pageSize: NEW_LIMIT }) : null,
    needsRooms ? getHeaderMenu(locale) : null,
  ]);
  // Cùng nguồn với menu "Theo phòng" (src/data/menu.ts): đủ 5 phòng (STT 53). Phòng chưa có ảnh → img rỗng → ô nền be.
  const rooms: RoomCardData[] = (nav?.rooms.rooms ?? []).map((r) => ({ title: r.title, href: r.href, img: r.imgCard || '', note: r.note }));

  const out: HomeSection[] = [];
  for (let i = 0; i < sections.length; i++) {
    const s = sections[i];
    if (HIDDEN_ON_HOME.has(s.type)) continue;
    if (s.type === 'featuredProducts' && s.data.source === 'new') {
      const items = fresh?.items ?? [];
      if (!items.length) continue; // chưa có hàng "Mới về" → ẩn cả khối, không để trống
      const viewAll = s.data.viewAll ?? NEW_ARRIVALS_DEFAULT.viewAll;
      out.push({ type: 'newArrivals', data: { heading: s.data.heading, viewAll, items } });
    } else if (s.type === 'spaces') {
      if (!rooms.length) continue;
      // Cả 5 phòng đã hiện ngay trong khối → bỏ link "Tất cả sản phẩm" dễ hiểu nhầm (bug sheet STT 39).
      out.push({ type: 'rooms', data: { kicker: s.data.kicker, heading: s.data.heading, viewAll: null, rooms } });
    } else {
      out.push(s);
    }
  }
  return out;
}
