// Trang "phòng" (danh mục gốc): tiêu đề + metadata VI/EN. Mô tả trang lấy từ CMS (categories.description, localized).
import type { Locale } from './config';

type RoomCopy = { kicker: string; kickerClass?: string; title: string; metaTitle: string; description: string; ogTitle: string; ogDescription: string };

export const ROOM_SLUGS = ['phong-khach', 'phong-an', 'phong-ngu', 'phong-lam-viec', 'tu-son-mau', 'phu-kien'] as const;
export type RoomSlug = (typeof ROOM_SLUGS)[number];

export const ROOMS: Record<RoomSlug, Record<Locale, RoomCopy>> = {
  'phong-khach': {
    vi: {
      kicker: 'Không gian',
      title: 'Nội thất phòng khách',
      metaTitle: 'Nội thất Phòng Khách Gỗ Tự Nhiên Quận 2',
      description: 'Sofa gỗ, bàn cafe, kệ tivi, ghế đơn phong cách Đông Dương – gỗ tự nhiên có sẵn và đặt làm theo kích thước. Showroom tại Thảo Điền, Quận 2, TP.HCM.',
      ogTitle: "Nội thất Phòng Khách Gỗ Tự Nhiên | Linh's Furniture Thảo Điền Quận 2",
      ogDescription: 'Sofa gỗ, bàn cafe, kệ tivi phong cách Đông Dương. Showroom 67 Xuân Thuỷ, Phường An Khánh, TP.HCM.',
    },
    en: {
      kicker: 'Spaces',
      title: 'Living room furniture',
      metaTitle: 'Solid-Wood Living Room Furniture in District 2',
      description: 'Wooden sofas, coffee tables, TV consoles and armchairs in Indochine style – solid wood, in stock and made to measure. Showroom in Thao Dien, District 2, Ho Chi Minh City.',
      ogTitle: "Solid-Wood Living Room Furniture | Linh's Furniture Thao Dien",
      ogDescription: 'Indochine-style wooden sofas, coffee tables and TV consoles. Showroom at 67 Xuan Thuy, An Khanh Ward, Ho Chi Minh City.',
    },
  },
  'phong-an': {
    vi: {
      kicker: 'Không gian',
      title: 'Nội thất phòng ăn',
      metaTitle: 'Bàn Ăn & Nội thất Phòng Ăn Gỗ Tự Nhiên Quận 2',
      description: 'Bàn ăn, ghế ăn, tủ chén gỗ tự nhiên phong cách Đông Dương – có sẵn và đặt làm. Showroom nội thất gỗ tại Thảo Điền, Quận 2, TP.HCM.',
      ogTitle: "Bàn Ăn & Nội thất Phòng Ăn Gỗ Tự Nhiên | Linh's Furniture Quận 2",
      ogDescription: 'Bàn ăn gỗ tự nhiên, ghế ăn, tủ chén phong cách Đông Dương. Showroom 67 Xuân Thuỷ, Phường An Khánh, TP.HCM.',
    },
    en: {
      kicker: 'Spaces',
      title: 'Dining room furniture',
      metaTitle: 'Solid-Wood Dining Tables & Dining Room Furniture in District 2',
      description: 'Indochine-style solid-wood dining tables, dining chairs and sideboards – in stock and made to order. Showroom in Thao Dien, District 2, Ho Chi Minh City.',
      ogTitle: "Solid-Wood Dining Tables | Linh's Furniture District 2",
      ogDescription: 'Solid-wood dining tables, chairs and sideboards. Showroom at 67 Xuan Thuy, An Khanh Ward, Ho Chi Minh City.',
    },
  },
  'phong-ngu': {
    vi: {
      kicker: 'Không gian',
      title: 'Nội thất phòng ngủ',
      metaTitle: 'Giường Gỗ & Nội thất Phòng Ngủ Đông Dương Quận 2',
      description: 'Giường gỗ tự nhiên, tủ đầu giường, tủ hộc phong cách Đông Dương – có sẵn và đặt làm theo kích thước. Showroom Thảo Điền, Quận 2, TP.HCM.',
      ogTitle: "Giường Gỗ Đông Dương & Nội thất Phòng Ngủ | Linh's Furniture Quận 2",
      ogDescription: 'Giường gỗ tự nhiên phong cách Đông Dương, tủ đầu giường. Showroom 67 Xuân Thuỷ, Phường An Khánh, TP.HCM.',
    },
    en: {
      kicker: 'Spaces',
      title: 'Bedroom furniture',
      metaTitle: 'Indochine Wooden Beds & Bedroom Furniture in District 2',
      description: 'Solid-wood beds, bedside tables and chests in Indochine style – in stock and made to measure. Showroom in Thao Dien, District 2, Ho Chi Minh City.',
      ogTitle: "Indochine Wooden Beds & Bedroom Furniture | Linh's Furniture",
      ogDescription: 'Indochine-style solid-wood beds and bedside tables. Showroom at 67 Xuan Thuy, An Khanh Ward, Ho Chi Minh City.',
    },
  },
  'phong-lam-viec': {
    vi: {
      kicker: 'Không gian',
      title: 'Nội thất phòng làm việc',
      metaTitle: 'Bàn Làm Việc & Kệ Sách Gỗ Tự Nhiên Quận 2',
      description: 'Bàn làm việc, kệ sách, tủ sách gỗ tự nhiên phong cách Đông Dương – đặt làm theo kích thước. Showroom nội thất Thảo Điền, Quận 2, TP.HCM.',
      ogTitle: "Bàn Làm Việc Gỗ Tự Nhiên | Linh's Furniture Thảo Điền Quận 2",
      ogDescription: 'Bàn làm việc, kệ sách gỗ tự nhiên phong cách Đông Dương. Showroom 67 Xuân Thuỷ, Phường An Khánh, TP.HCM.',
    },
    en: {
      kicker: 'Spaces',
      title: 'Home office furniture',
      metaTitle: 'Solid-Wood Desks & Bookcases in District 2',
      description: 'Indochine-style solid-wood desks, bookshelves and bookcases – made to your measurements. Showroom in Thao Dien, District 2, Ho Chi Minh City.',
      ogTitle: "Solid-Wood Desks | Linh's Furniture Thao Dien",
      ogDescription: 'Solid-wood desks and bookshelves in Indochine style. Showroom at 67 Xuan Thuy, An Khanh Ward, Ho Chi Minh City.',
    },
  },
  'tu-son-mau': {
    vi: {
      kicker: 'Danh mục',
      kickerClass: 'gold',
      title: 'Tủ sơn màu & bàn thờ',
      metaTitle: 'Tủ Sơn Màu & Bàn Thờ Gỗ Tự Nhiên Quận 2',
      description: 'Tủ sơn màu, bàn thờ đứng, tủ thờ gỗ tự nhiên – đặt làm theo màu và kích thước yêu cầu. Showroom nội thất gỗ tại 67 Xuân Thuỷ, Phường An Khánh, TP.HCM.',
      ogTitle: "Tủ Sơn Màu & Bàn Thờ Gỗ Tự Nhiên | Linh's Furniture Quận 2",
      ogDescription: 'Tủ gỗ sơn màu tùy chỉnh, bàn thờ gỗ tự nhiên. Showroom 67 Xuân Thuỷ, Phường An Khánh, TP.HCM.',
    },
    en: {
      kicker: 'Category',
      kickerClass: 'gold',
      title: 'Painted cabinets & altars',
      metaTitle: 'Painted Cabinets & Solid-Wood Altars in District 2',
      description: 'Painted cabinets, standing altars and altar cabinets in solid wood – made to your colour and size. Showroom at 67 Xuan Thuy, An Khanh Ward, Ho Chi Minh City.',
      ogTitle: "Painted Cabinets & Wooden Altars | Linh's Furniture District 2",
      ogDescription: 'Custom painted wooden cabinets and solid-wood altars. Showroom at 67 Xuan Thuy, An Khanh Ward, Ho Chi Minh City.',
    },
  },
  'phu-kien': {
    vi: {
      kicker: 'Góc trang trí',
      title: 'Phụ kiện trang trí',
      metaTitle: 'Phụ kiện Trang trí Đông Dương – Đèn gốm, Tượng gỗ, Gương Quận 2',
      description: 'Đèn gốm, tượng gỗ, gương, gốm sứ, đôn và tranh trang trí phong cách Đông Dương – hoàn thiện góc nhà cùng nội thất gỗ. Showroom 67 Xuân Thuỷ, Phường An Khánh, TP.HCM.',
      ogTitle: "Phụ kiện Trang trí Đông Dương | Linh's Furniture Quận 2",
      ogDescription: 'Đèn gốm, tượng gỗ, gương, gốm sứ và tranh trang trí. Showroom 67 Xuân Thuỷ, Phường An Khánh, TP.HCM.',
    },
    en: {
      kicker: 'Decor corner',
      title: 'Home decor',
      metaTitle: 'Indochine Home Decor – Ceramic Lamps, Wood Carvings, Mirrors',
      description: 'Ceramic lamps, wooden sculptures, mirrors, ceramics, stools and wall art in Indochine style – the finishing touch for solid-wood interiors. Showroom at 67 Xuan Thuy, An Khanh Ward, Ho Chi Minh City.',
      ogTitle: "Indochine Home Decor | Linh's Furniture District 2",
      ogDescription: 'Ceramic lamps, wooden sculptures, mirrors and wall art. Showroom at 67 Xuan Thuy, An Khanh Ward, Ho Chi Minh City.',
    },
  },
};
