// Dữ liệu demo để trình bày web với khách (Linh's Furniture – nội thất gỗ Đông Dương, Thảo Điền).
// Ảnh chỉ dùng 24 ảnh có sẵn trong public/images. Giá là giá tham khảo cho demo.

export type Availability = 'in-stock' | 'new' | 'made-to-order';

export type DemoVariant = {
  code: string;
  size?: string;
  color?: string;
  material?: string;
  price: number;
  salePrice?: number;
  inStock?: boolean;
};

export type DemoProduct = {
  code: string;
  slug: string;
  name: string;
  nameEn: string;
  material: string;
  materialEn: string;
  price: number;
  salePrice?: number;
  availability: Availability;
  featured?: boolean;
  /** slug danh mục (phòng + mục con) */
  categories: string[];
  /** ảnh đầu tiên = ảnh đại diện, cả danh sách = bộ ảnh */
  images: string[];
  short: string;
  shortEn?: string;
  desc: string[];
  descEn?: string[];
  size: string;
  finish: string;
  warranty?: string;
  leadTime?: string;
  variants?: DemoVariant[];
};

const tr = (n: number) => Math.round(n * 1_000_000);
const k = (n: number) => n * 1000;

export const GO_DO = 'Gỗ gõ đỏ';
export const CAM_XE = 'Gỗ căm xe';
export const HUONG = 'Gỗ hương';
export const OC_CHO = 'Gỗ óc chó';
export const SOI = 'Gỗ sồi';

