// Cấu trúc danh mục & menu (CR "Tự thiết kế", 12/2026).
//   - Sản phẩm: cây danh mục THEO LOẠI (collection "categories" trong CMS). Dữ liệu dưới đây là mặc định
//     khi chưa đọc được CMS + nguồn cho seed / migration.
//   - Theo phòng: mỗi phòng = danh sách danh mục loại (CMS: Menu điều hướng → Menu "Theo phòng").
//   - Bộ sưu tập: Dòng thiết kế (bộ sưu tập trong CMS) + Phong cách (trang /phong-cach/<slug>).

export type CatDef = { slug: string; title: string; en: string };
export type CatGroupDef = CatDef & { items: CatDef[] };

export const PRODUCT_GROUPS: CatGroupDef[] = [
  {
    slug: 'sofa-ghe',
    title: 'Sofa & ghế',
    en: 'Sofas & chairs',
    items: [
      { slug: 'sofa-2-3-cho', title: 'Sofa 2–3 chỗ', en: '2–3 seater sofas' },
      { slug: 'sofa-goc-chu-l', title: 'Sofa góc chữ L', en: 'L-shaped sofas' },
      { slug: 'sofa-go-daybed', title: 'Sofa gỗ – daybed', en: 'Wooden sofas & daybeds' },
      { slug: 'ghe-don', title: 'Ghế đơn', en: 'Armchairs' },
      { slug: 'ghe-an', title: 'Ghế ăn', en: 'Dining chairs' },
      { slug: 'don-ghe-bang', title: 'Đôn – ghế băng', en: 'Stools & benches' },
    ],
  },
  {
    slug: 'ban',
    title: 'Bàn',
    en: 'Tables',
    items: [
      { slug: 'ban-an', title: 'Bàn ăn', en: 'Dining tables' },
      { slug: 'ban-lam-viec', title: 'Bàn làm việc', en: 'Desks' },
      { slug: 'ban-tra-ban-cafe', title: 'Bàn trà – bàn cafe', en: 'Coffee tables' },
      { slug: 'ban-console', title: 'Bàn console', en: 'Console tables' },
      { slug: 'ban-goc', title: 'Bàn góc', en: 'Side tables' },
    ],
  },
  {
    slug: 'giuong-tu-dau-giuong',
    title: 'Giường & tủ đầu giường',
    en: 'Beds & bedside tables',
    items: [
      { slug: 'giuong-go', title: 'Giường gỗ', en: 'Wooden beds' },
      { slug: 'giuong-boc-vai', title: 'Giường bọc vải', en: 'Upholstered beds' },
      { slug: 'tu-dau-giuong-tu-hoc-keo', title: 'Tủ đầu giường – tủ hộc kéo', en: 'Bedside tables & chests' },
    ],
  },
  {
    slug: 'tu-ke',
    title: 'Tủ & kệ',
    en: 'Cabinets & shelving',
    items: [
      { slug: 'ke-tivi', title: 'Kệ tivi', en: 'TV consoles' },
      { slug: 'ke-sach-tu-sach', title: 'Kệ sách – tủ sách', en: 'Bookcases' },
      { slug: 'tu-chen', title: 'Tủ chén', en: 'Sideboards' },
    ],
  },
  {
    slug: 'ban-tho',
    title: 'Bàn thờ',
    en: 'Altars',
    items: [
      { slug: 'ban-tho-dung', title: 'Bàn thờ đứng', en: 'Standing altars' },
      { slug: 'tu-tho', title: 'Tủ thờ', en: 'Altar cabinets' },
    ],
  },
  {
    slug: 'den-trang-tri',
    title: 'Đèn & trang trí',
    en: 'Lighting & decor',
    items: [
      { slug: 'den', title: 'Đèn', en: 'Lamps' },
      { slug: 'tuong-go', title: 'Tượng gỗ', en: 'Wood sculptures' },
      { slug: 'guong', title: 'Gương', en: 'Mirrors' },
      { slug: 'gom-su', title: 'Gốm sứ', en: 'Ceramics' },
      { slug: 'tranh', title: 'Tranh', en: 'Wall art' },
    ],
  },
];

