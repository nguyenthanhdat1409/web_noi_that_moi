// Nội dung trang chủ. Sau này lấy từ admin (Payload CMS → trình dựng trang theo khối).
export type Status = 'Có sẵn tại showroom' | 'Mới về' | 'Nhận đặt làm';

export const HERO_PICKS = [
  { name: 'Tủ gỗ 3 cánh tay nắm đồng', code: 'C815C', img: '/images/tu815.webp', alt: 'Tủ gỗ 3 cánh tay nắm đồng mã C815C tại showroom Linh\'s Furniture Thảo Điền', href: '/san-pham/tu-go-3-canh-c815c' },
  { name: 'Bàn cafe vuông có kệ', code: 'C440', img: '/images/cafe440.webp', alt: 'Bàn cafe vuông gỗ tự nhiên có kệ dưới mã C440', href: '/san-pham/ban-cafe-c440' },
  { name: 'Bàn ăn chân xéo', code: 'C852', img: '/images/ban852.webp', alt: 'Bàn ăn gỗ chân xéo mã C852 phong cách Đông Dương', href: '/san-pham/ban-an-c852' },
];

export const COLLECTIONS = {
  main: { name: 'Giường gỗ Đông Dương', kicker: 'Bộ sưu tập phòng ngủ', img: '/images/g3.webp', alt: 'Bộ sưu tập giường gỗ Đông Dương – phòng ngủ nội thất gỗ tự nhiên tại Linh\'s Furniture Quận 2', href: '/phong-ngu/giuong-go' },
  small: [
    { name: 'Tủ sơn màu', kicker: 'Điểm nhấn màu sắc', img: '/images/tu819.webp', alt: 'Tủ gỗ sơn màu cam đỏ 4 cánh tay nắm đồng mã C819 – nội thất Thảo Điền', href: '/tu-son-mau', cutout: true, pos: 'center' },
    { name: 'Mền gối nhung', kicker: 'May theo kích thước', img: '/images/g2.webp', alt: 'Mền gối nhung phối cùng giường gỗ Đông Dương – Linh\'s Furniture', href: '/men-goi-nhung', cutout: false, pos: 'center 72%' },
  ],
};

export const STYLES = [
  { name: 'Đông Dương', desc: 'Gỗ trầm, màn voan, tay nắm đồng', img: '/images/bed4.webp', alt: 'Không gian phòng ngủ phong cách Đông Dương – gỗ trầm màu, tay nắm đồng' },
  { name: 'Đương đại', desc: 'Đường nét gọn, tranh trừu tượng', img: '/images/c836b.webp', alt: 'Không gian nội thất phong cách đương đại – đường nét gọn, tranh trừu tượng' },
  { name: 'Mộc mạc', desc: 'Nắng, gỗ mộc, vải thô', img: '/images/g1.webp', alt: 'Phòng ngủ phong cách mộc mạc – gỗ tự nhiên sáng màu, vải thô' },
  { name: 'Tối giản', desc: 'Ít món, tỉ lệ chuẩn, nhiều khoảng thở', img: '/images/c485.webp', alt: 'Không gian nội thất tối giản – ít món đồ, tỉ lệ chuẩn, nhiều khoảng thở' },
];

export const SPACES = [
  { name: 'Phòng khách', href: '/phong-khach', img: '/images/cafe727.webp', alt: 'Nội thất phòng khách gỗ tự nhiên – bàn cafe, ghế sofa phong cách Đông Dương', cutout: false },
  { name: 'Phòng ăn', href: '/phong-an', img: '/images/ban851.webp', alt: 'Bàn ăn tròn gỗ chân xéo phòng ăn tại showroom Linh\'s Furniture Quận 2', cutout: true },
  { name: 'Phòng ngủ', href: '/phong-ngu', img: '/images/c780.webp', alt: 'Giường gỗ Đông Dương phòng ngủ – nội thất gỗ tự nhiên Thảo Điền', cutout: false },
  { name: 'Phòng làm việc', href: '/phong-lam-viec', img: '/images/desk.webp', alt: 'Bàn làm việc gỗ tự nhiên chân thanh mảnh – nội thất phòng làm việc', cutout: true },
  { name: 'Góc trang trí', href: '/phu-kien', img: '/images/den42.webp', alt: 'Đèn gốm và phụ kiện trang trí góc nhà phong cách Đông Dương', cutout: false },
];