export const DEMO_PRODUCTS: DemoProduct[] = [
  // ---------- 8 sản phẩm gốc (giữ mã + slug) ----------
  {
    code: 'C815C',
    slug: 'tu-go-3-canh-c815c',
    name: 'Tủ gỗ 3 cánh tay nắm đồng',
    nameEn: 'Three-door wooden cabinet with brass handles',
    material: 'Gỗ gõ đỏ, tay nắm đồng',
    materialEn: 'Solid red padauk wood, brass handles',
    price: tr(38.5),
    availability: 'in-stock',
    featured: true,
    categories: ['tu', 'ke-tivi'],
    images: ['tu815.webp', 'c836b.webp'],
    short: 'Tủ áo 3 cánh gỗ gõ đỏ nguyên khối, tay nắm đồng đúc, bên trong chia thanh treo và 4 ngăn xếp.',
    shortEn: 'Three-door solid padauk wardrobe with cast brass handles, hanging rail and four shelves inside.',
    desc: [
      'C815C là mẫu tủ áo được khách chọn nhiều nhất ở showroom Thảo Điền: dáng đứng, chân cao 12 cm để dễ lau sàn, mặt cánh ghép tấm với đường chỉ âm chạy viền rất tiết chế.',
      'Tay nắm đồng được đúc thủ công, để lâu sẽ lên màu trầm tự nhiên. Bên trong gồm một khoang treo đồ dài và một khoang 4 ngăn xếp, có thể đổi bố trí khi đặt làm.',
    ],
    descEn: [
      'C815C is our best-selling wardrobe at the Thao Dien showroom: an upright silhouette on 12 cm legs, panelled doors and a restrained recessed bead around the frame.',
      'The hand-cast brass handles develop a warm patina over time. Inside: one long hanging section and four shelves – the layout can be changed for custom orders.',
    ],
    size: 'D150 x R60 x C200 cm',
    finish: 'PU mờ màu nâu trầm',
    variants: [
      { code: 'C815C-GD', material: GO_DO, price: tr(38.5) },
      { code: 'C815C-CX', material: CAM_XE, price: tr(34.8) },
    ],
  },
  {
    code: 'C440',
    slug: 'ban-cafe-c440',
    name: 'Bàn cafe vuông có kệ dưới',
    nameEn: 'Square coffee table with lower shelf',
    material: 'Gỗ căm xe, nâu trầm',
    materialEn: 'Solid cam xe (Burmese ironwood), dark brown',
    price: tr(8.9),
    salePrice: tr(7.8),
    availability: 'in-stock',
    featured: true,
    categories: ['ban', 'ban-tra-ban-cafe'],
    images: ['cafe440.webp', 'cafe727.webp'],
    short: 'Bàn cafe vuông gỗ căm xe, kệ dưới để sách báo, góc bo mềm an toàn cho nhà có trẻ nhỏ.',
    shortEn: 'Square cam xe coffee table with a lower shelf for books and softly rounded corners.',
    desc: [
      'Bàn cafe C440 có mặt vuông 90 cm, vừa với sofa 2–3 chỗ trong căn hộ. Kệ dưới đủ rộng để đặt sách, khay trà hoặc giỏ mây.',
      'Gỗ căm xe nặng, cứng và ít cong vênh, hợp khí hậu nóng ẩm Sài Gòn. Các góc được bo tròn bằng tay để an toàn khi đi lại.',
    ],
    descEn: [
      'The C440 has a 90 cm square top that suits a 2–3 seat sofa in an apartment. The lower shelf holds books, a tea tray or a rattan basket.',
      'Cam xe is a dense, hard timber that resists warping in Saigon’s humid climate. Every corner is rounded by hand.',
    ],
    size: 'D90 x R90 x C42 cm',
    finish: 'Dầu tự nhiên, màu nâu trầm',
  },
  {
    code: 'C852',
    slug: 'ban-an-c852',
    name: 'Bàn ăn chân xéo',
    nameEn: 'Dining table with angled legs',
    material: 'Gỗ căm xe, nâu trầm',
    materialEn: 'Solid cam xe wood, dark brown',
    price: tr(22.5),
    availability: 'new',
    featured: true,
    categories: ['ban', 'ban-an'],
    images: ['ban852.webp', 'ban851.webp'],
    short: 'Bàn ăn chữ nhật chân xéo gỗ căm xe, mặt dày 4 cm, ngồi thoải mái 6–8 người.',
    shortEn: 'Rectangular cam xe dining table on angled legs, 4 cm thick top, seats 6–8.',
    desc: [
      'Chân bàn xéo nhẹ ra ngoài giúp bàn đứng vững mà vẫn thanh thoát, không vướng chân khi kéo ghế. Mặt bàn ghép thanh lớn, vân gỗ chạy dọc liền mạch.',
      'Có hai kích thước 1m6 và 1m8; nhận làm dài hơn hoặc đổi sang gỗ gõ đỏ theo yêu cầu. Phối đẹp với ghế ăn tựa cong C855.',
    ],
    descEn: [
      'Slightly splayed legs keep the table stable while looking light, and leave room for chairs. The top is made of wide boards with a continuous grain.',
      'Available in 1.6 m and 1.8 m; longer sizes or red padauk on request. Pairs well with the C855 curved-back chair.',
    ],
    size: 'D160/180 x R90 x C76 cm',
    finish: 'PU mờ chống thấm, màu nâu trầm',
    variants: [
      { code: 'C852-16', size: '1m6 x 0m9', price: tr(22.5) },
      { code: 'C852-18', size: '1m8 x 0m9', price: tr(25.8) },
    ],
  },
  {
    code: 'C851',
    slug: 'ban-an-tron-c851',
    name: 'Bàn ăn tròn chân xéo',
    nameEn: 'Round dining table with angled legs',
    material: 'Gỗ căm xe, nâu trầm',
    materialEn: 'Solid cam xe wood, dark brown',
    price: tr(18.9),
    availability: 'new',
    featured: true,
    categories: ['ban', 'ban-an'],
    images: ['ban851.webp', 'ban852.webp'],
    short: 'Bàn ăn tròn gỗ căm xe chân xéo, hợp căn hộ nhỏ và gia đình 4–6 người.',
    desc: [
      'Bàn tròn giúp mọi người ngồi gần nhau hơn và tiết kiệm diện tích ở góc bếp căn hộ. Bốn chân xéo nối giằng chữ thập bên dưới, đứng rất chắc.',
      'Đường kính 1m2 cho 4 người, 1m4 cho 6 người. Có thể làm thêm mâm xoay gỗ đặt trên mặt bàn.',
    ],
    size: 'Ø120/140 x C76 cm',
    finish: 'PU mờ chống thấm, màu nâu trầm',
    variants: [
      { code: 'C851-12', size: 'Ø1m2', price: tr(18.9) },
      { code: 'C851-14', size: 'Ø1m4', price: tr(21.5) },
    ],
  },
  {
    code: 'C819',
    slug: 'tu-son-mau-c819',
    name: 'Tủ sơn màu cam đỏ 4 cánh',
    nameEn: 'Four-door painted cabinet, burnt orange',
    material: 'Gỗ sồi sơn màu, tay nắm đồng',
    materialEn: 'Painted oak, brass handles',
    price: tr(32),
    availability: 'made-to-order',
    featured: true,
    categories: ['tu-son-mau'],
    images: ['tu819.webp', 'tu815.webp'],
    short: 'Tủ 4 cánh sơn màu cam đỏ, tay nắm đồng – điểm nhấn màu sắc cho phòng khách hoặc hành lang.',
    shortEn: 'Four-door cabinet in burnt-orange paint with brass handles – a statement piece for living rooms.',
    desc: [
      'C819 là mẫu tủ sơn màu đặc trưng của Linh’s: khung gỗ sồi, sơn nhiều lớp và chà tay giữa các lớp để bề mặt mịn, có chiều sâu màu.',
      'Màu cam đỏ hợp với tường trắng và sàn gỗ; ngoài ra nhận sơn xanh rêu, xanh cổ vịt hoặc theo mẫu màu khách mang đến.',
    ],
    size: 'D160 x R45 x C90 cm',
    finish: 'Sơn PU nhiều lớp, chà tay',
    variants: [
      { code: 'C819-CD', color: 'Cam đỏ', price: tr(32) },
      { code: 'C819-XR', color: 'Xanh rêu', price: tr(32) },
    ],
  },
  {
    code: 'C753F',
    slug: 'ban-tho-c753f',
    name: 'Bàn thờ đứng đầu cuốn',
    nameEn: 'Standing altar with scrolled ends',
    material: 'Gỗ hương, nâu trầm',
    materialEn: 'Solid rosewood (go huong), dark brown',
    price: tr(28.5),
    availability: 'made-to-order',
    categories: ['ban', 'ban-tho-dung'],
    images: ['tho753f.webp', 'tho753h.webp'],
    short: 'Bàn thờ đứng gỗ hương đầu cuốn, kích thước theo thước Lỗ Ban, có hộc kéo và khoang dưới.',
    desc: [
      'Hai đầu bàn cuốn tròn mềm theo dáng án thư xưa, mặt bàn phẳng rộng để bày bát hương, đèn và lọ hoa. Gỗ hương có mùi thơm nhẹ và vân đẹp.',
      'Kích thước được làm theo cung tốt của thước Lỗ Ban (127 cm, 153 cm…). Nhân viên tư vấn có thể đến đo vị trí đặt bàn thờ tại nhà.',
    ],
    size: 'D127/153 x R61 x C127 cm',
    finish: 'PU bóng mờ, màu nâu trầm',
    variants: [
      { code: 'C753F-127', size: '1m27', price: tr(28.5) },
      { code: 'C753F-153', size: '1m53', price: tr(34.5) },
    ],
  },
  {
    code: 'C806',
    slug: 'ban-lam-viec-c806',
    name: 'Bàn làm việc chân thanh mảnh',
    nameEn: 'Writing desk with slender legs',
    material: 'Gỗ căm xe, nâu trầm',
    materialEn: 'Solid cam xe wood, dark brown',
    price: tr(12.8),
    availability: 'in-stock',
    categories: ['ban', 'ban-lam-viec'],
    images: ['desk.webp', 'hero.webp'],
    short: 'Bàn làm việc gỗ căm xe chân thanh mảnh, 2 hộc kéo nhỏ, gọn cho góc làm việc tại nhà.',
    desc: [
      'Dáng bàn viết kiểu cũ với chân vuông thót dần xuống dưới, nhìn nhẹ nhàng nhưng chịu lực tốt. Hai hộc kéo nông để bút, sổ và sạc điện thoại.',
      'Mặt bàn sâu 60 cm đủ cho laptop và màn hình 24 inch. Mặt sau hoàn thiện như mặt trước nên có thể đặt giữa phòng.',
    ],
    size: 'D120/140 x R60 x C76 cm',
    finish: 'Dầu tự nhiên',
    variants: [
      { code: 'C806-12', size: '1m2', price: tr(12.8) },
      { code: 'C806-14', size: '1m4', price: tr(14.2) },
    ],
  },
  {
    code: 'C753H',
    slug: 'ban-tho-c753h',
    name: 'Bàn thờ đứng mặt cong',
    nameEn: 'Standing altar with curved top',
    material: 'Gỗ hương, nâu trầm',
    materialEn: 'Solid rosewood, dark brown',
    price: tr(38),
    availability: 'made-to-order',
    categories: ['ban', 'ban-tho-dung'],
    images: ['tho753h.webp', 'tho753f.webp'],
    short: 'Bàn thờ đứng gỗ hương mặt cong, chân quỳ, chạm hoa văn tiết chế – hợp căn hộ hiện đại.',
    desc: [
      'Mặt bàn cong nhẹ hai đầu, chân quỳ cách điệu, hoa văn chỉ chạm ở yếm bàn nên tổng thể trang nghiêm mà không rườm rà.',
      'Bên dưới có kệ để kinh sách, đồ lễ. Nhận làm theo thước Lỗ Ban và tư vấn hướng đặt bàn thờ trong căn hộ.',
    ],
    size: 'D153/175 x R61 x C127 cm',
    finish: 'PU bóng mờ, màu nâu trầm',
    variants: [
      { code: 'C753H-153', size: '1m53', price: tr(38) },
      { code: 'C753H-175', size: '1m75', price: tr(44.5) },
    ],
  },

  // ---------- Phòng ngủ ----------
  {
    code: 'C780',
    slug: 'giuong-phan-nan-c780',
    name: 'Giường thấp phản nan',
    nameEn: 'Low platform bed with slatted base',
    material: 'Gỗ gõ đỏ',
    materialEn: 'Solid red padauk wood',
    price: tr(26.8),
    availability: 'new',
    featured: true,
    categories: ['giuong', 'giuong-go'],
    images: ['c780.webp', 'c780b.webp', 'bed.webp'],
    short: 'Giường thấp kiểu phản, đầu giường nan gỗ gõ đỏ – mộc mạc, thoáng và rất hợp khí hậu Sài Gòn.',
    shortEn: 'Low platform bed in red padauk with a slatted headboard – airy and well suited to Saigon’s climate.',
    desc: [
      'Lấy cảm hứng từ chiếc phản gỗ trong nhà Việt xưa, C780 có chiều cao thấp, mặt phản nan thưa giúp nệm thoáng khí và không bị ẩm vào mùa mưa.',
      'Đầu giường nan dọc đơn giản, có thể đặt thêm nệm tựa bọc vải (xem mẫu C780B). Mép giường rộng 12 cm, ngồi lên như một chiếc ghế dài.',
    ],
    descEn: [
      'Inspired by the traditional Vietnamese wooden daybed, the C780 sits low with an open slatted base so the mattress stays dry in the rainy season.',
      'The headboard is a simple row of vertical slats; an upholstered headrest can be added (see C780B). The 12 cm frame ledge doubles as a bench.',
    ],
    size: 'D200 x R160/180 x C85 cm (đầu giường)',
    finish: 'Dầu tự nhiên',
    variants: [
      { code: 'C780-16', size: '1m6 x 2m', price: tr(26.8) },
      { code: 'C780-18', size: '1m8 x 2m', price: tr(29.5) },
    ],
  },
  {
    code: 'C780B',
    slug: 'giuong-phan-nan-dau-boc-nem-c780b',
    name: 'Giường phản nan đầu bọc nệm kem',
    nameEn: 'Platform bed with cream upholstered headboard',
    material: 'Gỗ căm xe, nệm bọc vải linen',
    materialEn: 'Cam xe wood, linen upholstery',
    price: tr(24.5),
    salePrice: tr(21.5),
    availability: 'in-stock',
    featured: true,
    categories: ['giuong', 'giuong-go', 'giuong-boc-vai'],
    images: ['c780b.webp', 'c780.webp', 'g2.webp'],
    short: 'Khung phản nan gỗ căm xe, đầu giường bọc nệm màu kem êm lưng – mẫu đang có sẵn tại showroom.',
    desc: [
      'Cùng khung phản thấp với C780 nhưng đầu giường được bọc nệm mút dày 8 cm, vải linen màu kem tháo rời giặt được. Tựa lưng đọc sách rất thoải mái.',
      'Phối cùng mền gối nhung màu vàng nghệ hoặc đỏ gạch để giường ấm hơn. Mẫu trưng bày đang giảm giá trong tháng.',
    ],
    size: 'D200 x R160/180 x C95 cm (đầu giường)',
    finish: 'PU mờ, màu nâu trầm',
    variants: [
      { code: 'C780B-16', size: '1m6 x 2m', price: tr(24.5), salePrice: tr(21.5) },
      { code: 'C780B-18', size: '1m8 x 2m', price: tr(27.2), salePrice: tr(23.9) },
    ],
  },
  {
    code: 'C812',
    slug: 'giuong-4-cot-man-voan-c812',
    name: 'Giường 4 cột màn voan',
    nameEn: 'Four-poster bed with voile canopy',
    material: 'Gỗ gõ đỏ, màn voan',
    materialEn: 'Red padauk wood, voile canopy',
    price: tr(39.5),
    availability: 'made-to-order',
    featured: true,
    categories: ['giuong', 'giuong-go'],
    images: ['bed4.webp', 'hero.webp'],
    short: 'Giường 4 cột gỗ gõ đỏ treo màn voan – nét Đông Dương rõ nhất cho phòng ngủ trần cao.',
    desc: [
      'Bốn cột tiện tròn cao 2m1, khung trên để treo màn voan hoặc màn tuyn chống muỗi. Đầu giường chạm song tiện giống cửa sổ nhà xưa.',
      'Phù hợp phòng ngủ có trần từ 2m7 trở lên. Nhận làm thấp cột hoặc bỏ khung trên cho căn hộ trần thấp.',
    ],
    size: 'D210 x R170/190 x C210 cm',
    finish: 'PU mờ, màu nâu trầm',
    variants: [
      { code: 'C812-16', size: '1m6 x 2m', price: tr(39.5) },
      { code: 'C812-18', size: '1m8 x 2m', price: tr(44.8) },
    ],
  },
  {
    code: 'C816',
    slug: 'giuong-dau-nan-soc-c816',
    name: 'Giường đầu nan sọc',
    nameEn: 'Bed with striped slatted headboard',
    material: 'Gỗ sồi tự nhiên',
    materialEn: 'Solid oak',
    price: tr(18.9),
    availability: 'new',
    categories: ['giuong', 'giuong-go'],
    images: ['g3.webp', 'g1.webp', 'g4.webp', 'g5.webp'],
    short: 'Giường gỗ sồi đầu nan sọc màu sáng, nhẹ nhàng cho phòng ngủ phong cách mộc mạc.',
    desc: [
      'Đầu giường gồm các nan gỗ sồi xếp sọc xen kẽ hai độ dày, tạo nhịp điệu nhẹ khi có nắng chiếu. Màu gỗ sáng giúp phòng nhỏ trông rộng hơn.',
      'Khung giường chân cao 25 cm, gầm thoáng để đặt hộc kéo hoặc giỏ đựng đồ. Lô hàng mới về, có sẵn cả hai kích thước.',
    ],
    size: 'D200 x R160/180 x C100 cm (đầu giường)',
    finish: 'Dầu tự nhiên, giữ màu gỗ sáng',
    variants: [
      { code: 'C816-16', size: '1m6 x 2m', price: tr(18.9) },
      { code: 'C816-18', size: '1m8 x 2m', price: tr(21.2) },
    ],
  },
  {
    code: 'C485',
    slug: 'giuong-dau-lien-tam-c485',
    name: 'Giường đầu liền tấm phản nan',
    nameEn: 'Solid-panel headboard bed with slatted base',
    material: 'Gỗ óc chó',
    materialEn: 'Solid walnut',
    price: tr(36.5),
    availability: 'in-stock',
    categories: ['giuong', 'giuong-go'],
    images: ['c485.webp', 'bed.webp'],
    short: 'Giường gỗ óc chó đầu giường liền một tấm, phản nan bên dưới – tối giản và sang.',
    desc: [
      'Đầu giường là một tấm gỗ óc chó ghép liền vân, cạnh trên bo tròn mềm. Vân óc chó nâu sô-cô-la tự nhiên nên không cần nhuộm màu.',
      'Phản nan bên dưới giúp nệm thoáng; chân giường lùi vào trong tạo cảm giác giường “lơ lửng” trên sàn.',
    ],
    size: 'D205 x R165/185 x C95 cm',
    finish: 'Dầu tự nhiên (Osmo)',
    variants: [
      { code: 'C485-16', size: '1m6 x 2m', price: tr(36.5) },
      { code: 'C485-18', size: '1m8 x 2m', price: tr(40.9) },
    ],
  },
  {
    code: 'C836',
    slug: 'giuong-dau-vuong-duong-dai-c836',
    name: 'Giường đầu vuông đương đại',
    nameEn: 'Contemporary square-headboard bed',
    material: 'Gỗ căm xe',
    materialEn: 'Solid cam xe wood',
    price: tr(28.9),
    availability: 'new',
    categories: ['giuong', 'giuong-go'],
    images: ['c836b.webp', 'bed.webp', 'goi.webp'],
    short: 'Giường đầu vuông khối đơn giản, đường nét gọn – cầu nối giữa Đông Dương và đương đại.',
    desc: [
      'Đầu giường hình khối vuông vức với đường chỉ âm chạy viền, không chạm khắc. Phù hợp phòng ngủ có tranh trừu tượng hoặc tường màu trung tính.',
      'Có thể kết hợp tủ đầu giường sọc C788 cùng tông gỗ để thành một bộ hoàn chỉnh.',
    ],
    size: 'D205 x R165/185 x C105 cm',
    finish: 'PU mờ, màu nâu trầm',
    variants: [
      { code: 'C836-16', size: '1m6 x 2m', price: tr(28.9) },
      { code: 'C836-18', size: '1m8 x 2m', price: tr(31.8) },
    ],
  },
  {
    code: 'C788',
    slug: 'tu-dau-giuong-soc-c788',
    name: 'Tủ đầu giường sọc 2 hộc',
    nameEn: 'Ribbed two-drawer nightstand',
    material: 'Gỗ gõ đỏ, tay nắm đồng',
    materialEn: 'Red padauk, brass knobs',
    price: tr(5.2),
    salePrice: tr(4.6),
    availability: 'in-stock',
    categories: ['tu', 'tu-dau-giuong-tu-hoc-keo'],
    images: ['bed.webp', 'c780.webp'],
    short: 'Tủ đầu giường mặt sọc gỗ gõ đỏ, 2 hộc kéo ray giảm chấn, núm đồng nhỏ.',
    desc: [
      'Mặt hộc được soi sọc dọc – chi tiết quen thuộc của đồ gỗ Đông Dương – bắt sáng đèn ngủ rất đẹp. Hai hộc kéo dùng ray âm giảm chấn, đóng êm.',
      'Cao 55 cm, vừa với hầu hết giường và nệm hiện nay. Mua kèm giường được giảm thêm 5%.',
    ],
    size: 'D50 x R40 x C55 cm',
    finish: 'PU mờ, màu nâu trầm',
  },
  {
    code: 'C818',
    slug: 'tu-ao-4-canh-c818',
    name: 'Tủ áo 4 cánh gỗ căm xe',
    nameEn: 'Four-door cam xe wardrobe',
    material: 'Gỗ căm xe, tay nắm đồng',
    materialEn: 'Cam xe wood, brass handles',
    price: tr(48),
    availability: 'made-to-order',
    categories: ['tu'],
    images: ['tu815.webp', 'c836b.webp'],
    short: 'Tủ áo 4 cánh lớn cho phòng ngủ master, chia khoang treo, ngăn kéo và kệ giày theo yêu cầu.',
    desc: [
      'Phiên bản mở rộng của tủ C815C, cùng ngôn ngữ cánh ghép tấm và tay nắm đồng. Bên trong thiết kế theo nhu cầu: khoang treo dài, treo ngắn hai tầng, 3 ngăn kéo.',
      'Tủ được làm rời từng module để dễ vận chuyển lên căn hộ chung cư, lắp ráp hoàn thiện tại nhà.',
    ],
    size: 'D160/200 x R60 x C220 cm',
    finish: 'PU mờ, màu nâu trầm',
    variants: [
      { code: 'C818-16', size: '1m6', price: tr(48) },
      { code: 'C818-20', size: '2m', price: tr(62) },
    ],
  },

  // ---------- Phòng ăn ----------
  {
    code: 'C855',
    slug: 'ghe-an-tua-cong-c855',
    name: 'Ghế ăn tựa cong mặt mây',
    nameEn: 'Curved-back dining chair with rattan seat',
    material: 'Gỗ căm xe, mặt ngồi đan mây',
    materialEn: 'Cam xe wood, woven rattan seat',
    price: tr(3.9),
    availability: 'in-stock',
    categories: ['ghe', 'ghe-an'],
    images: ['ban851.webp', 'ban852.webp'],
    short: 'Ghế ăn tựa lưng cong ôm người, mặt ngồi đan mây tự nhiên thoáng mát.',
    desc: [
      'Tựa lưng uốn cong theo lưng người, ngồi lâu không mỏi. Mặt ngồi đan mây thủ công, thoáng hơn nệm vải trong mùa nóng.',
      'Ghế đi cùng bàn ăn C851, C852; có sẵn số lượng lớn tại showroom.',
    ],
    size: 'R46 x S52 x C80 cm (cao ngồi 45 cm)',
    finish: 'PU mờ, màu nâu trầm',
    variants: [
      { code: 'C855-CX', material: CAM_XE, price: tr(3.9) },
      { code: 'C855-GD', material: GO_DO, price: tr(4.8) },
    ],
  },
  {
    code: 'C862',
    slug: 'tu-chen-canh-kinh-c862',
    name: 'Tủ chén cánh kính tay nắm đồng',
    nameEn: 'Glass-door sideboard with brass handles',
    material: 'Gỗ gõ đỏ, kính cường lực',
    materialEn: 'Red padauk, tempered glass',
    price: tr(34),
    availability: 'made-to-order',
    categories: ['tu', 'tu-chen'],
    images: ['tu815.webp', 'ban852.webp'],
    short: 'Tủ chén 2 tầng: tầng trên cánh kính trưng bày, tầng dưới cánh gỗ và 2 hộc kéo.',
    desc: [
      'Tầng trên cánh kính có đèn LED âm để trưng bày bộ chén gốm, ly rượu. Tầng dưới cánh gỗ đặc chứa nồi niêu, khăn trải bàn.',
      'Có thể làm rời phần trên để dùng như tủ thấp (sideboard) đặt dưới tivi hoặc tranh.',
    ],
    size: 'D140 x R45 x C190 cm',
    finish: 'PU mờ, màu nâu trầm',
  },

  // ---------- Phòng khách ----------
  {
    code: 'C445',
    slug: 'bo-ban-cafe-mat-da-c445',
    name: 'Bộ 2 bàn cafe mặt đá chân gỗ',
    nameEn: 'Set of two stone-top coffee tables',
    material: 'Chân gỗ căm xe, mặt đá marble',
    materialEn: 'Cam xe legs, marble tops',
    price: tr(12.5),
    salePrice: tr(10.9),
    availability: 'new',
    featured: true,
    categories: ['ban', 'ban-tra-ban-cafe'],
    images: ['cafe727.webp', 'cafe440.webp'],
    short: 'Bộ 2 bàn cafe lồng nhau, mặt đá marble, chân gỗ căm xe – linh hoạt cho phòng khách căn hộ.',
    shortEn: 'Two nesting coffee tables with marble tops on cam xe legs – flexible for apartment living rooms.',
    desc: [
      'Bộ gồm một bàn lớn Ø80 cm và một bàn nhỏ Ø55 cm cao lệch nhau, có thể đặt so le hoặc tách ra làm bàn bên cạnh sofa.',
      'Mặt đá marble chịu nhiệt, lau chùi dễ; chân gỗ căm xe tiện tròn cho cảm giác ấm, cân bằng với chất lạnh của đá.',
    ],
    descEn: [
      'The set includes a Ø80 cm table and a Ø55 cm table at different heights – arrange them together or use the smaller one beside the sofa.',
      'The marble tops are heat-resistant and easy to clean, while the turned cam xe legs add warmth.',
    ],
    size: 'Ø80 x C42 cm + Ø55 x C48 cm',
    finish: 'Dầu tự nhiên; đá phủ chống thấm',
  },
  {
    code: 'C462',
    slug: 'ke-tivi-oc-cho-c462',
    name: 'Kệ tivi gỗ óc chó 4 hộc',
    nameEn: 'Walnut TV console with four drawers',
    material: 'Gỗ óc chó, tay nắm đồng',
    materialEn: 'Solid walnut, brass pulls',
    price: tr(21.5),
    availability: 'new',
    categories: ['tu', 'ke-tivi'],
    images: ['hero.webp', 'cafe727.webp'],
    short: 'Kệ tivi thấp gỗ óc chó, 4 hộc kéo và khoang mở giữa đặt đầu thu, loa.',
    shortEn: 'Low walnut TV console with four drawers and an open centre bay for media devices.',
    desc: [
      'Kệ thấp 45 cm giúp tầm nhìn tivi thoải mái từ sofa. Khoang giữa để mở, có lỗ đi dây phía sau, đặt vừa đầu thu, loa soundbar.',
      'Bốn hộc kéo hai bên chứa điều khiển, sách, đồ lặt vặt. Vân óc chó đậm hợp với sàn gỗ sáng hoặc gạch xi măng.',
    ],
    size: 'D180/220 x R45 x C45 cm',
    finish: 'Dầu tự nhiên (Osmo)',
    variants: [
      { code: 'C462-18', size: '1m8', price: tr(21.5) },
      { code: 'C462-22', size: '2m2', price: tr(25.8) },
    ],
  },
  {
    code: 'C478',
    slug: 'ban-console-chan-tien-c478',
    name: 'Bàn console chân tiện',
    nameEn: 'Console table with turned legs',
    material: 'Gỗ hương',
    materialEn: 'Solid rosewood',
    price: tr(13.5),
    availability: 'new',
    categories: ['ban', 'ban-console'],
    images: ['hero.webp', 'den42.webp'],
    short: 'Bàn console gỗ hương chân tiện, đặt sảnh vào nhà hoặc sau sofa, kèm 1 hộc kéo.',
    desc: [
      'Mặt bàn hẹp 35 cm, vừa sảnh căn hộ để đặt đèn gốm, bình hoa và khay chìa khóa. Chân tiện đốt trúc gợi nét đồ gỗ thời Pháp.',
      'Đặt sau lưng sofa giữa phòng, console giúp chia không gian khách – ăn tinh tế mà không cần vách.',
    ],
    size: 'D120 x R35 x C80 cm',
    finish: 'PU mờ, màu nâu trầm',
  },

  // ---------- Phòng làm việc ----------
  {
    code: 'C808',
    slug: 'ke-sach-5-tang-c808',
    name: 'Kệ sách 5 tầng gỗ sồi',
    nameEn: 'Five-tier oak bookcase',
    material: 'Gỗ sồi tự nhiên',
    materialEn: 'Solid oak',
    price: tr(15.8),
    salePrice: tr(13.9),
    availability: 'in-stock',
    categories: ['ke', 'ke-sach-tu-sach'],
    images: ['desk.webp', 'hero.webp'],
    short: 'Kệ sách mở 5 tầng gỗ sồi, tầng dưới có cánh – đặt cạnh bàn làm việc C806.',
    desc: [
      'Mỗi tầng chịu tải khoảng 30 kg, khoảng cách tầng 32 cm vừa sách khổ lớn. Tầng dưới cùng có 2 cánh để cất hồ sơ, giấy tờ.',
      'Kệ được bắt vít cố định vào tường khi lắp đặt để an toàn cho nhà có trẻ nhỏ.',
    ],
    size: 'D90 x R35 x C200 cm',
    finish: 'Dầu tự nhiên',
  },

  // ---------- Phụ kiện ----------
  {
    code: 'C042',
    slug: 'den-gom-men-xanh-c042',
    name: 'Đèn gốm men xanh lam chao trắng',
    nameEn: 'Blue-glazed ceramic lamp with white shade',
    material: 'Gốm Bát Tràng men lam, chao vải',
    materialEn: 'Bat Trang blue-glazed ceramic, fabric shade',
    price: tr(2.8),
    availability: 'in-stock',
    featured: true,
    categories: ['den-trang-tri', 'den'],
    images: ['den42.webp', 'goi.webp'],
    short: 'Đèn bàn thân gốm men xanh lam vẽ tay, chao vải trắng – ánh sáng vàng ấm cho tủ đầu giường, console.',
    shortEn: 'Hand-painted blue-glazed ceramic table lamp with a white fabric shade.',
    desc: [
      'Thân đèn là gốm Bát Tràng men lam, mỗi chiếc vẽ tay nên hoa văn không hoàn toàn giống nhau. Chao vải trắng tản sáng dịu, dùng bóng E27 ánh sáng vàng.',
      'Bản nhỏ hợp tủ đầu giường, bản lớn đặt console hoặc góc sofa.',
    ],
    descEn: [
      'The base is Bat Trang ceramic in a blue glaze, painted by hand so no two lamps are identical. The white shade gives a soft, warm light (E27 bulb).',
      'The small size suits a nightstand; the large one a console or sofa side table.',
    ],
    size: 'Nhỏ: Ø30 x C45 cm · Lớn: Ø40 x C62 cm',
    finish: 'Men lam vẽ tay',
    warranty: '6 tháng phần điện',
    variants: [
      { code: 'C042-S', size: 'Nhỏ – cao 45 cm', price: tr(2.2) },
      { code: 'C042-L', size: 'Lớn – cao 62 cm', price: tr(3.6) },
    ],
  },
  {
    code: 'C905',
    slug: 'goi-nhung-c905',
    name: 'Gối tựa nhung may theo màu',
    nameEn: 'Velvet cushion, made to colour',
    material: 'Nhung cotton, ruột gòn bi',
    materialEn: 'Cotton velvet, fibre-ball filling',
    price: k(650),
    availability: 'in-stock',
    categories: ['den-trang-tri'],
    images: ['goi.webp', 'g2.webp', 'g5.webp'],
    short: 'Gối tựa nhung cotton nhiều màu (vàng nghệ, đỏ gạch, xanh rêu, nâu đất), vỏ có khóa kéo tháo giặt.',
    shortEn: 'Cotton velvet cushions in turmeric, brick red, moss and earth tones; removable zip covers.',
    desc: [
      'Nhung cotton dày, mặt vải mịn và lên màu sâu dưới ánh đèn vàng. Vỏ gối có khóa kéo giấu, tháo ra giặt tay hoặc giặt máy chế độ nhẹ.',
      'Showroom may theo kích thước giường, sofa và phối màu cùng mền nhung. Gợi ý: một màu chủ đạo, một màu nhấn.',
    ],
    size: '45x45 · 50x70 · 60x60 cm',
    finish: 'May viền ống, khóa kéo giấu',
    warranty: 'Đổi mới nếu lỗi đường may trong 30 ngày',
    leadTime: 'Có sẵn; may theo màu 7–10 ngày',
    variants: [
      { code: 'C905-45', size: '45 x 45 cm', price: k(650) },
      { code: 'C905-5070', size: '50 x 70 cm', price: k(890) },
      { code: 'C905-60', size: '60 x 60 cm', price: tr(1.05) },
    ],
  },
];

