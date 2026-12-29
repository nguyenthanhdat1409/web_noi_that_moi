// CẤU HÌNH MENU HEADER – nguồn duy nhất cho thanh thông tin + các mục menu (máy tính & điện thoại).
//   Sản phẩm mới · Sản phẩm ▾ · Phòng ▾ · Bộ sưu tập ▾ · Về chúng tôi ▾ (Cảm hứng: đang ẩn, STT 146)
// Sửa chữ / link / thứ tự menu: chỉ sửa file này. Phần lấy từ CMS lúc chạy:
//   - ảnh phòng: admin đặt trong CMS (Cấu hình web → "Ảnh loại phòng"), trống → ô trống;
//   - đếm sản phẩm để ẩn danh mục / bộ sưu tập trống (src/lib/menu.ts);
//   - "Thương hiệu khác" (CMS: Menu điều hướng → Thương hiệu khác) và số điện thoại (Cài đặt doanh nghiệp).

export type Text = { vi: string; en: string };
export type MenuLinkDef = { label: Text; href: string; /** true = không hiện (giữ sẵn để bật lại) */ hidden?: boolean };
export type MenuColumnDef = { key: string; title: Text; href?: string; items: MenuLinkDef[]; hidden?: boolean; /** true = hiện đủ mục con kể cả khi chưa có sản phẩm */ showEmpty?: boolean; /** key của nhóm liền trước: nằm dưới nhóm đó trong cùng cột (menu máy tính) */ stack?: string };

const t = (vi: string, en: string): Text => ({ vi, en });
const cat = (slug: string, vi: string, en: string): MenuLinkDef => ({ label: t(vi, en), href: `/danh-muc/${slug}` });

/** Thanh thông tin trên cùng: 1 dòng, số điện thoại (lấy từ Cài đặt doanh nghiệp) bấm gọi được. */
export const TOPBAR = { text: t('Miễn phí giao và lắp đặt từ 1 triệu tại Quận 1–12 và Bình Thạnh', 'Free delivery and assembly from VND 1 million in Districts 1–12 and Binh Thanh') };

/** Thanh menu chính. `panel` = mục có menu xổ ra; không có = link thẳng. */
export const MENU_BAR: { key: 'new' | 'products' | 'rooms' | 'collections' | 'inspiration' | 'about'; label: Text; href: string; panel: boolean; hidden?: boolean }[] = [
  // Chỉ sản phẩm có nhãn "Mới về", cùng trang với khối "Sản phẩm mới" ở trang chủ.
  { key: 'new', label: t('Sản phẩm mới', 'New products'), href: '/san-pham?avail=new', panel: false },
  { key: 'products', label: t('Sản phẩm', 'Products'), href: '/san-pham', panel: true },
  { key: 'rooms', label: t('Phòng', 'Rooms'), href: '/san-pham', panel: true },
  { key: 'collections', label: t('Bộ sưu tập', 'Collections'), href: '/bo-suu-tap', panel: true },
  { key: 'inspiration', label: t('Cảm hứng', 'Inspiration'), href: '/cam-hung', panel: false, hidden: true },
  { key: 'about', label: t('Về chúng tôi', 'About us'), href: '/ve-chung-toi', panel: true },
];