export type Product = { id: string; name: string; code: string; material: string; status: Status; img: string; alt?: string; href: string };
export const PRODUCTS: Product[] = [
  { id: 'a', name: 'Tủ gỗ 3 cánh tay nắm đồng', code: 'C815C', material: 'Gỗ tự nhiên, tay nắm đồng', status: 'Có sẵn tại showroom', img: '/images/tu815.webp', alt: 'Tủ gỗ tự nhiên 3 cánh tay nắm đồng mã C815C – có sẵn tại showroom Thảo Điền Quận 2', href: '/san-pham/tu-go-3-canh-c815c' },
  { id: 'b', name: 'Bàn cafe vuông có kệ dưới', code: 'C440', material: 'Gỗ tự nhiên, nâu trầm', status: 'Có sẵn tại showroom', img: '/images/cafe440.webp', alt: 'Bàn cafe vuông gỗ tự nhiên nâu trầm có kệ dưới mã C440', href: '/san-pham/ban-cafe-c440' },
  { id: 'c', name: 'Bàn ăn chân xéo', code: 'C852', material: 'Gỗ tự nhiên, nâu trầm', status: 'Mới về', img: '/images/ban852.webp', alt: 'Bàn ăn gỗ tự nhiên nâu trầm chân xéo mã C852 – mới về tại Linh\'s Furniture', href: '/san-pham/ban-an-c852' },
  { id: 'd', name: 'Bàn ăn tròn chân xéo', code: 'C851', material: 'Gỗ tự nhiên, nâu trầm', status: 'Mới về', img: '/images/ban851.webp', alt: 'Bàn ăn tròn gỗ tự nhiên chân xéo mã C851 phong cách Đông Dương', href: '/san-pham/ban-an-tron-c851' },
  { id: 'e', name: 'Tủ sơn màu cam đỏ 4 cánh', code: 'C819', material: 'Gỗ sơn màu, tay nắm đồng', status: 'Nhận đặt làm', img: '/images/tu819.webp', alt: 'Tủ sơn màu cam đỏ 4 cánh tay nắm đồng mã C819 – đặt làm theo màu yêu cầu', href: '/san-pham/tu-son-mau-c819' },
  { id: 'f', name: 'Bàn thờ đứng đầu cuốn', code: 'C753F', material: 'Gỗ tự nhiên, nâu trầm', status: 'Nhận đặt làm', img: '/images/tho753f.webp', alt: 'Bàn thờ đứng gỗ tự nhiên đầu cuốn mã C753F – đặt làm theo kích thước', href: '/san-pham/ban-tho-c753f' },
  { id: 'g', name: 'Bàn làm việc chân thanh mảnh', code: 'C806', material: 'Gỗ tự nhiên, nâu trầm', status: 'Có sẵn tại showroom', img: '/images/desk.webp', alt: 'Bàn làm việc gỗ tự nhiên chân thanh mảnh mã C806 – có sẵn tại showroom', href: '/san-pham/ban-lam-viec-c806' },
  { id: 'h', name: 'Bàn thờ đứng mặt cong', code: 'C753H', material: 'Gỗ tự nhiên, nâu trầm', status: 'Nhận đặt làm', img: '/images/tho753h.webp', alt: 'Bàn thờ đứng gỗ tự nhiên mặt cong mã C753H – đặt làm theo kích thước nhà', href: '/san-pham/ban-tho-c753h' },
];
export const PRODUCT_TABS = [
  { id: 'noibat', label: 'Nổi bật', order: 'abecgdfh' },
  { id: 'moi', label: 'Mới về', order: 'cdabegfh' },
  { id: 'cosan', label: 'Có sẵn tại showroom', order: 'abgcdefh' },
];

export const JOURNAL = {
  main: { cat: 'Bố trí căn hộ', title: 'Phòng ngủ Đông Dương trong căn hộ hai phòng ngủ', desc: 'Chọn giường, tủ đầu giường và ánh sáng sao cho ấm mà không nặng nề.', img: '/images/c780.webp', alt: 'Phòng ngủ phong cách Đông Dương trong căn hộ – giường gỗ tự nhiên tủ đầu giường', href: '/cam-hung/phong-ngu-dong-duong' },
  side: [
    { cat: 'Phối đồ', title: 'Gối nhung và giường gỗ: phối màu sao cho ấm', img: '/images/g5.webp', alt: 'Gối nhung phối cùng giường gỗ Đông Dương – gợi ý phối màu nội thất phòng ngủ', href: '/cam-hung/goi-nhung-giuong-go', cutout: false },
    { cat: 'Màu sắc', title: 'Tủ sơn màu: chọn màu nào cho phòng khách?', img: '/images/tu819.webp', alt: 'Tủ sơn màu cam đỏ trong phòng khách – gợi ý chọn màu tủ gỗ nội thất', href: '/cam-hung/chon-mau-tu-son', cutout: true },
  ],
};

// ---- Kiểu dữ liệu các khối trang chủ (CMS → component) + giá trị mặc định khi CMS trống. ----
export type LinkData = { label: string; href: string; newTab?: boolean };