// ---------- Bộ sưu tập ----------
export type DemoCollection = {
  slug: string;
  title: string;
  kicker: string;
  description: string[];
  cover: string;
  featured: boolean;
  products: string[];
};

// 3 bộ đầu trùng với khối "Bộ sưu tập nổi bật" trên trang chủ (giữ thứ tự).
export const DEMO_COLLECTIONS: DemoCollection[] = [
  {
    slug: 'giuong-go-dong-duong',
    title: 'Giường gỗ Đông Dương',
    kicker: 'Bộ sưu tập phòng ngủ',
    cover: 'g3.webp',
    featured: true,
    description: [
      'Giường gỗ tự nhiên phong cách Đông Dương: gỗ trầm màu, đường chạm tiết chế, phản nan thoáng khí hợp khí hậu Sài Gòn.',
      'Mỗi mẫu có hai kích thước 1m6 và 1m8, nhận đặt làm theo nệm sẵn có; mền gối nhung may đi kèm theo kích thước giường.',
    ],
    products: ['C780', 'C780B', 'C812', 'C816', 'C485', 'C836', 'C788'],
  },
  {
    slug: 'tu-son-mau',
    title: 'Tủ sơn màu',
    kicker: 'Điểm nhấn màu sắc',
    cover: 'tu819.webp',
    featured: true,
    description: [
      'Tủ gỗ sơn màu làm điểm nhấn cho phòng khách, phòng ngủ – sơn nhiều lớp, chà tay, nhận sơn theo mẫu màu yêu cầu.',
      'Đi cùng là những món nhỏ giúp góc tủ hoàn chỉnh: đèn gốm men lam, bàn console gỗ hương.',
    ],
    products: ['C819', 'C042', 'C478'],
  },
  {
    slug: 'men-goi-nhung',
    title: 'Mền gối nhung',
    kicker: 'May theo kích thước',
    cover: 'g2.webp',
    featured: true,
    description: [
      'Mền gối nhung cotton may theo kích thước giường, phối màu ấm cùng nội thất gỗ.',
      'Bảng màu gồm vàng nghệ, đỏ gạch, xanh rêu, nâu đất – mang mẫu vải về nhà thử trước khi đặt may.',
    ],
    products: ['C905', 'C780B', 'C816', 'C812'],
  },
  {
    slug: 'phong-an-go-cam-xe',
    title: 'Phòng ăn gỗ căm xe',
    kicker: 'Bữa cơm nhà',
    cover: 'ban851.webp',
    featured: false,
    description: [
      'Bàn ăn chân xéo, ghế tựa cong mặt mây và tủ chén cánh kính – một bộ phòng ăn cùng tông gỗ căm xe trầm ấm.',
      'Bàn có dáng chữ nhật và tròn, nhiều kích thước cho căn hộ từ 2 đến 4 phòng ngủ.',
    ],
    products: ['C852', 'C851', 'C855', 'C862'],
  },
  {
    slug: 'phong-khach-dong-duong',
    title: 'Phòng khách Đông Dương',
    kicker: 'Góc tiếp khách',
    cover: 'cafe727.webp',
    featured: false,
    description: [
      'Bàn cafe gỗ và đá, kệ tivi óc chó, console chân tiện cùng đèn gốm – những món làm nên một phòng khách ấm cúng, ít mà đủ.',
    ],
    products: ['C440', 'C445', 'C462', 'C478', 'C042', 'C905'],
  },
  // Dòng thiết kế (menu Bộ sưu tập → Dòng thiết kế, xem src/data/catalog.ts). "Tủ sơn màu" ở phía trên.
  {
    slug: 'phan-nan',
    title: 'Phản Nan',
    kicker: 'Dòng thiết kế',
    cover: 'c780.webp',
    featured: false,
    description: ['Đầu giường, mặt tủ ghép từ những thanh nan gỗ thẳng – thoáng, nhẹ mắt và hợp khí hậu Sài Gòn.'],
    products: ['C780', 'C780B'],
  },
  {
    slug: 'chan-xeo',
    title: 'Chân Xéo',
    kicker: 'Dòng thiết kế',
    cover: 'ban852.webp',
    featured: false,
    description: ['Chân bàn vát xéo ra ngoài, giằng chữ thập bên dưới – dáng thanh mà đứng rất chắc.'],
    products: ['C852', 'C851'],
  },
  {
    slug: 'tay-nam-dong',
    title: 'Tay Nắm Đồng',
    kicker: 'Dòng thiết kế',
    cover: 'tu815.webp',
    featured: false,
    description: ['Tay nắm đồng thau tròn – điểm nhấn kim loại duy nhất, lên màu đẹp hơn theo năm tháng.'],
    products: ['C815C', 'C819'],
  },
];

