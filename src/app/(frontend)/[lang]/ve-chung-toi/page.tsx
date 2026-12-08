import type { Metadata } from 'next';
import Link from '@/components/i18n/Link';
import CmsImage from '@/components/CmsImage';
import { getHomeSections } from '@/lib/cms';
import { localeOf, pageMetadata, type LangProps } from '@/lib/i18n/page';

/* Camera SVG placeholder – dùng lại pattern giống các trang khác */
function CameraIcon() {
  return (
    <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z" />
      <circle cx="12" cy="13" r="4" />
    </svg>
  );
}

const COPY = {
  vi: {
    metaTitle: "Về Linh's Furniture – Nội thất Gỗ An Khánh từ 2016",
    description: "Linh's Furniture là showroom nội thất gỗ tự nhiên phong cách Đông Dương tại Phường An Khánh, TP.HCM từ năm 2016. Chuyên giường, tủ, bàn ăn, bàn thờ gỗ có sẵn và đặt làm.",
    ogTitle: "Về Linh's Furniture – Nội thất Gỗ Đông Dương Phường An Khánh, TP.HCM",
    ogDescription: 'Showroom nội thất gỗ tự nhiên tại Phường An Khánh, TP.HCM từ năm 2016. Phong cách Đông Dương – có sẵn và đặt làm.',
    kicker: 'Về chúng tôi',
    h1a: 'Giữ nét đẹp nhà Việt xưa,',
    h1b: 'vừa vặn căn hộ hôm nay',
    lead: 'Từ năm 2016 ở Phường An Khánh, TP.HCM – chúng tôi làm nội thất gỗ tự nhiên phong cách Đông Dương để sống cùng thời gian.',
    stats: [
      { number: '2016', label: 'Năm thành lập' },
      { number: '8+', label: 'Năm kinh nghiệm' },
      { number: '500+', label: 'Căn nhà đã trang trí' },
      { number: '50+', label: 'Mẫu có sẵn tại showroom' },
    ],
    storyAlt: "Câu chuyện Linh's Furniture",
    storyPh: 'Ảnh câu chuyện',
    storyKicker: 'Câu chuyện',
    storyTitle: 'Bắt đầu từ một căn phòng',
    storyText: "Linh's Furniture ra đời năm 2016 từ một ý tưởng đơn giản: đồ gỗ Việt đẹp không cần phải cầu kỳ hay đắt tiền. Chúng tôi chọn gỗ tự nhiên, đường chạm tiết chế, tay nắm đồng ấm – những chi tiết nhỏ làm nên sự khác biệt khi sống cùng mỗi ngày. Mỗi món đồ được làm để dùng lâu, có thể đặt theo đúng kích thước nhà bạn, và sẽ đẹp hơn theo thời gian.",
    valuesKicker: 'Cam kết',
    valuesTitle: 'Giá trị cốt lõi',
    values: [
      { icon: '🌳', title: 'Gỗ tự nhiên', desc: 'Ghi rõ chủng loại gỗ trên từng sản phẩm. Không dùng gỗ công nghiệp cho dòng chính.' },
      { icon: '✦', title: 'Thủ công', desc: 'Mỗi món đồ được đóng thủ công tại xưởng, kiểm tra kỹ trước khi giao.' },
      { icon: '📐', title: 'Theo yêu cầu', desc: 'Đặt làm theo đúng kích thước nhà bạn – chiều cao, chiều rộng, màu gỗ.' },
    ],
    showroomPh: 'Ảnh showroom',
    showroomA: 'Ghé thăm chúng tôi tại',
    showroomB: '67 Xuân Thuỷ, Phường An Khánh, TP.HCM',
    showroomBtn: 'Xem địa chỉ & giờ mở cửa',
  },
  en: {
    metaTitle: "About Linh's Furniture – Solid-Wood Furniture in An Khanh Ward since 2016",
    description: "Linh's Furniture is an Indochine-style solid-wood furniture showroom in An Khanh Ward, Ho Chi Minh City, since 2016. Beds, cabinets, dining tables and altars – in stock and made to order.",
    ogTitle: "About Linh's Furniture – Indochine Solid-Wood Furniture, An Khanh",
    ogDescription: 'Solid-wood furniture showroom in An Khanh Ward, Ho Chi Minh City since 2016. Indochine style – in stock and made to order.',
    kicker: 'About us',
    h1a: 'The charm of old Vietnamese homes,',
    h1b: 'sized for today’s apartments',
    lead: 'Since 2016 in An Khanh Ward, Ho Chi Minh City, we have made Indochine-style solid-wood furniture built to last a lifetime.',
    stats: [
      { number: '2016', label: 'Founded' },
      { number: '8+', label: 'Years of experience' },
      { number: '500+', label: 'Homes furnished' },
      { number: '50+', label: 'Pieces in the showroom' },
    ],
    storyAlt: "The Linh's Furniture story",
    storyPh: 'Story photo',
    storyKicker: 'Our story',
    storyTitle: 'It started with a single room',
    storyText: "Linh's Furniture began in 2016 with a simple idea: beautiful Vietnamese wooden furniture does not need to be ornate or expensive. We choose solid wood, restrained carving and warm brass handles – small details that make a difference when you live with them every day. Every piece is made to last, can be ordered to the exact size of your home, and only gets better with time.",
    valuesKicker: 'Our promise',
    valuesTitle: 'Core values',
    values: [
      { icon: '🌳', title: 'Solid wood', desc: 'The wood species is labelled on every product. No engineered wood in our main lines.' },
      { icon: '✦', title: 'Handcrafted', desc: 'Every piece is built by hand in our workshop and carefully checked before delivery.' },
      { icon: '📐', title: 'Made to measure', desc: 'Ordered to fit your home exactly – height, width and wood colour.' },
    ],
    showroomPh: 'Showroom photo',
    showroomA: 'Visit us at',
    showroomB: '67 Xuan Thuy, An Khanh Ward, Ho Chi Minh City',
    showroomBtn: 'Address & opening hours',
  },
};