export type HeroSlide = { src: string; alt: string };
export type HeroButton = { kind: 'link' | 'booking'; label: string; href?: string; className: string; external?: boolean };
export type HeroPick = { name: string; code: string; img: string; alt: string; href: string; price?: string };
export type HeroData = {
  kicker: string;
  heading: string;
  subheading: string;
  slides: HeroSlide[];
  buttons: HeroButton[];
  picksHeading: string;
  picks: HeroPick[];
};

export type CollectionItem = { name: string; kicker: string; img: string; alt: string; href: string; cutout?: boolean; pos?: string };
export type CollectionsData = {
  anchor: string;
  kicker: string;
  heading: string;
  intro: string;
  mainLinkLabel: string;
  main: CollectionItem;
  small: CollectionItem[];
};

export type StyleItem = { name: string; desc: string; img: string; alt: string; href: string };
export type StylesData = { kicker: string; heading: string; intro: string; items: StyleItem[] };

export type SpaceItem = { name: string; href: string; img: string; alt: string; cutout: boolean };
export type SpacesData = { kicker: string; heading: string; viewAll: LinkData | null; items: SpaceItem[] };

export type ProductCard = Product & { price?: string };
export type ProductTabData = { id: string; label: string; items: ProductCard[] };
/** source "new" = tự động lấy sản phẩm "Mới về" (src/lib/home.ts → khối newArrivals). */
export type FeaturedProductsData = { heading: string; viewAll: LinkData | null; tabs: ProductTabData[]; source?: 'manual' | 'new' };

/** "Sản phẩm mới": sản phẩm có nhãn "Mới về", mới nhất trước. */
export type NewArrivalsData = { heading: string; viewAll: LinkData; items: ProductCard[] };

/** Một ô "Chọn theo phòng" – cùng nguồn với menu "Theo phòng". */
export type RoomCardData = { title: string; href: string; img: string; note: string };
export type RoomsData = { kicker: string; heading: string; viewAll: LinkData | null; rooms: RoomCardData[] };

/** "Bộ sưu tập nổi bật" + "Phong cách" gộp thành một dải. */
export type CollectionsStripData = { collections: CollectionsData; styles: StylesData };

export type JournalMain = { cat: string; title: string; desc: string; img: string; alt: string; href: string };
export type JournalSide = { cat: string; title: string; img: string; alt: string; href: string; cutout: boolean };
export type JournalData = { kicker: string; heading: string; viewAll: LinkData | null; main: JournalMain; side: JournalSide[] };

export type BrandFact = { value: string; label: string };
export type BrandStoryData = { kicker: string; heading: string; text: string; img: string; alt: string; facts: BrandFact[]; link: LinkData };

export type HomeSection =
  | { type: 'hero'; data: HeroData }
  | { type: 'featuredCollections'; data: CollectionsData }
  | { type: 'styles'; data: StylesData }
  | { type: 'spaces'; data: SpacesData }
  | { type: 'featuredProducts'; data: FeaturedProductsData }
  | { type: 'journal'; data: JournalData }
  | { type: 'brandStory'; data: BrandStoryData }
  // Khối dựng lại ở src/lib/home.ts (không đến thẳng từ CMS):
  | { type: 'newArrivals'; data: NewArrivalsData }
  | { type: 'rooms'; data: RoomsData }
  | { type: 'collectionsStrip'; data: CollectionsStripData };

/** Đường dẫn mặc định của một phong cách (giữ đúng cách tạo slug của giao diện cũ). */
export const styleHref = (name: string) =>
  `/phong-cach/${name.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd').replace(/\s+/g, '-')}`;

export const HERO_DEFAULT: HeroData = {
  kicker: 'Nội thất gỗ · Thảo Điền, Quận 2 từ 2016',
  heading: 'Nội thất gỗ mang *hồn Đông Dương*',
  subheading: 'Gỗ trầm màu, tay nắm đồng, đường chạm mềm – làm ra để sống cùng bạn nhiều năm. Showroom tại 67 Xuân Thủy, Thảo Điền, Quận 2.',
  // 3 slide placeholder – CMS có ảnh nền/slide sẽ thay thế
  slides: [
    { src: '', alt: 'Ảnh 1 – Không gian phòng khách nội thất gỗ Đông Dương' },
    { src: '', alt: 'Ảnh 2 – Phòng ngủ gỗ tự nhiên tại showroom Thảo Điền' },
    { src: '', alt: 'Ảnh 3 – Bộ bàn ăn gỗ tự nhiên Linh\'s Furniture' },
  ],
  buttons: [
    { kind: 'link', label: 'Khám phá bộ sưu tập', href: '#bo-suu-tap', className: 'btn btn-primary btn-square' },
    { kind: 'booking', label: 'Đặt lịch xem showroom', className: 'btn-text' },
  ],
  picksHeading: 'Sản phẩm nổi bật',
  picks: HERO_PICKS,
};