// ---------- Bài viết ----------
export type DemoPost = {
  slug: string;
  title: string;
  category: string;
  excerpt: string;
  cover: string;
  cutout?: boolean;
  publishedAt: string;
  content: string[];
  related: string[];
};

// 3 bài đầu trùng với khối "Không gian sống" trên trang chủ (giữ thứ tự).
export const DEMO_POSTS: DemoPost[] = [
  {
    slug: 'phong-ngu-dong-duong',
    title: 'Phòng ngủ Đông Dương trong căn hộ hai phòng ngủ',
    category: 'Bố trí căn hộ',
    excerpt: 'Chọn giường, tủ đầu giường và ánh sáng sao cho ấm mà không nặng nề.',
    cover: 'c780.webp',
    publishedAt: '2026-11-20T02:00:00.000Z',
    content: [
      'Phòng ngủ master trong căn hộ hai phòng ngủ ở Thảo Điền, An Phú thường chỉ khoảng 12–15 m². Phong cách Đông Dương vẫn làm được trong diện tích đó, miễn là biết tiết chế: một chiếc giường gỗ trầm màu làm trung tâm, ít món đi kèm và ánh sáng vàng ấm.',
      '## Chọn giường trước tiên',
      'Với phòng dưới 15 m², nên chọn giường thấp kiểu phản như C780 hoặc giường chân cao gầm thoáng. Tránh giường 4 cột nếu trần dưới 2m7 vì sẽ làm phòng bị bí. Kích thước 1m6 là vừa nhất; chỉ chọn 1m8 khi hai bên giường còn ít nhất 60 cm lối đi.',
      '## Tủ đầu giường và tủ áo',
      'Tủ đầu giường cao ngang mặt nệm (khoảng 50–55 cm) là dễ dùng nhất. Mặt sọc hoặc tay nắm đồng nhỏ giúp tổng thể ấm mà không nặng nề. Tủ áo nên chọn cùng tông gỗ với giường, cánh ghép tấm đơn giản.',
      '## Ánh sáng và vải',
      'Một đèn gốm chao vải trên tủ đầu giường, màn voan mỏng ở cửa sổ và vài chiếc gối nhung là đủ để căn phòng có hồn. Hạn chế đèn trần ánh sáng trắng.',
      'Ghé showroom 67 Xuân Thủy, Thảo Điền để nằm thử giường, xem trực tiếp màu gỗ và đặt làm theo kích thước căn hộ của bạn.',
    ],
    related: ['C780', 'C788', 'C815C', 'C042'],
  },
  {
    slug: 'goi-nhung-giuong-go',
    title: 'Gối nhung và giường gỗ: phối màu sao cho ấm',
    category: 'Phối đồ',
    excerpt: 'Ba nguyên tắc phối màu mền gối nhung với giường gỗ trầm để phòng ngủ ấm mà không rối.',
    cover: 'g5.webp',
    publishedAt: '2026-11-06T02:00:00.000Z',
    content: [
      'Gối nhung là cách nhanh và rẻ nhất để làm ấm một chiếc giường gỗ. Chất nhung bắt sáng, lên màu sâu dưới đèn vàng – rất hợp với tông gỗ trầm của nội thất Đông Dương.',
      '## Một màu chủ đạo, một màu nhấn',
      'Chọn một màu chủ đạo cho mền và 2 gối lớn (thường là kem, nâu đất hoặc xanh rêu), rồi thêm 1–2 gối nhỏ màu nhấn như vàng nghệ hay đỏ gạch. Không nên dùng quá ba màu trên một chiếc giường.',
      '## Giữ chất liệu đồng nhất',
      'Khi đã dùng nhung, hạn chế trộn thêm vải bóng hay vải in họa tiết lớn. Nếu muốn có họa tiết, chọn một gối thổ cẩm nhỏ làm điểm nhấn.',
      '## Kích thước gối',
      'Giường 1m6 hợp 2 gối 50x70 cm và 1–2 gối vuông 45 cm; giường 1m8 có thể dùng 60x60 cm. Showroom nhận may mền gối theo đúng kích thước nệm của bạn.',
    ],
    related: ['C905', 'C780B', 'C816'],
  },
  {
    slug: 'chon-mau-tu-son',
    title: 'Tủ sơn màu: chọn màu nào cho phòng khách?',
    category: 'Màu sắc',
    excerpt: 'Cam đỏ, xanh rêu hay xanh cổ vịt – gợi ý chọn màu tủ sơn theo tường, sàn và ánh sáng.',
    cover: 'tu819.webp',
    cutout: true,
    publishedAt: '2026-10-23T02:00:00.000Z',
    content: [
      'Tủ sơn màu là điểm nhấn mạnh nhất trong một phòng khách gỗ trầm. Chọn đúng màu, chiếc tủ sẽ làm cả căn phòng sáng lên; chọn sai, nó trở thành món đồ lạc lõng.',
      '## Cam đỏ',
      'Cam đỏ hợp với tường trắng, sàn gỗ hoặc gạch bông. Màu này ấm và vui, đặc biệt đẹp khi có nắng chiều chiếu vào.',
      '## Xanh rêu và xanh cổ vịt',
      'Xanh rêu hợp không gian nhiều cây xanh, tường vàng kem. Xanh cổ vịt sang hơn, phối đẹp với đồ đồng và tranh sơn mài.',
      'Linh’s Furniture nhận sơn tủ theo màu yêu cầu. Bạn có thể mang mẫu màu, gạch hoặc vải rèm tới showroom để được tư vấn và xem bảng màu sơn thử trên gỗ thật.',
    ],
    related: ['C819', 'C042', 'C478'],
  },
  {
    slug: 'bao-quan-do-go-mua-mua',
    title: 'Bảo quản đồ gỗ tự nhiên trong mùa mưa Sài Gòn',
    category: 'Chăm sóc đồ gỗ',
    excerpt: 'Độ ẩm cao là kẻ thù của đồ gỗ. Năm việc đơn giản để giường, tủ, bàn ăn luôn bền đẹp.',
    cover: 'tu815.webp',
    publishedAt: '2026-10-09T02:00:00.000Z',
    content: [
      'Từ tháng 5 đến tháng 11, độ ẩm ở TP.HCM thường trên 80%. Gỗ tự nhiên “thở” theo độ ẩm, nên nếu không chăm sóc đúng cách có thể bị nở cánh tủ, kẹt hộc kéo hoặc mốc mặt sau.',
      '## Năm việc nên làm',
      '- Kê tủ cách tường ít nhất 3–5 cm để không khí lưu thông.',
      '- Bật máy lạnh hoặc máy hút ẩm vài giờ mỗi ngày trong những tuần mưa nhiều.',
      '- Lau bụi bằng khăn khô hoặc hơi ẩm, không dùng nước lau sàn có chất tẩy.',
      '- Đặt gói hút ẩm trong tủ áo, tủ chén; thay mỗi 2–3 tháng.',
      '- Với đồ hoàn thiện dầu tự nhiên, lau lại một lớp dầu mỏng mỗi 6–12 tháng.',
      'Nếu hộc kéo bị kẹt vào mùa mưa, đừng cố bào gỗ – đó là hiện tượng tạm thời. Hãy gọi showroom, kỹ thuật viên sẽ đến kiểm tra miễn phí trong thời gian bảo hành.',
    ],
    related: ['C815C', 'C818', 'C862'],
  },
  {
    slug: 'chon-ban-an-cho-can-ho',
    title: 'Bàn ăn tròn hay chữ nhật cho căn hộ?',
    category: 'Bố trí căn hộ',
    excerpt: 'Cách chọn hình dáng và kích thước bàn ăn gỗ theo diện tích và số người trong nhà.',
    cover: 'ban852.webp',
    publishedAt: '2026-09-25T02:00:00.000Z',
    content: [
      'Bàn ăn là món đồ được dùng nhiều nhất trong nhà, nhưng cũng hay bị chọn sai kích thước nhất. Quy tắc đơn giản: mỗi người cần khoảng 60 cm chiều ngang mặt bàn, và quanh bàn cần 80–90 cm để kéo ghế.',
      '## Bàn tròn: gần gũi, tiết kiệm góc',
      'Bàn tròn Ø1m2 phục vụ tốt 4 người, Ø1m4 cho 6 người. Bàn tròn hợp góc bếp vuông, phòng ăn liền phòng khách và gia đình thích ngồi quây quần.',
      '## Bàn chữ nhật: linh hoạt khi có khách',
      'Bàn 1m6 cho 6 người, 1m8 cho 6–8 người. Dáng chữ nhật dễ kê sát tường hoặc cửa sổ, phù hợp phòng ăn dài và hẹp.',
      'Cả hai mẫu C851 và C852 đang trưng bày tại showroom, bạn có thể ngồi thử cùng ghế C855 để cảm nhận chiều cao và khoảng cách thực tế.',
    ],
    related: ['C851', 'C852', 'C855', 'C862'],
  },
  {
    slug: 'ban-tho-dung-trong-can-ho',
    title: 'Đặt bàn thờ đứng trong căn hộ chung cư',
    category: 'Không gian thờ',
    excerpt: 'Vị trí, kích thước theo thước Lỗ Ban và chất liệu gỗ phù hợp cho bàn thờ đứng.',
    cover: 'tho753f.webp',
    publishedAt: '2026-09-11T02:00:00.000Z',
    content: [
      'Căn hộ chung cư thường không có phòng thờ riêng, vì vậy bàn thờ đứng là lựa chọn phổ biến: gọn, trang nghiêm và có thể đặt ở phòng khách hoặc một góc yên tĩnh.',
      '## Vị trí',
      'Nên đặt bàn thờ tựa vào tường chắc, tránh đối diện cửa nhà vệ sinh, cửa chính hoặc dưới dầm ngang. Phía trên không nên là phòng vệ sinh của tầng trên.',
      '## Kích thước theo thước Lỗ Ban',
      'Các kích thước được ưa chuộng là ngang 127 cm, 153 cm hoặc 175 cm, sâu 61 hoặc 67 cm, cao 127 cm. Linh’s làm theo cung tốt của thước Lỗ Ban và có thể điều chỉnh theo vị trí thực tế.',
      '## Chất liệu',
      'Gỗ hương và gỗ gõ đỏ là hai loại được chọn nhiều cho bàn thờ vì bền, vân đẹp và màu trầm. Nhân viên showroom có thể đến tận nhà đo đạc và tư vấn miễn phí trong nội thành TP.HCM.',
    ],
    related: ['C753F', 'C753H', 'C042'],
  },
];

