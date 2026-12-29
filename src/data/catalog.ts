// Cấu trúc danh mục & menu (CR "Tự thiết kế", 12/2026).
//   - Sản phẩm: cây danh mục THEO LOẠI (collection "categories" trong CMS). Dữ liệu dưới đây là mặc định
//     khi chưa đọc được CMS + nguồn cho seed / migration.
//   - Theo phòng: mỗi phòng = danh sách danh mục loại (CMS: Menu điều hướng → Menu "Theo phòng").
//   - Bộ sưu tập: Phong cách (trang /phong-cach/<slug>) + bộ sưu tập khác trong CMS.

export type CatDef = { slug: string; title: string; en: string };
export type CatGroupDef = CatDef & { items: CatDef[] };

export const PRODUCT_GROUPS: CatGroupDef[] = [
  {
    slug: 'sofa',
    title: 'Sofa',
    en: 'Sofas',
    items: [
      { slug: 'sofa-2-3-cho', title: 'Sofa 2–3 chỗ', en: '2–3 seater sofas' },
      { slug: 'sofa-goc-chu-l', title: 'Sofa góc chữ L', en: 'L-shaped sofas' },
      { slug: 'sofa-go-daybed', title: 'Sofa gỗ – daybed', en: 'Wooden sofas & daybeds' },
    ],
  },
  {
    slug: 'ghe',
    title: 'Ghế',
    en: 'Chairs',
    items: [
      { slug: 'ghe-don', title: 'Ghế đơn', en: 'Armchairs' },
      { slug: 'ghe-an', title: 'Ghế ăn', en: 'Dining chairs' },
      { slug: 'don-ghe-bang', title: 'Đôn – ghế băng', en: 'Stools & benches' },
      { slug: 'ghe-bar', title: 'Ghế bar', en: 'Bar stools' },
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
      { slug: 'ban-ben', title: 'Bàn bên', en: 'Side tables' },
      { slug: 'ban-tho-dung', title: 'Bàn thờ', en: 'Altars' },
    ],
  },
  {
    slug: 'giuong',
    title: 'Giường',
    en: 'Beds',
    items: [
      { slug: 'giuong-go', title: 'Giường gỗ', en: 'Wooden beds' },
      { slug: 'giuong-boc-vai', title: 'Giường bọc vải', en: 'Upholstered beds' },
    ],
  },
  {
    slug: 'tu',
    title: 'Tủ',
    en: 'Cabinets',
    items: [
      { slug: 'tu-chen', title: 'Tủ hộc kéo', en: 'Drawer cabinets' },
      { slug: 'tu-dau-giuong-tu-hoc-keo', title: 'Tủ đầu giường', en: 'Bedside tables' },
      { slug: 'ke-tivi', title: 'Tủ tivi', en: 'TV consoles' },
    ],
  },
  {
    slug: 'ke',
    title: 'Kệ',
    en: 'Shelving',
    items: [
      { slug: 'ke-sach-tu-sach', title: 'Kệ sách – tủ sách', en: 'Bookcases' },
    ],
  },
  { slug: 'tu-son-mau', title: 'Tủ sơn màu', en: 'Painted cabinets', items: [] },
  {
    slug: 'den-trang-tri',
    title: 'Decor',
    en: 'Decor',
    items: [
      { slug: 'tranh', title: 'Tranh treo tường', en: 'Wall art' },
      { slug: 'den', title: 'Đèn trang trí', en: 'Decorative lamps' },
      { slug: 'tuong-go', title: 'Tượng Phật gỗ', en: 'Wooden Buddha statues' },
      { slug: 'guong', title: 'Gương trang trí', en: 'Decorative mirrors' },
      { slug: 'do-thuy-tinh', title: 'Đồ thủy tinh', en: 'Glassware' },
      { slug: 'gom-su', title: 'Gốm sứ', en: 'Ceramics' },
      { slug: 'den-gom', title: 'Đèn gốm', en: 'Ceramic lamps' },
      { slug: 'tuong-da-san-vuon', title: 'Tượng đá để sân vườn', en: 'Stone garden statues' },
      { slug: 'outdoor', title: 'Outdoor', en: 'Outdoor' },
    ],
  },
];

