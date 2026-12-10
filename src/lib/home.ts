// Chỉ dùng ở server. Khối trang chủ từ CMS → khối hiển thị (CR trang chủ 12/2026):
//   - "Sản phẩm nổi bật" chế độ "Mới về" → newArrivals (sản phẩm có nhãn "Mới về", mới nhất trước; không có → ẩn).
//   - "Không gian" (spaces) → rooms: lưới "Chọn theo phòng", dữ liệu lấy từ CÙNG cấu hình menu "Theo phòng" (src/data/menu.ts).
//   - Ẩn hẳn một số khối (HIDDEN_ON_HOME bên dưới).
// Thứ tự khối vẫn do admin sắp trong CMS (Trang chủ → Bố cục).
import { NEW_ARRIVALS_DEFAULT, type HomeSection, type RoomCardData } from '@/data/home';
import { getHomeSections, type Locale } from './cms';
import { getHeaderMenu } from './menu';
import { EMPTY_FILTERS } from './catalog/filters';
import { searchProducts } from './catalog/search';
import { getCollections } from './catalog/collections';

/** "Sản phẩm mới" trên trang chủ: 6 món (bug sheet STT 37). */
const NEW_LIMIT = 6;

/**
 * "Dòng thiết kế" ngay sau "Chọn theo phòng" (bug sheet STT 45): banner lớn cho từng dòng, theo thứ tự này.
 * Dữ liệu = bộ sưu tập CMS cùng slug (tên, ảnh bìa, câu đầu của mô tả). Chưa có bộ sưu tập → bỏ; chưa có ảnh bìa →
 * banner chữ trên nền be (không tự lấy ảnh khác), admin thêm ảnh bìa ở Bộ sưu tập là hiện.
 */
const HOME_DESIGN_LINES = ['phan-nan', 'tay-nam-dong', 'tu-son-mau'];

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
  const [fresh, nav, cols] = await Promise.all([
    needsNew ? searchProducts({ filters: { ...EMPTY_FILTERS, avail: ['new'], sort: 'newest' }, locale, pageSize: NEW_LIMIT }) : null,
    needsRooms ? getHeaderMenu(locale) : null,
    getCollections(locale),
  ]);
  const lines = HOME_DESIGN_LINES.map((slug) => cols?.find((c) => c.slug === slug))
    .filter((c): c is NonNullable<typeof c> => !!c)
    .map((c) => ({ slug: c.slug, title: c.title, lead: c.lead, img: c.img, alt: c.alt, href: `/bo-suu-tap/${c.slug}` }));
  // Cùng nguồn với menu "Theo phòng" (src/data/menu.ts). Phòng chưa có ảnh → img rỗng → ô trống.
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
      if (lines.length) out.push({ type: 'designLines', data: { lines } });
    } else {
      out.push(s);
    }
  }
  return out;
}