// ---------- Trang chính sách ----------
export type DemoPage = {
  slug: string;
  title: string;
  policyType: 'returns' | 'warranty' | 'shipping' | 'payment';
  seoDescription: string;
  content: string[];
};

export const DEMO_PAGES: DemoPage[] = [
  {
    slug: 'chinh-sach-doi-tra',
    title: 'Chính sách đổi trả',
    policyType: 'returns',
    seoDescription: "Điều kiện và quy trình đổi trả sản phẩm nội thất gỗ tại Linh's Furniture.",
    content: [
      "Linh's Furniture mong mỗi món đồ đều vừa vặn với ngôi nhà của bạn. Nếu sản phẩm chưa như mong đợi, chúng tôi hỗ trợ đổi trả theo các điều kiện dưới đây.",
      '## Sản phẩm có sẵn tại showroom',
      '- Đổi sang sản phẩm khác trong vòng 7 ngày kể từ ngày nhận hàng, sản phẩm còn nguyên trạng, chưa qua sử dụng.',
      '- Trả hàng hoàn tiền trong 3 ngày nếu sản phẩm lỗi kỹ thuật hoặc giao sai mẫu, sai kích thước so với đơn hàng.',
      '- Phí vận chuyển đổi trả do showroom chịu nếu lỗi từ phía chúng tôi; trường hợp đổi theo nhu cầu, khách hàng chịu phí vận chuyển hai chiều.',
      '## Sản phẩm đặt làm theo yêu cầu',
      'Sản phẩm đặt làm theo kích thước, màu sơn hoặc chất liệu riêng không áp dụng đổi trả, trừ trường hợp sai khác so với bản vẽ đã ký xác nhận. Khi đó chúng tôi sẽ sửa hoặc làm lại miễn phí.',
      '## Quy trình',
      'Liên hệ hotline hoặc Zalo của showroom, gửi ảnh sản phẩm và mã đơn hàng. Nhân viên sẽ phản hồi trong vòng 24 giờ làm việc và hẹn lịch kiểm tra tại nhà.',
    ],
  },
  {
    slug: 'chinh-sach-bao-hanh',
    title: 'Chính sách bảo hành',
    policyType: 'warranty',
    seoDescription: "Bảo hành 12 tháng cho sản phẩm đồ gỗ Linh's Furniture: thời gian, điều kiện, các trường hợp không thuộc phạm vi và quy trình bảo hành.",
    content: [
      '## 1. Thời gian bảo hành',
      '- Sản phẩm đồ gỗ được bảo hành 12 tháng kể từ ngày giao hàng.',
      '- Chính sách bảo hành chỉ áp dụng đối với các lỗi kỹ thuật từ nhà sản xuất như kết cấu, liên kết hoặc các lỗi phát sinh từ quá trình sản xuất.',
      '## 2. Điều kiện bảo hành',
      '- Khách hàng cần cung cấp hóa đơn mua hàng hoặc chứng từ mua hàng hợp lệ để được áp dụng bảo hành.',
      '- Chính sách bảo hành chỉ áp dụng cho khách hàng mua trực tiếp tại cửa hàng hoặc qua các kênh bán hàng chính thức của công ty.',
      '- Sản phẩm được chuyển nhượng, mua lại, tặng cho hoặc giao dịch qua bên thứ ba sẽ không thuộc phạm vi bảo hành.',
      '## 3. Các trường hợp không thuộc phạm vi bảo hành',
      '- Hư hỏng do sử dụng, bảo quản hoặc vệ sinh không đúng cách.',
      '- Trầy xước, va đập, rơi vỡ hoặc hư hỏng do tác động bên ngoài.',
      '- Hao mòn tự nhiên trong quá trình sử dụng.',
      '- Sản phẩm bị tự ý sửa chữa, thay đổi kết cấu hoặc sử dụng sai công năng.',
      '- Các sản phẩm trang trí dễ vỡ hoặc hư hỏng do tác động cơ học.',
      '## 4. Đặc tính tự nhiên của sản phẩm gỗ',
      '- Sản phẩm được chế tác thủ công từ gỗ tự nhiên, vì vậy màu sắc, vân gỗ, mắt gỗ và sắc độ hoàn thiện có thể có sự khác biệt giữa các sản phẩm.',
      '- Những khác biệt này là đặc tính tự nhiên của vật liệu và quy trình thủ công, không ảnh hưởng đến chất lượng sản phẩm và không được xem là lỗi hoặc khuyết điểm để bảo hành, đổi trả.',
      '## 5. Giới hạn áp dụng bảo hành',
      '- Bảo hành chỉ áp dụng đối với sản phẩm được sử dụng trong điều kiện dân dụng thông thường.',
      '- Chính sách bảo hành không áp dụng cho sản phẩm được sử dụng trong môi trường thương mại, dịch vụ, trưng bày công cộng hoặc các khu vực có tần suất sử dụng cao vượt quá mục đích dân dụng thông thường.',
      '## 6. Quy trình bảo hành',
      '- Đối với các địa điểm trong nội thành TP. Hồ Chí Minh, Công ty Linh sẽ cử nhân viên đến kiểm tra tình trạng sản phẩm.',
      '- Tùy theo mức độ và tình trạng thực tế của sản phẩm, việc bảo hành sẽ được thực hiện tại chỗ hoặc sản phẩm sẽ được đưa về nhà máy để sửa chữa, xử lý.',
      '- Thời gian xử lý bảo hành sẽ được thông báo cụ thể sau khi hoàn tất kiểm tra.',
      'Trân trọng cám ơn.',
    ],
  },
  {
    slug: 'chinh-sach-giao-hang-lap-dat',
    title: 'Chính sách giao nhận và vận chuyển',
    policyType: 'shipping',
    seoDescription: "Chính sách giao nhận và vận chuyển của Linh's Furniture: phương thức, phí và thời gian giao hàng trong và ngoài TP.HCM.",
    content: [
      '## a. Phương thức giao hàng',
      '- Giao nhận trong nội bộ TP. Hồ Chí Minh.',
      '- Khách hàng chịu phí vận chuyển khi giao nhận ngoài địa phận TP.HCM.',
      '## b. Thời gian giao hàng',
      'Phụ thuộc vào vị trí nhận hàng và vị trí kho lưu trữ hàng hóa của công ty.',
      '## c. Trường hợp phát sinh chậm trễ',
      'Trường hợp phát sinh chậm trễ trong việc giao hàng, công ty sẽ liên hệ kịp thời cho khách hàng và đưa ra phương thức giải quyết hài lòng nhất cho khách hàng.',
    ],
  },
  {
    slug: 'chinh-sach-thanh-toan',
    title: 'Chính sách và hình thức thanh toán',
    policyType: 'payment',
    seoDescription: "Chính sách thanh toán tại Linh's Furniture: báo giá hiệu lực 07 ngày, đặt cọc 50%, giữ hàng 30 ngày; tiền mặt, thẻ Visa/Mastercard, chuyển khoản.",
    content: [
      '## Báo giá',
      "Linh's Furniture sẽ báo giá theo yêu cầu của khách hàng. Báo giá có hiệu lực trong vòng 07 ngày hoặc khi sản phẩm hết hàng.",
      '## Điều khoản về đơn đặt hàng',
      'Khi quý khách xác nhận mua hàng sau khi báo giá bằng tin nhắn, email chúng tôi sẽ làm đơn đặt hàng và quý khách sẽ tiến hành đặt cọc 50% giá trị đơn hàng.',
      "Linh's Furniture sẽ giữ hàng trong vòng 30 ngày tính từ thời điểm quý khách đặt cọc. Nếu sau 30 ngày quý khách không liên lạc để thanh toán đủ số tiền còn lại của đơn hàng, chúng tôi có quyền bán sản phẩm này mà không cần thông báo và không hoàn tiền lại. Chúng tôi sẽ chủ động liên hệ và nhắc nhở quý khách trước khi đến hạn.",
      '## Hình thức thanh toán',
      '- Tiền mặt',
      '- Thẻ Visa/ Mastercard/ Chuyển khoản',
    ],
  },
];