/** 1. SẢN PHẨM – theo loại, chỉ chữ. Tiêu đề cột bấm được (trang danh mục gốc). */
export const PRODUCT_MENU = {
  all: { label: t('Tất cả sản phẩm', 'All products'), href: '/san-pham' } as MenuLinkDef,
  columns: [
    {
      key: 'sofa', title: t('Sofa', 'Sofas'), href: '/danh-muc/sofa',
      items: [
        cat('sofa-2-3-cho', 'Sofa 2–3 chỗ', '2–3 seater sofas'),
        cat('sofa-goc-chu-l', 'Sofa góc chữ L', 'L-shaped sofas'),
        cat('sofa-go-daybed', 'Sofa gỗ – daybed', 'Wooden sofas & daybeds'),
      ],
    },
    {
      key: 'ghe', title: t('Ghế', 'Chairs'), href: '/danh-muc/ghe', stack: 'sofa', // xếp dưới Sofa, cùng một cột
      items: [
        cat('ghe-don', 'Ghế đơn', 'Armchairs'),
        cat('ghe-an', 'Ghế ăn', 'Dining chairs'),
        cat('don-ghe-bang', 'Đôn – ghế băng', 'Stools & benches'),
        cat('ghe-bar', 'Ghế bar', 'Bar stools'),
      ],
    },
    {
      key: 'ban', title: t('Bàn', 'Tables'), href: '/danh-muc/ban',
      items: [
        cat('ban-an', 'Bàn ăn', 'Dining tables'),
        cat('ban-lam-viec', 'Bàn làm việc', 'Desks'),
        cat('ban-tra-ban-cafe', 'Bàn trà – bàn cafe', 'Coffee tables'),
        cat('ban-console', 'Bàn console', 'Console tables'),
        cat('ban-ben', 'Bàn bên', 'Side tables'),
        cat('ban-tho-dung', 'Bàn thờ', 'Altars'), // gồm cả tủ thờ
      ],
    },
    {
      key: 'giuong', title: t('Giường', 'Beds'), href: '/danh-muc/giuong',
      items: [
        cat('giuong-go', 'Giường gỗ', 'Wooden beds'),
        cat('giuong-boc-vai', 'Giường bọc vải', 'Upholstered beds'),
      ],
    },
    {
      key: 'tu', title: t('Tủ', 'Cabinets'), href: '/danh-muc/tu',
      items: [
        cat('tu-chen', 'Tủ hộc kéo', 'Drawer cabinets'),
        cat('tu-dau-giuong-tu-hoc-keo', 'Tủ đầu giường', 'Bedside tables'),
        cat('ke-tivi', 'Tủ tivi', 'TV consoles'),
      ],
    },
    {
      key: 'ke', title: t('Kệ', 'Shelving'), href: '/danh-muc/ke', stack: 'tu', // xếp dưới Tủ, cùng một cột
      items: [cat('ke-sach-tu-sach', 'Kệ sách – tủ sách', 'Bookcases')],
    },
    // Đứng riêng, ngang hàng các nhóm loại (STT 143).
    { key: 'tu-son-mau', title: t('Tủ sơn màu', 'Painted cabinets'), href: '/danh-muc/tu-son-mau', items: [] },
    {
      key: 'den-trang-tri', title: t('Decor', 'Decor'), href: '/danh-muc/den-trang-tri', showEmpty: true, // luôn hiện đủ 9 mục (STT 150)
      items: [
        cat('tranh', 'Tranh treo tường', 'Wall art'),
        cat('den', 'Đèn trang trí', 'Decorative lamps'),
        cat('tuong-go', 'Tượng Phật gỗ', 'Wooden Buddha statues'),
        cat('guong', 'Gương trang trí', 'Decorative mirrors'),
        cat('do-thuy-tinh', 'Đồ thủy tinh', 'Glassware'),
        cat('gom-su', 'Gốm sứ', 'Ceramics'),
        cat('den-gom', 'Đèn gốm', 'Ceramic lamps'),
        cat('tuong-da-san-vuon', 'Tượng đá để sân vườn', 'Stone garden statues'),
        cat('outdoor', 'Outdoor', 'Outdoor'),
      ],
    },
  ] as MenuColumnDef[],
  /** Hàng dưới cùng: /san-pham sắp xếp sẵn – nhóm tương ứng hiện ĐẦU TIÊN, các sản phẩm khác vẫn hiện phía sau. */
  shortcuts: [
    // Tình trạng hàng: chuyển từ menu Bộ sưu tập sang (lọc đúng nhãn trên thẻ sản phẩm).
    { label: t('Có sẵn tại showroom', 'In stock at showroom'), href: '/san-pham?avail=in-stock' },
    { label: t('Nhận đặt làm', 'Made to order'), href: '/san-pham?avail=made-to-order' },
    { label: t('Hàng mới', 'New arrivals'), href: '/san-pham?sort=newest', hidden: true }, // đã có mục "Sản phẩm mới" trên thanh menu
    { label: t('Bán chạy', 'Best sellers'), href: '/san-pham?sort=popular' },
    { label: t('Giảm giá', 'On sale'), href: '/san-pham?sale=1' },
  ] as MenuLinkDef[],
};

/**
 * 2. PHÒNG – 5 thẻ ảnh 4:3, không banner. Mền gối nhung (`inProducts`) nằm ở cột ảnh cuối menu Sản phẩm;
 * ở trang chủ vẫn là ô thứ 6 trong lưới phòng.
 * Ảnh phòng: admin thay trong CMS (Cấu hình web → "Ảnh loại phòng"), nhận theo đường dẫn phòng.
 * Dùng chung cho menu "Theo phòng", ô "Chọn theo phòng" ở trang chủ, ảnh hero trang phòng. Trống → ô trống.
 * `href`: thẻ không phải trang phòng (Mền gối nhung → bộ sưu tập CMS cùng tên; chưa có bộ sưu tập → /bo-suu-tap).
 * Phòng ↔ danh mục loại: ROOM_GROUPS trong src/data/catalog.ts.
 */
