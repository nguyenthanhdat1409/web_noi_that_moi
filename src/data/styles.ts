// Nội dung chi tiết từng phong cách (/phong-cach, /phong-cach/[slug]).
// Phong cách do admin chọn, sản phẩm cũ dùng danh sách mã đã duyệt.
// Tên, mô tả ngắn và ảnh đại diện vẫn lấy từ khối "Phong cách" của trang chủ (CMS), dữ liệu dưới đây bổ sung phần còn lại.
import type { CatalogCard } from '@/lib/catalog/card';

export type Swatch = { name: string; hex: string };
export type StyleImage = { src: string; alt: string; pos?: string };
export type StyleDetail = {
  slug: string;
  name: string;
  /** Câu mở đầu dạng tiêu đề, dùng *...* cho chữ nghiêng. */
  headline: string;
  intro: string;
  /** Đoạn mô tả dài cho trang chi tiết. */
  story: string[];
  traits: { title: string; text: string }[];
  palette: Swatch[];
  materials: string[];
  /** Gợi ý phối trong căn hộ. */
  tips: string[];
  gallery: StyleImage[];
  /** Mã sản phẩm tiêu biểu (ưu tiên theo thứ tự). */
  codes: string[];
  /** object-position ảnh hero trên điện thoại (dải ngang) để giữ món đồ trong khung; mặc định "center 70%". */
  heroPos?: string;
};