/** Trang danh mục loại: /danh-muc/<slug> (cả nhóm lẫn mục con). */
export const categoryPath = (slug: string) => `/danh-muc/${slug}`;

export const ROOM_SLUGS = ['phong-khach', 'phong-an', 'phong-ngu', 'phong-lam-viec', 'phong-tho'] as const;
export type RoomSlug = (typeof ROOM_SLUGS)[number];
export const isRoomSlug = (s: string | undefined): s is RoomSlug => !!s && (ROOM_SLUGS as readonly string[]).includes(s);

/** Nhóm Decor trong menu Sản phẩm. Trang Decor (/decor) hiện đúng nhóm này; bộ lọc luôn đủ mục con dù chưa có sản phẩm. */
export const DECOR_CATEGORY = 'den-trang-tri';

/**
 * Địa chỉ + phạm vi sản phẩm của trang phòng. Mặc định: /<slug> và sản phẩm thuộc phòng đó.
 * "phong-tho" là mã phòng cũ (còn lưu trong sản phẩm và Ảnh loại phòng); trang của nó giờ là Decor.
 */
export const roomPath = (slug: RoomSlug) => (slug === 'phong-tho' ? '/decor' : `/${slug}`);
export const roomScope = (slug: RoomSlug): string => (slug === 'phong-tho' ? DECOR_CATEGORY : slug);

/** Chữ, mô tả nhỏ, ảnh của menu "Theo phòng": src/data/menu.ts (ROOM_MENU). */
export type RoomDef = { slug: RoomSlug; title: string; en: string; img: string; cats: string[] };

/** Theo phòng (đúng như sheet CR): phòng → các danh mục loại. */
export const ROOM_GROUPS: RoomDef[] = [
  { slug: 'phong-khach', title: 'Phòng khách', en: 'Living room', img: '', cats: ['sofa-2-3-cho', 'sofa-goc-chu-l', 'sofa-go-daybed', 'ban-tra-ban-cafe', 'ke-tivi'] },
  { slug: 'phong-an', title: 'Phòng ăn', en: 'Dining room', img: '', cats: ['ban-an', 'ghe-an', 'tu-chen'] },
  { slug: 'phong-ngu', title: 'Phòng ngủ', en: 'Bedroom', img: '', cats: ['giuong-go', 'giuong-boc-vai', 'tu-dau-giuong-tu-hoc-keo'] },
  { slug: 'phong-lam-viec', title: 'Phòng làm việc', en: 'Home office', img: '', cats: ['ban-lam-viec', 'ke-sach-tu-sach'] },
  { slug: 'phong-tho', title: 'Phòng thờ', en: 'Altar room', img: '', cats: ['ban-tho-dung'] },
];

/**
 * Bộ lọc "Danh mục" trên trang phòng (bug sheet STT 20): chia nhóm nhỏ, món chính trước, món đi kèm sau
 * (nhóm `extra` hiện nhãn "Đi kèm"). Một danh mục có thể nằm ở nhiều phòng (vd. Đèn), nên sản phẩm
 * chỉ quản lý một lần mà hiện ở nhiều phòng. Nhóm không có tiêu đề = món chính, không cần tên nhóm.
 * Danh mục có dưới MIN_ROOM_CAT_PRODUCTS sản phẩm thì ẩn khỏi bộ lọc trang phòng.
 * Chưa có ở đây (không phải danh mục loại): "Mền gối nhung" là thương hiệu khác.
 */
/** pinned = luôn hiện trong bộ lọc, kể cả khi có dưới MIN_ROOM_CAT_PRODUCTS sản phẩm. */
export type RoomFilterGroup = { title?: string; en?: string; extra?: boolean; cats: string[]; pinned?: string[] };

export const MIN_ROOM_CAT_PRODUCTS = 3;

