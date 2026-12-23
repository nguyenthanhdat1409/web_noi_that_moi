// Thông tin dùng chung toàn web. Sau này lấy từ admin (Payload CMS → Global "Cài đặt doanh nghiệp").
import { mapsLinks } from '@/lib/maps';
import { PRODUCT_GROUPS, ROOM_GROUPS, categoryPath } from './catalog';
import { footerColumns, roomNote } from './menu';

const catTitle = (slug: string) => PRODUCT_GROUPS.flatMap((g) => g.items).find((c) => c.slug === slug)?.title ?? slug;

export const SITE = {
  name: "Linh's Furniture",
  url: 'https://linhfurniture.com',
  aboutHighlights: undefined as { number: string; label: string }[] | undefined,
  warrantyMonths: null as number | null,
  foundingYear: null as number | null,
  company: 'Công ty TNHH Một Thành Viên Đồ Gỗ Linh',
  taxId: '0319174441',
  phone: '0902317767',
  phoneDisplay: '0902 317 767',
  email: 'linhnguyen@linhfurniture.com',
  /** Email phụ (CMS: Cài đặt doanh nghiệp → Liên hệ → Email phụ), hiện thêm ở trang Liên hệ. Trống = ẩn. */
  emailAlt: '',
  zalo: 'https://zalo.me/0902317767',
  maps: 'https://www.google.com/maps/place/Linh%27s+Furniture/@10.803745,106.7313128,17z',
  address: '67 Xuân Thuỷ, Phường An Khánh, TP.HCM',
  addressShort: '67 Xuân Thuỷ, Phường An Khánh, TP.HCM',
  geo: { lat: 10.803745, lng: 106.7313128 },
  facebook: 'https://www.facebook.com/linhsfurniture/',
  instagram: 'https://www.instagram.com/linhfurniture67/',
  promo: 'Miễn phí giao và lắp đặt từ 1 triệu tại Quận 1–12 và Bình Thạnh · Ghé showroom 67 Xuân Thuỷ, Phường An Khánh, TP.HCM',
  /** Tự tạo từ tên + địa chỉ (src/lib/maps.ts); mapSiteSettings tính lại theo dữ liệu CMS. */
  directions: '',
  mapEmbed: '',
  /** Logo "Đã thông báo Bộ Công Thương" (CMS: Cài đặt doanh nghiệp → Bộ Công Thương). Trống = ẩn. */
  moitLogo: '',
  moitUrl: '',
};
{
  const l = mapsLinks(SITE);
  SITE.maps = l.place;
  SITE.directions = l.directions;
  SITE.mapEmbed = l.embed;
}

// Giờ mở cửa theo thứ trong tuần (0 = Chủ nhật).
export const HOURS: Record<number, { open: number; close: number } | null> = {
  0: { open: 9, close: 18 },
  1: { open: 9, close: 19 },
  2: { open: 9, close: 19 },
  3: { open: 9, close: 19 },
  4: { open: 9, close: 19 },
  5: { open: 9, close: 19 },
  6: { open: 9, close: 19 },
};
export const HOURS_TEXT = 'Thứ 2 – Thứ 7: 9:00 – 19:00 · Chủ nhật: 9:00 – 18:00';

/**
 * Menu chính (sau 3 menu xổ xuống cố định: Sản phẩm · Theo phòng · Bộ sưu tập).
 * "Về chúng tôi" tự xổ xuống (Câu chuyện · Liên hệ · Thương hiệu khác) → "Liên hệ" không nằm trên thanh menu.
 */
export const NAV = [
  { label: 'Cảm hứng', href: '/cam-hung' },
  { label: 'Về chúng tôi', href: '/ve-chung-toi' },
];

/** Menu "Theo phòng" mặc định (CMS: Menu điều hướng → Menu "Theo phòng"). Mục con = danh mục loại thuộc phòng. */
export const MEGA: MegaGroup[] = ROOM_GROUPS.map((r) => ({
  title: r.title,
  href: `/${r.slug}`,
  note: roomNote(`/${r.slug}`),
  img: r.img,
  items: r.cats.map((slug) => ({ label: catTitle(slug), href: categoryPath(slug) })),
}));

/** Mặc định khi chưa đọc được CMS (migration cũng tạo sẵn 2 dòng này trong CMS). */
export const BRAND_LINKS: BrandLink[] = [
  { label: 'Mền gối nhung', url: 'https://mengoinhung.com/', newTab: true },
  { label: 'Black or White', url: 'http://blackorwhite.vietazco.com/', newTab: true },
];

export const slug = (s: string) =>
  s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');

// ---- Kiểu dữ liệu dùng chung (CMS → component). Dữ liệu tĩnh phía trên là giá trị mặc định/dự phòng. ----
export type Site = typeof SITE;
export type DayHours = { open: number; close: number } | null;
export type Hours = Record<number, DayHours>;
export type NavItem = { label: string; href: string };
export type MegaItem = string | { label: string; href?: string };
/** note = dòng mô tả nhỏ dưới tên phòng (lấy từ src/data/catalog.ts theo đường dẫn). */
export type MegaGroup = { title: string; href: string; img: string; imgCard?: string; imgLarge?: string; note?: string; items: MegaItem[] };
/** Link sang website thương hiệu khác (cấu hình trong CMS: Menu điều hướng → Thương hiệu khác). */
export type BrandLink = { label: string; url: string; note?: string; newTab: boolean };

export type FooterLink = { label: string; href: string };
export type FooterColumn = { title: string; ariaLabel?: string; links: FooterLink[] };
export type SocialLink = { platform: string; url: string; label: string };
export type FooterData = {
  about: string;
  columns: FooterColumn[];
  /** null → dòng bản quyền mặc định ghép từ thông tin doanh nghiệp. Hỗ trợ {year}. */
  copyright: string | null;
  social: SocialLink[];
};

/** Cột liên kết footer: dựng từ cấu hình menu (src/data/menu.ts → footerColumns), cùng nguồn với menu header. */
export const FOOTER_COLUMNS: FooterColumn[] = footerColumns('vi');

export const FOOTER_ABOUT = 'Nội thất gỗ phong cách Đông Dương, có sẵn và đặt làm theo yêu cầu. An Khánh, TP.HCM.';

/** Mạng xã hội mặc định lấy từ thông tin doanh nghiệp (đã gộp CMS). */
export const defaultSocial = (site: Site): SocialLink[] => [
  { platform: 'facebook', url: site.facebook, label: "Facebook Linh's Furniture" },
  { platform: 'instagram', url: site.instagram, label: 'Instagram linhfurniture67' },
].filter((s) => s.url);

export const FOOTER: FooterData = { about: FOOTER_ABOUT, columns: FOOTER_COLUMNS, copyright: null, social: defaultSocial(SITE) };