export const ROOM_MENU = {
  // "Tất cả sản phẩm" dễ hiểu nhầm khi khách đang chọn theo phòng → "Xem tất cả phòng": khối "Chọn theo phòng" ở trang chủ (bug sheet STT 39).
  all: { label: t('Xem tất cả phòng', 'See all rooms'), href: '/#chon-theo-phong' } as MenuLinkDef,
  rooms: [
    { slug: 'phong-khach', title: t('Phòng khách', 'Living room'), note: t('sofa, bàn trà, tủ tivi', 'sofas, coffee tables, TV consoles') },
    { slug: 'phong-an', title: t('Phòng ăn', 'Dining room'), note: t('bàn ăn, ghế ăn, tủ ly', 'dining tables, chairs, sideboards') },
    { slug: 'phong-ngu', title: t('Phòng ngủ', 'Bedroom'), note: t('giường, tủ đầu giường', 'beds, bedside tables') },
    { slug: 'phong-lam-viec', title: t('Phòng làm việc', 'Home office'), note: t('bàn làm việc, kệ sách', 'desks, bookcases') },
    { slug: 'phong-tho', href: '/decor', title: t('Decor', 'Decor'), note: t('Đồ trang trí, Indoor, Outdoor', 'wall art, lamps, mirrors, outdoor') },
    { slug: 'men-goi-nhung', href: '/bo-suu-tap/men-goi-nhung', inProducts: true, title: t('Mền gối nhung', 'Velvet bedding'), note: t('mền, gối may theo kích thước', 'made-to-measure quilts & cushions') },
  ] as { slug: string; href?: string; inProducts?: boolean; title: Text; note: Text }[],
};

export const roomHref = (r: { slug: string; href?: string }) => r.href ?? `/${r.slug}`;

/** Nhãn tình trạng hàng cho bộ lọc trang danh sách (ProductBrowser). */
export const STATUS_LINKS: { key: string; title: string; en: string; query: { avail?: string; sale?: true } }[] = [
  { key: 'in-stock', title: 'Có sẵn tại showroom', en: 'In stock at showroom', query: { avail: 'in-stock' } },
  { key: 'made-to-order', title: 'Nhận đặt làm', en: 'Made to order', query: { avail: 'made-to-order' } },
  { key: 'new', title: 'Mới về', en: 'New arrivals', query: { avail: 'new' } },
  { key: 'sale', title: 'Đang giảm giá', en: 'On sale', query: { sale: true } },
];

/**
 * 3. BỘ SƯU TẬP – các cột chữ + 1 ảnh "Mới về" bên phải.
 * Cột đầu `cms`: mọi bộ sưu tập admin đã xuất bản (STT 151), thêm lúc chạy ở src/lib/menu.ts.
 * Mục /bo-suu-tap/<slug>: bộ sưu tập trong CMS, ẩn khi chưa tạo / chưa có sản phẩm.
 */
export const COLLECTION_MENU = {
  all: { label: t('Tất cả bộ sưu tập', 'All collections'), href: '/bo-suu-tap' } as MenuLinkDef,
  cms: { key: 'cms', title: t('Bộ sưu tập', 'Collections') },
  columns: [
    {
      key: 'styles', title: t('Phong cách', 'Styles'),
      items: [
        // Bỏ phong cách "Đông Dương" khỏi Bộ sưu tập (bug sheet STT 56) – xem HIDDEN_STYLES ở src/data/catalog.ts.
        { label: t('Đông Dương', 'Indochine'), href: '/phong-cach/dong-duong', hidden: true },
        { label: t('Đương đại', 'Contemporary'), href: '/phong-cach/duong-dai' },
        { label: t('Mộc mạc', 'Rustic'), href: '/phong-cach/moc-mac' },
        { label: t('Tối giản', 'Minimalist'), href: '/phong-cach/toi-gian' },
      ],
    },
    {
      key: 'occasions', title: t('Theo dịp', 'Occasions'),
      items: [
        { label: t('Đón Tết', 'Lunar New Year'), href: '/bo-suu-tap/don-tet' },
        { label: t('Quà tặng tân gia', 'Housewarming gifts'), href: '/bo-suu-tap/qua-tang-tan-gia' },
      ],
    },
  ] as MenuColumnDef[],
  /** Ảnh bên phải: sản phẩm "Mới về" mới nhất. Không có → bỏ ô ảnh. */
  feature: { kicker: t('Mới về', 'New arrival'), href: '/san-pham?avail=new' },
};