/** Trang danh mục loại: /danh-muc/<slug> (cả nhóm lẫn mục con). */
export const categoryPath = (slug: string) => `/danh-muc/${slug}`;

export const ROOM_SLUGS = ['phong-khach', 'phong-an', 'phong-ngu', 'phong-lam-viec', 'phong-tho'] as const;
export type RoomSlug = (typeof ROOM_SLUGS)[number];
export const isRoomSlug = (s: string | undefined): s is RoomSlug => !!s && (ROOM_SLUGS as readonly string[]).includes(s);

/** note = dòng mô tả nhỏ dưới tên phòng (menu "Theo phòng", máy tính + điện thoại). */
export type RoomDef = { slug: RoomSlug; title: string; en: string; note: string; noteEn: string; img: string; cats: string[] };

/** Theo phòng (đúng như sheet CR): phòng → các danh mục loại. */
export const ROOM_GROUPS: RoomDef[] = [
  { slug: 'phong-khach', title: 'Phòng khách', en: 'Living room', note: 'sofa, bàn trà, kệ tivi', noteEn: 'sofas, coffee tables, TV consoles', img: '/images/cafe727.webp', cats: ['sofa-2-3-cho', 'sofa-goc-chu-l', 'sofa-go-daybed', 'ban-tra-ban-cafe', 'ke-tivi'] },
  { slug: 'phong-an', title: 'Phòng ăn', en: 'Dining room', note: 'bàn ăn, ghế ăn, tủ chén', noteEn: 'dining tables, chairs, sideboards', img: '/images/ban852.webp', cats: ['ban-an', 'ghe-an', 'tu-chen'] },
  { slug: 'phong-ngu', title: 'Phòng ngủ', en: 'Bedroom', note: 'giường, tủ đầu giường', noteEn: 'beds, bedside tables', img: '/images/bed4.webp', cats: ['giuong-go', 'giuong-boc-vai', 'tu-dau-giuong-tu-hoc-keo'] },
  { slug: 'phong-lam-viec', title: 'Phòng làm việc', en: 'Home office', note: 'bàn làm việc, kệ sách', noteEn: 'desks, bookcases', img: '/images/desk.webp', cats: ['ban-lam-viec', 'ke-sach-tu-sach'] },
  { slug: 'phong-tho', title: 'Thờ cúng', en: 'Altar', note: 'bàn thờ, tủ thờ', noteEn: 'altars, altar cabinets', img: '/images/tho753f.webp', cats: ['ban-tho-dung', 'tu-tho'] },
];

/** Mô tả nhỏ của phòng theo đường dẫn (/phong-khach…); menu CMS không có trường này. */
export const roomNote = (href: string, locale: 'vi' | 'en' = 'vi') => {
  const r = ROOM_GROUPS.find((g) => `/${g.slug}` === href);
  return r ? (locale === 'en' ? r.noteEn : r.note) : '';
};

/**
 * Menu "Sản phẩm": link thêm vào cuối một nhóm, không phải danh mục loại
 * (Tủ sơn màu là DÒNG THIẾT KẾ – trỏ tới bộ sưu tập, không tạo danh mục riêng).
 */
export const PRODUCT_MENU_EXTRAS: Record<string, { title: string; en: string; href: string }[]> = {
  'tu-ke': [{ title: 'Tủ sơn màu', en: 'Painted cabinets', href: '/bo-suu-tap/tu-son-mau' }],
};

/** Menu "Sản phẩm" → hàng lối tắt dưới cùng (trang /san-pham đã lọc / sắp xếp sẵn). */
export const PRODUCT_SHORTCUTS: { title: string; en: string; href: string }[] = [
  { title: 'Hàng mới', en: 'New arrivals', href: '/san-pham?sort=newest' },
  { title: 'Bán chạy', en: 'Best sellers', href: '/san-pham?sort=popular' },
  { title: 'Giảm giá', en: 'On sale', href: '/san-pham?sale=1' },
];