export const COLLECTIONS_DEFAULT: CollectionsData = {
  anchor: 'bo-suu-tap',
  kicker: 'Bộ sưu tập',
  heading: 'Bộ sưu tập nổi bật',
  intro: 'Mỗi bộ sưu tập là một cách sống: chọn một bộ, xem trọn những món đi cùng nhau.',
  mainLinkLabel: 'Khám phá bộ sưu tập',
  main: COLLECTIONS.main,
  small: COLLECTIONS.small,
};

export const STYLES_DEFAULT: StylesData = {
  kicker: 'Phong cách nội thất',
  heading: 'Bạn thuộc về *phong cách* nào?',
  intro: 'Chọn một phong cách để xem không gian mẫu và những sản phẩm được dùng trong đó.',
  items: STYLES.map((s) => ({ ...s, href: styleHref(s.name) })),
};

export const SPACES_DEFAULT: SpacesData = {
  kicker: 'Theo phòng',
  heading: 'Chọn theo phòng',
  viewAll: { label: 'Tất cả sản phẩm', href: '/san-pham' },
  items: SPACES,
};

export const FEATURED_PRODUCTS_DEFAULT: FeaturedProductsData = {
  heading: 'Sản phẩm nổi bật',
  viewAll: null,
  tabs: PRODUCT_TABS.map((t) => ({
    id: t.id,
    label: t.label,
    items: t.order.split('').map((id) => PRODUCTS.find((p) => p.id === id)!).filter(Boolean),
  })),
};

export const JOURNAL_DEFAULT: JournalData = {
  kicker: 'Cảm hứng',
  heading: 'Không gian sống',
  viewAll: { label: 'Tất cả bài viết', href: '/cam-hung' },
  main: JOURNAL.main,
  side: JOURNAL.side,
};

export const BRAND_STORY_DEFAULT: BrandStoryData = {
  kicker: "Về Linh's Furniture",
  heading: 'Giữ nét đẹp nhà Việt xưa, *vừa vặn* căn hộ hôm nay',
  text: "Từ năm 2016 ở Thảo Điền, Quận 2, Linh's theo đuổi một thẩm mỹ: gỗ trầm, đường chạm tiết chế, tay nắm đồng ấm. Mỗi món đồ được làm để dùng lâu, và có thể làm lại theo đúng kích thước nhà bạn.",
  img: '',
  alt: '',
  facts: [
    { value: '2016', label: 'Bắt đầu ở Thảo Điền' },
    { value: 'Gỗ tự nhiên', label: 'Ghi rõ trên từng sản phẩm' },
    { value: 'Theo yêu cầu', label: 'Đổi kích thước, màu gỗ' },
  ],
  link: { label: 'Câu chuyện của chúng tôi', href: '/ve-chung-toi' },
};

export const NEW_ARRIVALS_DEFAULT = {
  heading: 'Sản phẩm mới',
  viewAll: { label: 'Xem tất cả hàng mới', href: '/san-pham?avail=new' } as LinkData,
};

/**
 * Thứ tự mặc định các khối trang chủ (khi CMS chưa có layout):
 * Hero · Sản phẩm mới · Chọn theo phòng · Bộ sưu tập + Phong cách · Cảm hứng · Về Linh's.
 */
export const HOME_SECTIONS_DEFAULT: HomeSection[] = [
  { type: 'hero', data: HERO_DEFAULT },
  { type: 'featuredProducts', data: { ...FEATURED_PRODUCTS_DEFAULT, heading: NEW_ARRIVALS_DEFAULT.heading, viewAll: NEW_ARRIVALS_DEFAULT.viewAll, source: 'new' } },
  { type: 'spaces', data: SPACES_DEFAULT },
  { type: 'featuredCollections', data: COLLECTIONS_DEFAULT },
  { type: 'styles', data: STYLES_DEFAULT },
  { type: 'journal', data: JOURNAL_DEFAULT },
  { type: 'brandStory', data: BRAND_STORY_DEFAULT },
];

/** Chia lưới "Chọn theo phòng" thành các hàng 2 hoặc 3 ô (lưới 6 cột) để không còn ô trống: 5 → 2 + 3, 4 → 2 + 2, 6 → 3 + 3, 7 → 2 + 2 + 3. */
export function roomSpans(n: number): number[] {
  if (n <= 0) return [];
  if (n <= 3) return Array(n).fill(6 / n);
  const rows: number[] = [];
  let left = n;
  if (left % 3 === 1) { rows.push(2, 2); left -= 4; }
  else if (left % 3 === 2) { rows.push(2); left -= 2; }
  while (left > 0) { rows.push(3); left -= 3; }
  return rows.flatMap((k) => Array(k).fill(6 / k));
}