export const BANK_TRANSFER = {
  bankName: 'Vietcombank',
  accountName: 'CONG TY TNHH MTV DO GO LINH',
  accountNumber: '0000 0000 0000 (demo)',
  transferNote: 'Nội dung chuyển khoản: {orderNumber} – Họ tên – Số điện thoại. (Thông tin tài khoản demo, không chuyển tiền.)',
};

// ---------- CRM demo (đánh dấu bằng email @demo.local) ----------
export const DEMO_EMAIL_DOMAIN = '@demo.local';

type LeadStatus = 'new' | 'contacted' | 'booked' | 'visited' | 'converted' | 'dropped';

export type DemoLead = {
  key: string;
  type: 'consult' | 'quote' | 'custom-order' | 'showroom-booking';
  name: string;
  phone: string;
  email: string;
  message: string;
  product?: string;
  productText?: string;
  source: 'website' | 'zalo' | 'facebook' | 'phone' | 'walk-in' | 'other';
  /** trạng thái lần lượt, kèm ghi chú ở từng bước (bước đầu là lúc tạo) */
  steps: Array<{ status: LeadStatus; note?: string }>;
  assigned: boolean;
  preferredInDays?: number;
  preferredTime?: string;
};

export const DEMO_LEADS: DemoLead[] = [
  {
    key: 'minhanh',
    type: 'showroom-booking',
    name: 'Trần Minh Anh',
    phone: '0900 000 101',
    email: 'minhanh.tran@demo.local',
    message: 'Mình muốn xem giường phản nan C780 bản 1m8, đi cùng chồng chiều nay.',
    product: 'C780',
    source: 'website',
    assigned: true,
    preferredInDays: 0,
    preferredTime: '15:00',
    steps: [
      { status: 'new' },
      { status: 'contacted', note: 'Đã gọi, khách ở Vinhomes Central Park, phòng ngủ 14 m².' },
      { status: 'booked', note: 'Hẹn 15:00 hôm nay, chuẩn bị mẫu vải đầu giường màu kem.' },
    ],
  },
  {
    key: 'thuha',
    type: 'quote',
    name: 'Lê Thu Hà',
    phone: '0900 000 102',
    email: 'thuha.le@demo.local',
    message: 'Báo giá bàn ăn chân xéo 1m8 kèm 6 ghế, giao Quận 7.',
    product: 'C852',
    source: 'zalo',
    assigned: true,
    preferredInDays: 2,
    preferredTime: '11:00',
    steps: [
      { status: 'new' },
      { status: 'contacted', note: 'Đã gửi báo giá qua Zalo: C852-18 + 6 ghế C855-CX. Khách hẹn ghé xem cuối tuần.' },
    ],
  },
  {
    key: 'quocbao',
    type: 'custom-order',
    name: 'Phạm Quốc Bảo',
    phone: '0900 000 103',
    email: 'quocbao.pham@demo.local',
    message: 'Cần tủ áo 4 cánh 1m6 cho phòng master, bên trong chia thêm ngăn kéo.',
    product: 'C818',
    source: 'phone',
    assigned: true,
    steps: [
      { status: 'new' },
      { status: 'contacted', note: 'Đã gọi tư vấn, gửi bản vẽ sơ bộ.' },
      { status: 'booked', note: 'Hẹn khách xem mẫu cánh tủ C815C tại showroom.' },
      { status: 'visited', note: 'Khách đã xem, chốt gỗ căm xe, thêm 3 ngăn kéo.' },
      { status: 'converted', note: 'Đã ký bản vẽ và chuyển cọc 50%.' },
    ],
  },
  {
    key: 'ngocdiep',
    type: 'consult',
    name: 'Võ Ngọc Diệp',
    phone: '0900 000 104',
    email: 'ngocdiep.vo@demo.local',
    message: 'Tủ sơn màu có sơn được màu xanh cổ vịt không? Nhà mình tường màu kem.',
    product: 'C819',
    source: 'facebook',
    assigned: false,
    steps: [{ status: 'new' }],
  },
  {
    key: 'hoanglong',
    type: 'showroom-booking',
    name: 'Đặng Hoàng Long',
    phone: '0900 000 105',
    email: 'hoanglong.dang@demo.local',
    message: 'Muốn xem bàn thờ đứng 1m53 cho căn hộ mới nhận nhà.',
    product: 'C753F',
    source: 'phone',
    assigned: true,
    preferredInDays: -3,
    preferredTime: '14:00',
    steps: [
      { status: 'new' },
      { status: 'booked', note: 'Hẹn xem showroom 14:00.' },
      { status: 'visited', note: 'Khách đã đến, thích mẫu C753F gỗ hương. Hẹn đo vị trí tại nhà tuần sau.' },
    ],
  },
  {
    key: 'khanhlinh',
    type: 'quote',
    name: 'Bùi Khánh Linh',
    phone: '0900 000 106',
    email: 'khanhlinh.bui@demo.local',
    message: 'Cho mình xin giá bộ 2 bàn cafe mặt đá, có màu đá xanh không?',
    product: 'C445',
    source: 'website',
    assigned: false,
    steps: [{ status: 'new' }],
  },
  {
    key: 'giahuy',
    type: 'custom-order',
    name: 'Huỳnh Gia Huy',
    phone: '0900 000 107',
    email: 'giahuy.huynh@demo.local',
    message: 'Đặt bàn thờ mặt cong theo thước Lỗ Ban, ngang khoảng 1m75.',
    product: 'C753H',
    source: 'zalo',
    assigned: true,
    preferredInDays: 4,
    preferredTime: '09:30',
    steps: [
      { status: 'new' },
      { status: 'contacted', note: 'Đã tư vấn kích thước 175 x 67 x 127 cm, khách cần xem màu gỗ hương thực tế.' },
      { status: 'booked', note: 'Hẹn khách sáng thứ 5 tại showroom.' },
    ],
  },
  {
    key: 'thanhtam',
    type: 'consult',
    name: 'Ngô Thanh Tâm',
    phone: '0900 000 108',
    email: 'thanhtam.ngo@demo.local',
    message: 'Tư vấn sofa gỗ daybed cho phòng khách 20 m².',
    productText: 'Sofa gỗ daybed',
    source: 'facebook',
    assigned: false,
    steps: [
      { status: 'new' },
      { status: 'contacted', note: 'Đã nhắn Zalo gửi mẫu, khách chưa phản hồi.' },
      { status: 'dropped', note: 'Khách báo đã mua chỗ khác.' },
    ],
  },
  {
    key: 'maiphuong',
    type: 'showroom-booking',
    name: 'Đỗ Mai Phương',
    phone: '0900 000 109',
    email: 'maiphuong.do@demo.local',
    message: 'Muốn xem kệ tivi óc chó và bàn console cho nhà phố Quận 2.',
    product: 'C462',
    source: 'website',
    assigned: false,
    preferredInDays: 1,
    preferredTime: '10:00',
    steps: [{ status: 'new' }, { status: 'booked', note: 'Khách tự đặt lịch trên web, chờ phân công nhân viên.' }],
  },
  {
    key: 'tuankiet',
    type: 'quote',
    name: 'Lý Tuấn Kiệt',
    phone: '0900 000 110',
    email: 'tuankiet.ly@demo.local',
    message: 'Báo giá bàn cafe vuông C440 và 2 gối nhung.',
    product: 'C440',
    source: 'zalo',
    assigned: true,
    steps: [
      { status: 'new' },
      { status: 'contacted', note: 'Đã gửi giá khuyến mãi tháng này.' },
      { status: 'converted', note: 'Khách thanh toán tiền mặt khi nhận hàng.' },
    ],
  },
  {
    key: 'baongoc',
    type: 'consult',
    name: 'Phan Bảo Ngọc',
    phone: '0900 000 111',
    email: 'baongoc.phan@demo.local',
    message: 'Ghé showroom xem mền gối nhung, cần may theo giường 1m8.',
    product: 'C905',
    source: 'walk-in',
    assigned: true,
    steps: [
      { status: 'new' },
      { status: 'visited', note: 'Khách chọn màu vàng nghệ + xanh rêu, đã tạo đơn chờ chuyển khoản.' },
    ],
  },
  {
    key: 'ducthinh',
    type: 'custom-order',
    name: 'Trương Đức Thịnh',
    phone: '0900 000 112',
    email: 'ducthinh.truong@demo.local',
    message: 'Làm tủ chén cánh kính dài 1m8, có đèn LED, gỗ gõ đỏ.',
    product: 'C862',
    productText: 'Tủ chén C862 dài 1m8',
    source: 'website',
    assigned: false,
    steps: [{ status: 'new' }],
  },
];