/** 5. VỀ CHÚNG TÔI – 2 cột chữ + banner showroom + hàng "Thương hiệu khác" (CMS). */
export const ABOUT_MENU = {
  columns: [
    {
      key: 'about', title: t("Linh's Furniture", "Linh's Furniture"),
      items: [
        // Trang /ve-chung-toi: tên mục khớp nội dung trang (trước là "Câu chuyện").
        { label: t("Về Linh's", "About Linh's"), href: '/ve-chung-toi' },
        // "Showroom & chỉ đường" trùng trang /lien-he → chỉ giữ "Liên hệ".
        { label: t('Liên hệ', 'Contact'), href: '/lien-he' },
      ],
    },
    {
      key: 'support', title: t('Hỗ trợ', 'Support'),
      items: [
        { label: t('Giao hàng & lắp đặt', 'Delivery & assembly'), href: '/chinh-sach/giao-hang-lap-dat' },
        { label: t('Thanh toán', 'Payment'), href: '/chinh-sach/thanh-toan' },
        { label: t('Đổi trả', 'Returns'), href: '/chinh-sach/doi-tra' },
        { label: t('Bảo hành', 'Warranty'), href: '/chinh-sach/bao-hanh' },
      ],
    },
  ] as MenuColumnDef[],
  showroom: {
    kicker: t('Showroom', 'Showroom'),
    title: t('Ghé showroom 67 Xuân Thuỷ', 'Visit us at 67 Xuan Thuy'),
    link: t('Xem đường đi', 'Get directions'),
    href: '/lien-he',
    img: '/images/hero.webp',
  },
  brandsLabel: t('Thương hiệu khác', 'Other brands'),
  /** Điện thoại: 1 danh sách phẳng theo thứ tự này (cột.vị-trí của mục ở trên), không lặp dữ liệu. */
  mobileOrder: ['about.0', 'support.0', 'support.1', 'support.2', 'support.3', 'about.1'],
};

/**
 * FOOTER – 2 cột liên kết dựng từ CÙNG cấu hình menu ở trên (bug sheet STT 34): cùng đường dẫn, cùng tên mục.
 *   "Sản phẩm": Tất cả sản phẩm + 6 nhóm loại (tiêu đề cột menu Sản phẩm).
 *   "Hỗ trợ khách hàng": Giao hàng & lắp đặt, Thanh toán, Đổi trả, Bảo hành, Liên hệ (thứ tự như menu Về chúng tôi trên điện thoại).
 *   Không lặp "Về Linh's": cột thương hiệu đã giới thiệu ngắn và trang này có trên menu chính (bug sheet: footer 4 cột).
 */
export function footerColumns(locale: 'vi' | 'en' = 'vi'): { title: string; ariaLabel?: string; links: { label: string; href: string }[] }[] {
  const L = (x: Text) => (locale === 'en' ? x.en : x.vi);
  const products = PRODUCT_MENU.columns.filter((c) => !c.hidden && c.href);
  const support = ABOUT_MENU.columns.flatMap((c) => c.items.filter((i) => !i.hidden && i.href !== '/ve-chung-toi'));
  // Liên hệ xuống cuối (sau các trang chính sách).
  const ordered = [...support.filter((i) => i.href !== '/lien-he'), ...support.filter((i) => i.href === '/lien-he')];
  return [
    {
      title: L(MENU_BAR.find((b) => b.key === 'products')!.label),
      links: [{ label: L(PRODUCT_MENU.all.label), href: PRODUCT_MENU.all.href }, ...products.map((c) => ({ label: L(c.title), href: c.href! }))],
    },
    {
      title: locale === 'en' ? 'Customer support' : 'Hỗ trợ khách hàng',
      links: ordered.map((i) => ({ label: L(i.label), href: i.href })),
    },
  ];
}

// ---- Dữ liệu đã dựng (src/lib/menu.ts → Header). Thuần, serializable. ----
export type MenuLink = { label: string; href: string };
export type MenuColumn = { key: string; title: string; href?: string; items: MenuLink[]; stack?: string };
/** img = ảnh thẻ menu, imgCard = ô "Chọn theo phòng" (trang chủ), imgLarge = hero trang phòng. null = chưa có ảnh → ô trống. */
export type RoomCard = { href: string; title: string; note: string; img: string | null; imgCard: string | null; imgLarge: string | null; /** true = thẻ ảnh ở menu Sản phẩm, không nằm trong menu Phòng */ inProducts?: boolean };
export type MenuFeature = { kicker: string; title: string; href: string; img: string } | null;
export type HeaderMenu = {
  topbar: string;
  bar: { key: string; label: string; href: string; panel: boolean }[];
  products: { all: MenuLink; columns: MenuColumn[]; shortcuts: MenuLink[] };
  rooms: { all: MenuLink; rooms: RoomCard[] };
  collections: { all: MenuLink; columns: MenuColumn[]; feature: MenuFeature };
  about: {
    columns: MenuColumn[];
    showroom: { kicker: string; title: string; link: string; href: string; img: string };
    brandsLabel: string;
    /** Danh sách phẳng cho menu điện thoại (ABOUT_MENU.mobileOrder). */
    mobile: MenuLink[];
  };
};

