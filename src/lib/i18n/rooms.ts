// Trang "Theo phòng": tiêu đề + metadata VI/EN. Phòng gồm những danh mục loại nào: src/data/catalog.ts / CMS Menu "Theo phòng".
import { ROOM_SLUGS, type RoomSlug } from '@/data/catalog';
import type { Locale } from './config';

/** lead = 1 câu mô tả dưới H1 trên ảnh hero của trang phòng. */
type RoomCopy = { kicker: string; kickerClass?: string; title: string; lead: string; metaTitle: string; description: string; ogTitle: string; ogDescription: string };

export { ROOM_SLUGS, type RoomSlug };

export const ROOMS: Record<RoomSlug, Record<Locale, RoomCopy>> = {
  'phong-khach': {
    vi: {
      kicker: 'Không gian',
      title: 'Nội thất phòng khách',
      lead: 'Sofa, bàn trà, kệ tivi gỗ tự nhiên cho góc tiếp khách ấm và gọn.',
      metaTitle: 'Nội thất Phòng Khách Gỗ Tự Nhiên Quận 2',
      description: 'Sofa gỗ, bàn cafe, kệ tivi, ghế đơn phong cách Đông Dương – gỗ tự nhiên có sẵn và đặt làm theo kích thước. Showroom tại Thảo Điền, Quận 2, TP.HCM.',
      ogTitle: "Nội thất Phòng Khách Gỗ Tự Nhiên | Linh's Furniture Thảo Điền Quận 2",
      ogDescription: 'Sofa gỗ, bàn cafe, kệ tivi phong cách Đông Dương. Showroom 67 Xuân Thủy, Thảo Điền, Quận 2.',
    },
    en: {
      kicker: 'Spaces',
      title: 'Living room furniture',
      lead: 'Solid-wood sofas, coffee tables and TV consoles for a warm, uncluttered living room.',
      metaTitle: 'Solid-Wood Living Room Furniture in District 2',
      description: 'Wooden sofas, coffee tables, TV consoles and armchairs in Indochine style – solid wood, in stock and made to measure. Showroom in Thao Dien, District 2, Ho Chi Minh City.',
      ogTitle: "Solid-Wood Living Room Furniture | Linh's Furniture Thao Dien",
      ogDescription: 'Indochine-style wooden sofas, coffee tables and TV consoles. Showroom at 67 Xuan Thuy, Thao Dien, District 2.',
    },
  },
  'phong-an': {
    vi: {
      kicker: 'Không gian',
      title: 'Nội thất phòng ăn',
      lead: 'Bàn ăn, ghế ăn, tủ chén gỗ tự nhiên cho bữa cơm nhà quây quần.',
      metaTitle: 'Bàn Ăn & Nội thất Phòng Ăn Gỗ Tự Nhiên Quận 2',
      description: 'Bàn ăn, ghế ăn, tủ chén gỗ tự nhiên phong cách Đông Dương – có sẵn và đặt làm. Showroom nội thất gỗ tại Thảo Điền, Quận 2, TP.HCM.',
      ogTitle: "Bàn Ăn & Nội thất Phòng Ăn Gỗ Tự Nhiên | Linh's Furniture Quận 2",
      ogDescription: 'Bàn ăn gỗ tự nhiên, ghế ăn, tủ chén phong cách Đông Dương. Showroom 67 Xuân Thủy, Thảo Điền, Quận 2.',
    },
    en: {
      kicker: 'Spaces',
      title: 'Dining room furniture',
      lead: 'Solid-wood dining tables, chairs and sideboards for family meals.',
      metaTitle: 'Solid-Wood Dining Tables & Dining Room Furniture in District 2',
      description: 'Indochine-style solid-wood dining tables, dining chairs and sideboards – in stock and made to order. Showroom in Thao Dien, District 2, Ho Chi Minh City.',
      ogTitle: "Solid-Wood Dining Tables | Linh's Furniture District 2",
      ogDescription: 'Solid-wood dining tables, chairs and sideboards. Showroom at 67 Xuan Thuy, Thao Dien, District 2.',
    },
  },
  'phong-ngu': {
    vi: {
      kicker: 'Không gian',
      title: 'Nội thất phòng ngủ',
      lead: 'Giường gỗ, giường bọc vải và tủ đầu giường cho giấc ngủ yên.',
      metaTitle: 'Giường Gỗ & Nội thất Phòng Ngủ Đông Dương Quận 2',
      description: 'Giường gỗ tự nhiên, tủ đầu giường, tủ hộc phong cách Đông Dương – có sẵn và đặt làm theo kích thước. Showroom Thảo Điền, Quận 2, TP.HCM.',
      ogTitle: "Giường Gỗ Đông Dương & Nội thất Phòng Ngủ | Linh's Furniture Quận 2",
      ogDescription: 'Giường gỗ tự nhiên phong cách Đông Dương, tủ đầu giường. Showroom 67 Xuân Thủy, Thảo Điền, Quận 2.',
    },
    en: {
      kicker: 'Spaces',
      title: 'Bedroom furniture',
      lead: 'Wooden and upholstered beds with bedside tables for restful nights.',
      metaTitle: 'Indochine Wooden Beds & Bedroom Furniture in District 2',
      description: 'Solid-wood beds, bedside tables and chests in Indochine style – in stock and made to measure. Showroom in Thao Dien, District 2, Ho Chi Minh City.',
      ogTitle: "Indochine Wooden Beds & Bedroom Furniture | Linh's Furniture",
      ogDescription: 'Indochine-style solid-wood beds and bedside tables. Showroom at 67 Xuan Thuy, Thao Dien, District 2.',
    },
  },
  'phong-lam-viec': {
    vi: {
      kicker: 'Không gian',
      title: 'Nội thất phòng làm việc',
      lead: 'Bàn làm việc, kệ sách gỗ tự nhiên vừa vặn căn hộ.',
      metaTitle: 'Bàn Làm Việc & Kệ Sách Gỗ Tự Nhiên Quận 2',
      description: 'Bàn làm việc, kệ sách, tủ sách gỗ tự nhiên phong cách Đông Dương – đặt làm theo kích thước. Showroom nội thất Thảo Điền, Quận 2, TP.HCM.',
      ogTitle: "Bàn Làm Việc Gỗ Tự Nhiên | Linh's Furniture Thảo Điền Quận 2",
      ogDescription: 'Bàn làm việc, kệ sách gỗ tự nhiên phong cách Đông Dương. Showroom 67 Xuân Thủy, Thảo Điền, Quận 2.',
    },
    en: {
      kicker: 'Spaces',
      title: 'Home office furniture',
      lead: 'Solid-wood desks and bookcases sized for apartment living.',
      metaTitle: 'Solid-Wood Desks & Bookcases in District 2',
      description: 'Indochine-style solid-wood desks, bookshelves and bookcases – made to your measurements. Showroom in Thao Dien, District 2, Ho Chi Minh City.',
      ogTitle: "Solid-Wood Desks | Linh's Furniture Thao Dien",
      ogDescription: 'Solid-wood desks and bookshelves in Indochine style. Showroom at 67 Xuan Thuy, Thao Dien, District 2.',
    },
  },
  'phong-tho': {
    vi: {
      kicker: 'Không gian',
      kickerClass: 'gold',
      title: 'Nội thất phòng thờ',
      lead: 'Bàn thờ đứng, tủ thờ gỗ tự nhiên, làm theo kích thước nhà bạn.',
      metaTitle: 'Bàn Thờ Đứng & Tủ Thờ Gỗ Tự Nhiên Quận 2',
      description: 'Bàn thờ đứng, tủ thờ gỗ tự nhiên – đặt làm theo kích thước và màu yêu cầu. Showroom nội thất gỗ tại 67 Xuân Thủy, Thảo Điền, Quận 2.',
      ogTitle: "Bàn Thờ Đứng & Tủ Thờ Gỗ Tự Nhiên | Linh's Furniture Quận 2",
      ogDescription: 'Bàn thờ đứng, tủ thờ gỗ tự nhiên đặt làm theo yêu cầu. Showroom 67 Xuân Thủy, Thảo Điền, Quận 2.',
    },
    en: {
      kicker: 'Spaces',
      kickerClass: 'gold',
      title: 'Altar room furniture',
      lead: 'Solid-wood standing altars and altar cabinets, made to your measurements.',
      metaTitle: 'Solid-Wood Standing Altars & Altar Cabinets in District 2',
      description: 'Standing altars and altar cabinets in solid wood – made to your size and colour. Showroom at 67 Xuan Thuy, Thao Dien, District 2.',
      ogTitle: "Solid-Wood Altars | Linh's Furniture District 2",
      ogDescription: 'Standing altars and altar cabinets in solid wood, made to order. Showroom at 67 Xuan Thuy, Thao Dien, District 2.',
    },
  },
};