export type DemoAppointment = {
  lead?: string;
  customerName: string;
  phone: string;
  /** ngày so với hôm nay (giờ Việt Nam) */
  inDays: number;
  /** giờ Việt Nam, "HH:mm" */
  time: string;
  product?: string;
  status: 'scheduled' | 'confirmed' | 'visited' | 'no-show' | 'cancelled';
  assigned: boolean;
  note: string;
};

export const DEMO_APPOINTMENTS: DemoAppointment[] = [
  { lead: 'minhanh', customerName: 'Trần Minh Anh', phone: '0900 000 101', inDays: 0, time: '15:00', product: 'C780', status: 'confirmed', assigned: true, note: 'Xem giường C780 bản 1m8, mang mẫu vải đầu giường.' },
  { lead: 'maiphuong', customerName: 'Đỗ Mai Phương', phone: '0900 000 109', inDays: 1, time: '10:00', product: 'C462', status: 'scheduled', assigned: false, note: 'Khách đặt qua web – chưa gọi xác nhận.' },
  { lead: 'thuha', customerName: 'Lê Thu Hà', phone: '0900 000 102', inDays: 2, time: '11:00', product: 'C852', status: 'scheduled', assigned: true, note: 'Ngồi thử bàn C852 cùng ghế C855.' },
  { lead: 'giahuy', customerName: 'Huỳnh Gia Huy', phone: '0900 000 107', inDays: 4, time: '09:30', product: 'C753H', status: 'confirmed', assigned: true, note: 'Xem màu gỗ hương, chốt kích thước bàn thờ 1m75.' },
  { lead: 'hoanglong', customerName: 'Đặng Hoàng Long', phone: '0900 000 105', inDays: -3, time: '14:00', product: 'C753F', status: 'visited', assigned: true, note: 'Đã đến xem, hẹn đo nhà.' },
  { customerName: 'Nguyễn Thị Hồng', phone: '0900 000 113', inDays: -1, time: '16:30', product: 'C815C', status: 'no-show', assigned: true, note: 'Khách gọi hẹn xem tủ áo, không đến – gọi lại sau.' },
];