type Locale = 'vi' | 'en';
export const pick = (x: Text, locale: Locale) => (locale === 'en' ? x.en : x.vi);
export const link = (l: MenuLinkDef, locale: Locale): MenuLink => ({ label: pick(l.label, locale), href: l.href });
export const column = (c: MenuColumnDef, locale: Locale): MenuColumn => ({
  key: c.key,
  title: pick(c.title, locale),
  ...(c.href ? { href: c.href } : {}),
  ...(c.stack ? { stack: c.stack } : {}),
  items: c.items.filter((i) => !i.hidden).map((i) => link(i, locale)),
});

/** Gộp nhóm `stack` vào cột của nhóm liền trước; nhóm trước đang ẩn thì tự đứng thành cột. */
export const stackColumns = (columns: MenuColumn[]): MenuColumn[][] =>
  columns.reduce<MenuColumn[][]>((out, c) => {
    const last = out.at(-1);
    if (last && c.stack === last.at(-1)!.key) last.push(c);
    else out.push([c]);
    return out;
  }, []);

/** Menu dựng thuần từ cấu hình (không CMS): giá trị mặc định / dự phòng khi CMS lỗi. */
export function staticMenu(locale: Locale = 'vi'): HeaderMenu {
  return {
    topbar: pick(TOPBAR.text, locale),
    bar: MENU_BAR.filter((b) => !b.hidden).map((b) => ({ key: b.key, label: pick(b.label, locale), href: b.href, panel: b.panel })),
    products: {
      all: link(PRODUCT_MENU.all, locale),
      columns: PRODUCT_MENU.columns.filter((c) => !c.hidden).map((c) => column(c, locale)),
      shortcuts: PRODUCT_MENU.shortcuts.filter((l) => !l.hidden).map((l) => link(l, locale)),
    },
    rooms: {
      all: link(ROOM_MENU.all, locale),
      rooms: ROOM_MENU.rooms.map((r) => ({ href: roomHref(r), title: pick(r.title, locale), note: pick(r.note, locale), img: null, imgCard: null, imgLarge: null, ...(r.inProducts ? { inProducts: true } : {}) })),
    },
    collections: {
      all: link(COLLECTION_MENU.all, locale),
      // Không đếm được sản phẩm → chỉ hiện Phong cách (trang luôn có nội dung).
      columns: COLLECTION_MENU.columns.filter((c) => c.key === 'styles').map((c) => column(c, locale)),
      feature: null,
    },
    about: {
      columns: ABOUT_MENU.columns.map((c) => column(c, locale)),
      showroom: {
        kicker: pick(ABOUT_MENU.showroom.kicker, locale),
        title: pick(ABOUT_MENU.showroom.title, locale),
        link: pick(ABOUT_MENU.showroom.link, locale),
        href: ABOUT_MENU.showroom.href,
        img: ABOUT_MENU.showroom.img,
      },
      brandsLabel: pick(ABOUT_MENU.brandsLabel, locale),
      mobile: ABOUT_MENU.mobileOrder.map((ref) => {
        const [key, i] = ref.split('.');
        return link(ABOUT_MENU.columns.find((c) => c.key === key)!.items[Number(i)], locale);
      }),
    },
  };
}

/** Bộ lọc của các mục menu dẫn tới /san-pham?… → tên mục, dùng làm tiêu đề trang danh sách. */
export function listingTitles(locale: Locale = 'vi'): Record<string, string> {
  const m = staticMenu(locale);
  return Object.fromEntries([...m.bar, ...m.products.shortcuts].flatMap((l) => (l.href.startsWith('/san-pham?') ? [[l.href.split('?')[1], l.label]] : [])));
}

/** Dòng mô tả nhỏ của phòng theo đường dẫn (/phong-khach…): dùng cho "Chọn theo phòng" ở trang chủ. */
export const roomNote = (href: string, locale: Locale = 'vi') => {
  const r = ROOM_MENU.rooms.find((g) => roomHref(g) === href);
  return r ? pick(r.note, locale) : '';
};
