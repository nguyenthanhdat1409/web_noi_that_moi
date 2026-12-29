// Trang "Theo phòng": tiêu đề + metadata VI/EN. Phòng gồm những danh mục loại nào: src/data/catalog.ts / CMS Menu "Theo phòng".
import { ROOM_SLUGS, type RoomSlug } from '@/data/catalog';
import type { Locale } from './config';

type RoomCopy = { title: string; metaTitle: string; description: string; ogTitle: string; ogDescription: string };

export { ROOM_SLUGS, type RoomSlug };

export const ROOMS: Record<RoomSlug, Record<Locale, RoomCopy>> = {
  'phong-khach': {
    vi: {
      title: 'Nội thất phòng khách',
      metaTitle: 'Nội thất Phòng Khách Gỗ Tự Nhiên TP.HCM',
      description: 'Sofa gỗ, bàn cafe, tủ tivi, ghế đơn phong cách Đông Dương – gỗ tự nhiên có sẵn và đặt làm theo kích thước. Showroom tại Phường An Khánh, TP.HCM.',
      ogTitle: "Nội thất Phòng Khách Gỗ Tự Nhiên | Linh's Furniture Phường An Khánh, TP.HCM",
      ogDescription: 'Sofa gỗ, bàn cafe, tủ tivi phong cách Đông Dương. Showroom 67 Xuân Thuỷ, Phường An Khánh, TP.HCM.',
    },
    en: {
      title: 'Living room furniture',
      metaTitle: 'Solid-Wood Living Room Furniture in Ho Chi Minh City',
      description: 'Wooden sofas, coffee tables, TV consoles and armchairs in Indochine style – solid wood, in stock and made to measure. Showroom in An Khanh Ward, Ho Chi Minh City.',
      ogTitle: "Solid-Wood Living Room Furniture | Linh's Furniture An Khanh",
      ogDescription: 'Indochine-style wooden sofas, coffee tables and TV consoles. Showroom at 67 Xuan Thuy, An Khanh Ward, Ho Chi Minh City.',
    },
  },
  'phong-an': {
    vi: {
      title: 'Nội thất phòng ăn',
      metaTitle: 'Bàn Ăn & Nội thất Phòng Ăn Gỗ Tự Nhiên TP.HCM',
      description: 'Bàn ăn, ghế ăn, tủ chén gỗ tự nhiên phong cách Đông Dương – có sẵn và đặt làm. Showroom nội thất gỗ tại Phường An Khánh, TP.HCM.',
      ogTitle: "Bàn Ăn & Nội thất Phòng Ăn Gỗ Tự Nhiên | Linh's Furniture",
      ogDescription: 'Bàn ăn gỗ tự nhiên, ghế ăn, tủ chén phong cách Đông Dương. Showroom 67 Xuân Thuỷ, Phường An Khánh, TP.HCM.',
    },
    en: {
      title: 'Dining room furniture',
      metaTitle: 'Solid-Wood Dining Tables & Dining Room Furniture in Ho Chi Minh City',
      description: 'Indochine-style solid-wood dining tables, dining chairs and sideboards – in stock and made to order. Showroom in An Khanh Ward, Ho Chi Minh City.',
      ogTitle: "Solid-Wood Dining Tables | Linh's Furniture",
      ogDescription: 'Solid-wood dining tables, chairs and sideboards. Showroom at 67 Xuan Thuy, An Khanh Ward, Ho Chi Minh City.',
    },
  },
  'phong-ngu': {
    vi: {
      title: 'Nội thất phòng ngủ',
      metaTitle: 'Giường Gỗ & Nội thất Phòng Ngủ Đông Dương TP.HCM',
      description: 'Giường gỗ tự nhiên, tủ đầu giường, tủ hộc phong cách Đông Dương – có sẵn và đặt làm theo kích thước. Showroom Phường An Khánh, TP.HCM.',
      ogTitle: "Giường Gỗ Đông Dương & Nội thất Phòng Ngủ | Linh's Furniture",
      ogDescription: 'Giường gỗ tự nhiên phong cách Đông Dương, tủ đầu giường. Showroom 67 Xuân Thuỷ, Phường An Khánh, TP.HCM.',
    },
    en: {
      title: 'Bedroom furniture',
      metaTitle: 'Indochine Wooden Beds & Bedroom Furniture in Ho Chi Minh City',
      description: 'Solid-wood beds, bedside tables and chests in Indochine style – in stock and made to measure. Showroom in An Khanh Ward, Ho Chi Minh City.',
      ogTitle: "Indochine Wooden Beds & Bedroom Furniture | Linh's Furniture",
      ogDescription: 'Indochine-style solid-wood beds and bedside tables. Showroom at 67 Xuan Thuy, An Khanh Ward, Ho Chi Minh City.',
    },
  },
  'phong-lam-viec': {
    vi: {
      title: 'Nội thất phòng làm việc',
      metaTitle: 'Bàn Làm Việc & Kệ Sách Gỗ Tự Nhiên TP.HCM',
      description: 'Bàn làm việc, kệ sách, tủ sách gỗ tự nhiên phong cách Đông Dương – đặt làm theo kích thước. Showroom nội thất Phường An Khánh, TP.HCM.',
      ogTitle: "Bàn Làm Việc Gỗ Tự Nhiên | Linh's Furniture Phường An Khánh, TP.HCM",
      ogDescription: 'Bàn làm việc, kệ sách gỗ tự nhiên phong cách Đông Dương. Showroom 67 Xuân Thuỷ, Phường An Khánh, TP.HCM.',
    },
    en: {
      title: 'Home office furniture',
      metaTitle: 'Solid-Wood Desks & Bookcases in Ho Chi Minh City',
      description: 'Indochine-style solid-wood desks, bookshelves and bookcases – made to your measurements. Showroom in An Khanh Ward, Ho Chi Minh City.',
      ogTitle: "Solid-Wood Desks | Linh's Furniture An Khanh",
      ogDescription: 'Solid-wood desks and bookshelves in Indochine style. Showroom at 67 Xuan Thuy, An Khanh Ward, Ho Chi Minh City.',
    },
  },
  // Trang Decor (/decor); "phong-tho" là mã phòng cũ.
  'phong-tho': {
    vi: {
      title: 'Decor – Đồ trang trí',
      metaTitle: 'Đồ Decor: Tranh, Đèn, Gương, Gốm Sứ, Tượng TP.HCM',
      description: 'Tranh treo tường, đèn trang trí, tượng Phật gỗ, gương, đồ thủy tinh, gốm sứ và đồ sân vườn. Showroom tại 67 Xuân Thuỷ, Phường An Khánh, TP.HCM.',
      ogTitle: "Đồ Decor Trang Trí Nhà | Linh's Furniture",
      ogDescription: 'Tranh, đèn, gương, gốm sứ, tượng và đồ sân vườn. Showroom 67 Xuân Thuỷ, Phường An Khánh, TP.HCM.',
    },
    en: {
      title: 'Decor',
      metaTitle: 'Home Decor: Wall Art, Lamps, Mirrors & Ceramics in Ho Chi Minh City',
      description: 'Wall art, decorative lamps, wooden Buddha statues, mirrors, glassware, ceramics and outdoor pieces. Showroom at 67 Xuan Thuy, An Khanh Ward, Ho Chi Minh City.',
      ogTitle: "Home Decor | Linh's Furniture",
      ogDescription: 'Wall art, lamps, mirrors, ceramics, statues and outdoor pieces. Showroom at 67 Xuan Thuy, An Khanh Ward, Ho Chi Minh City.',
    },
  },
};