export type DemoOrder = {
  lead?: string;
  customer: { name: string; phone: string; email: string; address: string };
  items: Array<{ product: string; variantCode?: string; quantity: number }>;
  shippingFee?: number;
  discount?: number;
  paymentMethod: 'bank-transfer' | 'cash' | 'cod';
  transferReference?: string;
  paymentStatus: 'pending' | 'confirmed';
  status: 'new' | 'processing' | 'delivering' | 'completed' | 'cancelled';
  assigned: boolean;
  notes: string;
};

export const DEMO_ORDERS: DemoOrder[] = [
  {
    lead: 'quocbao',
    customer: { name: 'Phạm Quốc Bảo', phone: '0900 000 103', email: 'quocbao.pham@demo.local', address: 'Căn hộ demo, Đường số 1, P. An Phú, TP. Thủ Đức, TP.HCM' },
    items: [
      { product: 'C818', variantCode: 'C818-16', quantity: 1 },
      { product: 'C788', quantity: 2 },
    ],
    paymentMethod: 'bank-transfer',
    transferReference: 'COC 50 PHAM QUOC BAO 0900000103',
    paymentStatus: 'confirmed',
    status: 'processing',
    assigned: true,
    notes: 'Đã nhận cọc 50%. Tủ áo đặt làm 40 ngày, tủ đầu giường giao cùng đợt.',
  },
  {
    lead: 'tuankiet',
    customer: { name: 'Lý Tuấn Kiệt', phone: '0900 000 110', email: 'tuankiet.ly@demo.local', address: 'Nhà demo, Đường số 2, P. Thảo Điền, TP. Thủ Đức, TP.HCM' },
    items: [
      { product: 'C440', quantity: 1 },
      { product: 'C905', variantCode: 'C905-45', quantity: 2 },
    ],
    paymentMethod: 'cash',
    paymentStatus: 'confirmed',
    status: 'completed',
    assigned: true,
    notes: 'Đã giao và thu tiền mặt.',
  },
  {
    lead: 'baongoc',
    customer: { name: 'Phan Bảo Ngọc', phone: '0900 000 111', email: 'baongoc.phan@demo.local', address: 'Căn hộ demo, Đường số 3, P. Bình Trưng, TP. Thủ Đức, TP.HCM' },
    items: [
      { product: 'C905', variantCode: 'C905-5070', quantity: 2 },
      { product: 'C905', variantCode: 'C905-45', quantity: 2 },
    ],
    paymentMethod: 'bank-transfer',
    paymentStatus: 'pending',
    status: 'new',
    assigned: true,
    notes: 'May màu vàng nghệ (2) + xanh rêu (2). Chờ khách chuyển khoản.',
  },
  {
    customer: { name: 'Trịnh Hải Yến', phone: '0900 000 114', email: 'haiyen.trinh@demo.local', address: 'Nhà demo, Đường số 4, TP. Thủ Dầu Một, Bình Dương' },
    items: [
      { product: 'C852', variantCode: 'C852-18', quantity: 1 },
      { product: 'C855', variantCode: 'C855-CX', quantity: 6 },
    ],
    shippingFee: 500_000,
    paymentMethod: 'bank-transfer',
    paymentStatus: 'pending',
    status: 'new',
    assigned: false,
    notes: 'Đơn đặt trên web, giao Bình Dương – chờ phân công.',
  },
  {
    customer: { name: 'Mai Xuân Đạt', phone: '0900 000 115', email: 'xuandat.mai@demo.local', address: 'Căn hộ demo, Đường số 5, Quận 7, TP.HCM' },
    items: [
      { product: 'C780', variantCode: 'C780-18', quantity: 1 },
      { product: 'C788', quantity: 2 },
      { product: 'C042', variantCode: 'C042-S', quantity: 2 },
    ],
    discount: 1_000_000,
    paymentMethod: 'bank-transfer',
    transferReference: 'MAI XUAN DAT 0900000115',
    paymentStatus: 'confirmed',
    status: 'delivering',
    assigned: false,
    notes: 'Giảm 1 triệu khi mua trọn bộ phòng ngủ. Giao chiều thứ 7.',
  },
];