export const STYLE_DETAILS: StyleDetail[] = [
  {
    slug: 'dong-duong',
    name: 'Đông Dương',
    headline: 'Gỗ trầm, voan trắng và *ánh đồng ấm*',
    intro: 'Sự gặp gỡ giữa nhà Việt xưa và nét Pháp thuộc địa: gỗ màu trầm, đường chạm tiết chế, tay nắm đồng và màn voan nhẹ đung đưa.',
    story: [
      'Phong cách Đông Dương sinh ra từ những ngôi nhà Sài Gòn, Hà Nội đầu thế kỷ trước – nơi khung gỗ, gạch bông, cửa chớp và đồ đồng sống cạnh nhau rất tự nhiên. Không cần chạm trổ dày đặc, vẻ sang đến từ màu gỗ đậm, tỉ lệ cân đối và vài chi tiết kim loại được chăm chút.',
      'Ở Linh\'s, chúng tôi giữ tinh thần đó nhưng tiết chế cho căn hộ hôm nay: chân bàn thanh hơn, mặt tủ phẳng hơn, tay nắm đồng tròn là điểm nhấn duy nhất. Kết quả là một không gian ấm, có chiều sâu mà vẫn thoáng.',
    ],
    traits: [
      { title: 'Gỗ màu trầm', text: 'Nâu cánh gián, nâu đỏ của gỗ gõ, gỗ hương – lớp hoàn thiện mờ, giữ vân.' },
      { title: 'Chi tiết đồng', text: 'Tay nắm tròn, bản lề, chân đế bằng đồng thau – đẹp hơn khi lên màu theo năm tháng.' },
      { title: 'Đường cong tiết chế', text: 'Đầu cuốn bàn thờ, chân tiện nhẹ, góc bo mềm thay cho chạm trổ cầu kỳ.' },
      { title: 'Vải & ánh sáng', text: 'Màn voan, gối nhung đỏ đô, đèn gốm men lam tạo lớp ánh sáng ấm buổi tối.' },
    ],
    palette: [
      { name: 'Nâu cánh gián', hex: '#3A2A20' },
      { name: 'Đỏ son', hex: '#B5532F' },
      { name: 'Vàng đồng', hex: '#C9A15B' },
      { name: 'Xanh ngọc', hex: '#2E5E4E' },
      { name: 'Trắng ngà', hex: '#F3ECE1' },
    ],
    materials: ['Gỗ gõ đỏ', 'Gỗ hương', 'Tay nắm đồng thau', 'Màn voan', 'Nhung', 'Gốm men lam'],
    tips: [
      'Chọn một món gỗ đậm làm “neo” cho phòng – giường bốn cột hoặc tủ tay nắm đồng – rồi để tường và sàn sáng màu.',
      'Căn hộ trần thấp: ưu tiên chân cao, mặt tủ phẳng để không gian không bị nặng.',
      'Thêm một mảng màu son hoặc xanh ngọc bằng tủ sơn màu, gối nhung – một điểm là đủ.',
      'Đèn vàng 2700K, chao vải hoặc gốm giúp gỗ trầm lên màu đẹp nhất vào buổi tối.',
    ],
    // Ảnh phong cách: chưa có ảnh được duyệt → để trống, chèn sau (không tự lấy ảnh sản phẩm).
    gallery: [],
    codes: ['C812', 'C815C', 'C819', 'C788', 'C862', 'C753F', 'C478', 'C042', 'C753H', 'C905'],
  },
  {
    slug: 'duong-dai',
    name: 'Đương đại',
    headline: 'Ít đường nét. Nhiều cá tính.',
    intro: 'Khối hình rõ ràng, bề mặt sạch, phối gỗ tối cùng đá, vải bọc và tranh trừu tượng – hiện đại nhưng không lạnh.',
    story: ['Để ánh sáng lướt trên mặt gỗ và làm nổi đường vân. Một mảng màu đậm giữa những gam trung tính là đủ để căn phòng có nét riêng.'],
    traits: [
      { title: 'Khối hình rõ', text: 'Đầu giường vuông, kệ tivi dài thấp, cạnh thẳng và mối ghép gọn.' },
      { title: 'Tương phản chất liệu', text: 'Gỗ tối – đá sáng – vải mềm, mỗi bề mặt một cảm giác.' },
      { title: 'Nghệ thuật làm điểm nhấn', text: 'Một bức tranh trừu tượng khổ lớn thay cho nhiều món trang trí nhỏ.' },
      { title: 'Bảng màu trung tính', text: 'Xám ấm, kem, nâu socola, điểm thêm xanh rêu hoặc vàng mù tạt.' },
    ],
    palette: [
      { name: 'Nâu socola', hex: '#3B2B22' },
      { name: 'Xám đá', hex: '#8C8780' },
      { name: 'Kem', hex: '#EDE3D2' },
      { name: 'Xanh rêu', hex: '#4E5B45' },
      { name: 'Vàng mù tạt', hex: '#C69A3B' },
    ],
    materials: ['Gỗ óc chó', 'Gỗ căm xe', 'Đá marble', 'Vải bọc linen', 'Kim loại mờ'],
    tips: [
      'Giữ mặt bằng thoáng: chọn kệ tivi, bàn cafe thấp và dài thay vì nhiều món cao.',
      'Phối một món mặt đá (bàn cafe, bàn bên) để cân bằng sắc gỗ tối.',
      'Tường xám ấm hoặc trắng ngà làm nền cho tranh khổ lớn – chỉ một bức mỗi phòng.',
      'Dùng vải bọc kem, linen cho đầu giường, ghế để căn phòng mềm lại.',
    ],
    // Ảnh phong cách: chưa có ảnh được duyệt → để trống, chèn sau (không tự lấy ảnh sản phẩm).
    gallery: [],
    codes: ['C836', 'C780B', 'C445', 'C462', 'C852', 'C806', 'C851', 'C905'],
  },
  {
    slug: 'moc-mac',
    name: 'Mộc mạc',
    headline: 'Nắng sớm, gỗ mộc, chân trần.',
    intro: 'Gỗ sáng màu để lộ vân, mây tre đan, vải thô và nhiều ánh nắng – ngôi nhà như vừa về quê nghỉ cuối tuần.',
    story: ['Nắng qua cửa sổ, thớ gỗ dưới tay và lớp vải mềm mang lại cảm giác thư thả. Hãy để màu gỗ tự nhiên làm nền cho căn phòng.'],
    traits: [
      { title: 'Gỗ để lộ vân', text: 'Gỗ sồi, căm xe hoàn thiện dầu mờ – sờ thấy được thớ gỗ.' },
      { title: 'Nan & mây đan', text: 'Đầu giường nan sọc, mặt ghế mây, giỏ cói tạo nhịp điệu nhẹ.' },
      { title: 'Dáng thấp, gần đất', text: 'Giường phản, bàn cafe thấp, đôn gỗ – khuyến khích ngồi bệt, thư thả.' },
      { title: 'Vải tự nhiên', text: 'Linen, cotton thô, màu đất nung, vàng nghệ, xanh lá non.' },
    ],
    palette: [
      { name: 'Gỗ sồi', hex: '#B08A63' },
      { name: 'Đất nung', hex: '#B9714A' },
      { name: 'Vàng nghệ', hex: '#D9A441' },
      { name: 'Lá non', hex: '#7D8F5A' },
      { name: 'Vôi trắng', hex: '#F4F0E8' },
    ],
    materials: ['Gỗ sồi', 'Gỗ căm xe', 'Mây đan', 'Linen', 'Cotton thô', 'Gốm mộc'],
    tips: [
      'Để cửa sổ thật thoáng, dùng rèm vải thô mỏng thay rèm cản sáng dày.',
      'Chọn giường phản nan thấp – phòng ngủ nhỏ trông rộng hơn đáng kể.',
      'Thêm cây xanh lá to và một tấm thảm cói để kết nối gỗ với thiên nhiên.',
      'Gối, chăn màu đất (vàng nghệ, đỏ gạch) giúp phòng ấm mà không rối mắt.',
    ],
    // Ảnh phong cách: chưa có ảnh được duyệt → để trống, chèn sau (không tự lấy ảnh sản phẩm).
    gallery: [],
    codes: ['C816', 'C780', 'C855', 'C808', 'C440', 'C780B', 'C905', 'C042'],
  },
  {
    slug: 'toi-gian',
    name: 'Tối giản',
    headline: 'Ít món hơn, sống nhiều hơn',
    intro: 'Mỗi món đồ đều có lý do để ở đó: tỉ lệ chuẩn, bề mặt phẳng, khoảng trống được tính toán như một phần của thiết kế.',
    story: ['Chọn những món bạn dùng mỗi ngày, vừa vặn với căn phòng. Khoảng trống quanh mỗi món giúp bạn đi lại thoải mái và nhìn rõ vẻ đẹp của vân gỗ.'],
    traits: [
      { title: 'Tỉ lệ chuẩn', text: 'Kích thước vừa với căn phòng, chừa lối đi tối thiểu 80 cm.' },
      { title: 'Bề mặt phẳng', text: 'Mặt tủ trơn, tay nắm âm hoặc không tay nắm, mối ghép giấu kín.' },
      { title: 'Khoảng thở', text: 'Tường trống có chủ đích, sàn lộ dưới chân đồ – mắt được nghỉ ngơi.' },
      { title: 'Một tông gỗ', text: 'Chọn một màu gỗ chủ đạo cho cả nhà để tổng thể liền mạch.' },
    ],
    palette: [
      { name: 'Óc chó', hex: '#4A3426' },
      { name: 'Be cát', hex: '#D9CBB5' },
      { name: 'Xám tro', hex: '#A39E96' },
      { name: 'Trắng sữa', hex: '#FAF7F1' },
      { name: 'Mực', hex: '#231C17' },
    ],
    materials: ['Gỗ óc chó', 'Gỗ căm xe', 'Gỗ sồi', 'Cotton trơn', 'Gốm men mờ'],
    tips: [
      'Bắt đầu bằng việc bỏ bớt: giữ lại món dùng hằng ngày, cất đi món chỉ để trưng.',
      'Đặt làm tủ, kệ vừa khít hốc tường để không còn góc chết bám bụi.',
      'Dùng một tông gỗ và tối đa hai màu phụ cho toàn bộ căn hộ.',
      'Ưu tiên chân đồ cao, thanh mảnh để sàn lộ ra nhiều nhất có thể.',
    ],
    // Ảnh phong cách: chưa có ảnh được duyệt → để trống, chèn sau (không tự lấy ảnh sản phẩm).
    gallery: [],
    codes: ['C485', 'C806', 'C851', 'C852', 'C780', 'C808', 'C440', 'C462'],
  },
];

const fold = (s: string) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd');

/** Slug phong cách từ tên (khớp styleHref của trang chủ). */
export const styleSlug = (name: string) => fold(name).trim().replace(/\s+/g, '-');

export const getStyleDetail = (slug: string) => STYLE_DETAILS.find((d) => d.slug === slug);

/** Admin selections take priority. Legacy codes never trigger matching by name or material. */
export function productsForStyle(detail: Pick<StyleDetail, 'slug' | 'codes'>, all: CatalogCard[]): CatalogCard[] {
  const codes = new Set(detail.codes.map((code) => code.toUpperCase()));
  return all.filter((p) => p.styles?.length ? p.styles.includes(detail.slug) : codes.has(p.code.trim().toUpperCase()));
}