export const ROOM_FILTER_GROUPS: Record<RoomSlug, RoomFilterGroup[]> = {
  'phong-khach': [
    { title: 'Sofa và ghế', en: 'Sofas & chairs', cats: ['sofa-2-3-cho', 'sofa-goc-chu-l', 'sofa-go-daybed', 'ghe-don', 'don-ghe-bang'], pinned: ['sofa-2-3-cho', 'sofa-goc-chu-l', 'sofa-go-daybed', 'ghe-don'] },
    { title: 'Bàn, tủ & kệ', en: 'Tables & storage', cats: ['ban-console', 'ban-tra-ban-cafe', 'ke-tivi', 'tu-son-mau', 'ban-ben'], pinned: ['ban-console', 'ban-tra-ban-cafe', 'ke-tivi'] },
    { title: 'Đi kèm', en: 'To go with it', extra: true, cats: ['den', 'tranh', 'gom-su'] },
  ],
  'phong-an': [
    { cats: ['ban-an', 'ghe-an', 'tu-chen'] },
    { title: 'Đi kèm', en: 'To go with it', extra: true, cats: ['den', 'gom-su'] },
  ],
  'phong-ngu': [
    { cats: ['giuong-go', 'giuong-boc-vai', 'tu-dau-giuong-tu-hoc-keo', 'don-ghe-bang'] },
    { title: 'Đi kèm', en: 'To go with it', extra: true, cats: ['den'] },
  ],
  'phong-lam-viec': [
    { cats: ['ban-lam-viec', 'ke-sach-tu-sach', 'ghe-don'] },
    { title: 'Đi kèm', en: 'To go with it', extra: true, cats: ['den', 'tranh', 'tuong-go'] },
  ],
  'phong-tho': [
    { cats: ['ban-tho-dung'] },
    { title: 'Đi kèm', en: 'To go with it', extra: true, cats: ['tuong-go', 'den'] },
  ],
};

/**
 * Phòng có bộ lọc "Danh mục" cố định: chỉ hiện đúng các mục này, theo thứ tự, dù ít sản phẩm (góp ý cửa hàng 29/12/2026).
 * Chỉ đổi cách hiện bộ lọc; sản phẩm thuộc phòng vẫn tính theo ROOM_FILTER_GROUPS.
 */
export const ROOM_FILTER_FIXED: Partial<Record<RoomSlug, string[]>> = {
  'phong-an': ['ban-an', 'ghe-an', 'tu'],
};

/** Mọi danh mục loại có trong bộ lọc của một phòng (theo thứ tự hiển thị). */
export const roomFilterSlugs = (room: RoomSlug) => ROOM_FILTER_GROUPS[room].flatMap((g) => g.cats);

/**
 * Bộ sưu tập CMS từng là nhóm "Dòng thiết kế". Nhóm này đã bỏ khỏi toàn site (bug sheet STT 55): không còn trong
 * menu, trang chủ và trang /bo-suu-tap. Trang /bo-suu-tap/<slug> vẫn mở được ("Tủ sơn màu" trong menu Sản phẩm là danh mục loại, không phải bộ sưu tập này).
 */
export const DESIGN_LINES: CatDef[] = [
  { slug: 'phan-nan', title: 'Phản Nan', en: 'Slatted' },
  { slug: 'chan-xeo', title: 'Chân Xéo', en: 'Splayed leg' },
  { slug: 'tay-nam-dong', title: 'Tay Nắm Đồng', en: 'Brass handle' },
  { slug: 'tu-son-mau', title: 'Tủ sơn màu', en: 'Painted cabinets' },
];

/** Phong cách đã bỏ khỏi site (bug sheet STT 56: bỏ "Đông Dương" khỏi Bộ sưu tập). Trang /phong-cach/<slug> → 404. */
export const HIDDEN_STYLES: ReadonlySet<string> = new Set(['dong-duong']);

/** Bộ sưu tập → Phong cách (trang /phong-cach/<slug>, nội dung ở src/data/styles.ts). */
export const STYLE_LINKS: CatDef[] = [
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
  // Slug cũ "ban-goc" (Bàn góc) → "ban-ben" (bug sheet STT 39).
  'ban-goc': categoryPath('ban-ben'),
  'tu-dau-giuong-tu-hoc': categoryPath('tu-dau-giuong-tu-hoc-keo'),
  'tranh-trang-tri': categoryPath('tranh'),
  'den-gom': categoryPath('den'),
  'tu-son-mau': categoryPath('tu-son-mau'),
  'tu-son-mau-tu-son-mau': categoryPath('tu-son-mau'),
};

export const legacySubPath = (sub: string) => LEGACY_SUB_REDIRECTS[sub] ?? categoryPath(sub);