/** Bộ sưu tập → Theo tình trạng hàng (lọc /san-pham theo nhãn trên thẻ sản phẩm). */
export const STATUS_LINKS: { key: string; title: string; en: string; query: { avail?: string; sale?: true } }[] = [
  { key: 'in-stock', title: 'Có sẵn tại showroom', en: 'In stock at showroom', query: { avail: 'in-stock' } },
  { key: 'made-to-order', title: 'Nhận đặt làm', en: 'Made to order', query: { avail: 'made-to-order' } },
  { key: 'new', title: 'Mới về', en: 'New arrivals', query: { avail: 'new' } },
  { key: 'sale', title: 'Đang giảm giá', en: 'On sale', query: { sale: true } },
];
export const statusHref = (q: { avail?: string; sale?: true }) => (q.sale ? '/san-pham?sale=1' : `/san-pham?avail=${q.avail}`);

/** Bộ sưu tập → Theo dịp (bộ sưu tập trong CMS, slug cố định). Chưa tạo / chưa đủ sản phẩm → tự ẩn. */
export const OCCASIONS: CatDef[] = [
  { slug: 'don-tet', title: 'Đón Tết', en: 'Lunar New Year' },
  { slug: 'qua-tang-tan-gia', title: 'Quà tặng tân gia', en: 'Housewarming gifts' },
];

/** Mục bộ sưu tập / tình trạng hàng có ít hơn số sản phẩm này → ẩn khỏi menu. */
export const MENU_MIN_PRODUCTS = 3;
/** Nhóm "Dòng thiết kế" chỉ hiện khi có từ chừng này dòng (đủ sản phẩm) trở lên. */
export const DESIGN_LINES_MIN = 3;

/** Bộ sưu tập → Dòng thiết kế (slug = bộ sưu tập trong CMS, trang /bo-suu-tap/<slug>). */
export const DESIGN_LINES: CatDef[] = [
  { slug: 'phan-nan', title: 'Phản Nan', en: 'Slatted' },
  { slug: 'chan-xeo', title: 'Chân Xéo', en: 'Splayed leg' },
  { slug: 'tay-nam-dong', title: 'Tay Nắm Đồng', en: 'Brass handle' },
  { slug: 'tu-son-mau', title: 'Tủ sơn màu', en: 'Painted cabinets' },
];

/** Bộ sưu tập → Phong cách (trang /phong-cach/<slug>, nội dung ở src/data/styles.ts). */
export const STYLE_LINKS: CatDef[] = [
  { slug: 'dong-duong', title: 'Đông Dương', en: 'Indochine' },
  { slug: 'duong-dai', title: 'Đương đại', en: 'Contemporary' },
  { slug: 'moc-mac', title: 'Mộc mạc', en: 'Rustic' },
  { slug: 'toi-gian', title: 'Tối giản', en: 'Minimalist' },
];

/**
 * Slug danh mục con cũ (trước CR) → đường dẫn mới, để link cũ /phong-an/ban-an, /phu-kien/den-gom… chuyển hướng 301.
 * Slug không có trong bảng giữ nguyên → /danh-muc/<slug>.
 */
export const LEGACY_SUB_REDIRECTS: Record<string, string> = {
  'ban-cafe': categoryPath('ban-tra-ban-cafe'),
  'ban-ben': categoryPath('ban-goc'),
  'tu-dau-giuong-tu-hoc': categoryPath('tu-dau-giuong-tu-hoc-keo'),
  'tranh-trang-tri': categoryPath('tranh'),
  'den-gom': categoryPath('den'),
  'tu-son-mau': '/bo-suu-tap/tu-son-mau',
  'tu-son-mau-tu-son-mau': '/bo-suu-tap/tu-son-mau',
};

export const legacySubPath = (sub: string) => LEGACY_SUB_REDIRECTS[sub] ?? categoryPath(sub);