export async function generateMetadata({ params }: LangProps): Promise<Metadata> {
  const locale = await localeOf(params);
  const c = COPY[locale];
  return pageMetadata(locale, '/ve-chung-toi', { title: c.metaTitle, description: c.description, ogTitle: c.ogTitle, ogDescription: c.ogDescription });
}

// ISR 60 giây.
export const revalidate = 60;

export default async function VeChungToiPage({ params }: LangProps) {
  const locale = await localeOf(params);
  const c = COPY[locale];
  // Ảnh lấy từ khối "Câu chuyện thương hiệu" và ảnh hero của trang chủ trong CMS (nếu có).
  const sections = await getHomeSections({ locale });
  const story = sections.find((s) => s.type === 'brandStory');
  const hero = sections.find((s) => s.type === 'hero');
  const storyImg = story?.type === 'brandStory' && story.data.img ? { src: story.data.img, alt: story.data.alt || c.storyAlt } : null;
  const heroSlide = hero?.type === 'hero' ? hero.data.slides.find((s) => s.src) : undefined;
  const showroomImg = heroSlide ? { src: heroSlide.src, alt: heroSlide.alt } : null;
  return (
    <>
      {/* ===== 1. Hero ===== */}
      <section className="vct-hero">
        <div className="wrap vct-hero-in">
          <p className="kicker gold">{c.kicker}</p>
          <h1 className="display vct-hero-h1">
            {c.h1a}<br />
            <i>{c.h1b}</i>
          </h1>
          <p className="vct-hero-lead">
            {c.lead}
          </p>
        </div>
      </section>

      {/* ===== 2. Số liệu nổi bật ===== */}
      <section className="band section-band">
        <div className="wrap">
          <ul className="vct-stats" role="list">
            {c.stats.map(({ number, label }) => (
              <li key={label} className="vct-stat">
                <span className="vct-stat-num">{number}</span>
                <span className="vct-stat-label">{label}</span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* ===== 3. Câu chuyện ===== */}
      <section className="wrap section vct-story-section">
        <div className="vct-story-grid">
          {/* Placeholder ảnh */}
          <div className="vct-story-img-wrap">
            {storyImg ? (
              <div className="vct-story-placeholder vct-story-photo">
                <CmsImage src={storyImg.src} alt={storyImg.alt} sizes="(max-width: 900px) 100vw, 50vw" />
              </div>
            ) : (
              <div className="vct-placeholder vct-story-placeholder" aria-hidden="true">
                <CameraIcon />
                <span className="vct-placeholder-label">{c.storyPh}</span>
              </div>
            )}
          </div>

          {/* Text */}
          <div className="vct-story-copy">
            <p className="kicker accent">{c.storyKicker}</p>
            <h2 className="h2">{c.storyTitle}</h2>
            <p className="vct-story-text">{c.storyText}</p>
          </div>
        </div>
      </section>

      {/* ===== 4. Giá trị cốt lõi ===== */}
      <section className="section-band">
        <div className="wrap">
          <div className="section-head center">
            <p className="kicker">{c.valuesKicker}</p>
            <h2 className="h2">{c.valuesTitle}</h2>
          </div>
          <ul className="vct-values" role="list">
            {c.values.map(({ icon, title, desc }) => (
              <li key={title} className="vct-value-card">
                <span className="vct-value-icon" aria-hidden="true">{icon}</span>
                <h3 className="vct-value-title">{title}</h3>
                <p className="vct-value-desc muted">{desc}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* ===== 5. Team / Showroom ===== */}
      <section className="vct-showroom">
        {showroomImg ? (
          <div className="vct-showroom-photo">
            <CmsImage src={showroomImg.src} alt={showroomImg.alt} sizes="100vw" />
          </div>
        ) : (
          <div className="vct-showroom-placeholder" aria-hidden="true">
            <CameraIcon />
            <span className="vct-placeholder-label">{c.showroomPh}</span>
          </div>
        )}
        <div className="vct-showroom-overlay">
          <div className="wrap vct-showroom-content">
            <p className="kicker light">Showroom</p>
            <h2 className="h2 h2-light vct-showroom-h2">
              {c.showroomA}<br />
              <i>{c.showroomB}</i>
            </h2>
            <Link href="/lien-he" className="btn btn-outline-light btn-square vct-showroom-btn">
              {c.showroomBtn}
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
