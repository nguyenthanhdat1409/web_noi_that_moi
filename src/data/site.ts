// Thông tin dùng chung toàn web. Sau này lấy từ admin (Payload CMS → Global "Cài đặt doanh nghiệp").
import { mapsLinks } from '@/lib/maps';

export const SITE = {
  name: "Linh's Furniture",
  url: 'https://linhfurniture.com',
  company: 'Công ty TNHH Một Thành Viên Đồ Gỗ Linh',
  taxId: '0319174441',
  phone: '0902317767',
  phoneDisplay: '0902 317 767',
  email: 'linhnguyen@linhfurniture.com',
  zalo: 'https://zalo.me/0902317767',
  maps: 'https://www.google.com/maps/place/Linh%27s+Furniture/@10.803745,106.7313128,17z',
  address: '67 Xuân Thủy, Phường An Khánh, TP.HCM',
  addressShort: '67 Xuân Thủy, Thảo Điền, Q.2',
  geo: { lat: 10.803745, lng: 106.7313128 },
  facebook: 'https://www.facebook.com/linhsfurniture/',
  instagram: 'https://www.instagram.com/linhfurniture67/',
  promo: 'Miễn phí giao hàng & lắp đặt nội khu Quận 2, Thủ Đức · Ghé showroom 67 Xuân Thủy, Thảo Điền',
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

export const NAV = [
  { label: 'Bộ sưu tập', href: '/#bo-suu-tap' },
  { label: 'Phong cách', href: '/phong-cach' },
  { label: 'Không gian', href: '/khong-gian' },
  { label: 'Cảm hứng', href: '/cam-hung' },
  { label: 'Về chúng tôi', href: '/ve-chung-toi' },
  { label: 'Liên hệ', href: '/lien-he' },
];

export const MEGA = [
  { title: 'Phòng khách', href: '/phong-khach', img: '/images/cafe727.webp', items: ['Sofa 2–3 chỗ', 'Sofa góc chữ L', 'Sofa gỗ – daybed', 'Ghế đơn', 'Bàn console', 'Bàn cafe', 'Kệ tivi', 'Bàn bên'] },
  { title: 'Phòng ăn', href: '/phong-an', img: '/images/ban851.webp', items: ['Bàn ăn', 'Ghế ăn', 'Tủ chén'] },
  { title: 'Phòng ngủ', href: '/phong-ngu', img: '/images/bed.webp', items: ['Giường gỗ', 'Giường bọc vải', 'Tủ đầu giường – tủ hộc'] },
  { title: 'Phòng làm việc', href: '/phong-lam-viec', img: '/images/desk.webp', items: ['Bàn làm việc', 'Kệ sách – tủ sách'] },
  { title: 'Tủ sơn màu & bàn thờ', href: '/tu-son-mau', img: '/images/tu819.webp', items: ['Tủ sơn màu', 'Bàn thờ đứng', 'Tủ thờ'] },
  { title: 'Phụ kiện trang trí', href: '/phu-kien', img: '/images/den42.webp', items: ['Đèn gốm', 'Đèn', 'Tượng gỗ', 'Gương', 'Gốm sứ', 'Đôn – ghế băng', 'Tranh trang trí'] },
];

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
export type MegaGroup = { title: string; href: string; img: string; items: MegaItem[] };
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

export const FOOTER_COLUMNS: FooterColumn[] = [
  {
    title: 'Sản phẩm',
    ariaLabel: 'Danh mục sản phẩm',
    links: [['Phòng khách', '/phong-khach'], ['Phòng ăn', '/phong-an'], ['Phòng ngủ', '/phong-ngu'], ['Phòng làm việc', '/phong-lam-viec'], ['Tủ sơn màu', '/tu-son-mau'], ['Bàn thờ', '/ban-tho'], ['Mền gối nhung', '/men-goi-nhung']].map(([label, href]) => ({ label, href })),
  },
  {
    title: "Về Linh's & hỗ trợ",
    ariaLabel: "Về Linh's và hỗ trợ",
    links: [['Về chúng tôi', '/ve-chung-toi'], ['Liên hệ', '/lien-he'], ['Chính sách thanh toán', '/chinh-sach/thanh-toan'], ['Giao hàng & lắp đặt', '/chinh-sach/giao-hang-lap-dat'], ['Đổi trả', '/chinh-sach/doi-tra'], ['Bảo hành', '/chinh-sach/bao-hanh']].map(([label, href]) => ({ label, href })),
  },
];

export const FOOTER_ABOUT = 'Nội thất gỗ phong cách Đông Dương, có sẵn và đặt làm theo yêu cầu. Thảo Điền, từ 2016.';

/** Mạng xã hội mặc định lấy từ thông tin doanh nghiệp (đã gộp CMS). */
export const defaultSocial = (site: Site): SocialLink[] => [
  { platform: 'facebook', url: site.facebook, label: "Facebook Linh's Furniture" },
  { platform: 'instagram', url: site.instagram, label: 'Instagram linhfurniture67' },
].filter((s) => s.url);

export const FOOTER: FooterData = { about: FOOTER_ABOUT, columns: FOOTER_COLUMNS, copyright: null, social: defaultSocial(SITE) };
