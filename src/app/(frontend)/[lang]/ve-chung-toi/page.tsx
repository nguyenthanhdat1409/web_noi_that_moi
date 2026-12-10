import type { Metadata } from 'next';
import CmsImage from '@/components/CmsImage';
import { getHomeSections, getSiteData } from '@/lib/cms';
import BookingButton from '@/components/BookingButton';
import Icon from '@/components/Icon';
import ReadMore from '@/components/ReadMore';
import { compactHours } from '@/lib/hours';
import { localeOf, pageMetadata, type LangProps } from '@/lib/i18n/page';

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
      { number: '500+', label: 'Căn nhà đã trang trí' },
      { number: '50+', label: 'Mẫu có sẵn tại showroom' },
    ],
    storyAlt: "Câu chuyện Linh's Furniture",
    storyKicker: 'Câu chuyện',
    storyTitle: 'Bắt đầu từ một căn phòng',
    storyText: "Linh's Furniture ra đời năm 2016 từ một ý tưởng đơn giản: đồ gỗ Việt đẹp không cần phải cầu kỳ hay đắt tiền. Chúng tôi chọn gỗ tự nhiên, đường chạm tiết chế, tay nắm đồng ấm – những chi tiết nhỏ làm nên sự khác biệt khi sống cùng mỗi ngày. Mỗi món đồ được làm để dùng lâu, có thể đặt theo đúng kích thước nhà bạn, và sẽ đẹp hơn theo thời gian.",
    valuesKicker: 'Cam kết',
    valuesTitle: 'Giá trị cốt lõi',
    values: [
      { icon: 'tree', title: 'Gỗ tự nhiên', desc: 'Ghi rõ chủng loại gỗ trên từng sản phẩm. Không dùng gỗ công nghiệp cho dòng chính.' },
      { icon: 'hammer', title: 'Thủ công', desc: 'Mỗi món đồ được đóng thủ công tại xưởng, kiểm tra kỹ trước khi giao.' },
      { icon: 'ruler', title: 'Theo yêu cầu', desc: 'Đặt làm theo đúng kích thước nhà bạn – chiều cao, chiều rộng, màu gỗ.' },
    ],
    showroomTitle: 'Ghé thăm showroom',
    book: 'Đặt lịch xem showroom',
    directions: 'Chỉ đường',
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
      { number: '500+', label: 'Homes furnished' },
      { number: '50+', label: 'Pieces in the showroom' },
    ],
    storyAlt: "The Linh's Furniture story",
    storyKicker: 'Our story',
    storyTitle: 'It started with a single room',
    storyText: "Linh's Furniture began in 2016 with a simple idea: beautiful Vietnamese wooden furniture does not need to be ornate or expensive. We choose solid wood, restrained carving and warm brass handles – small details that make a difference when you live with them every day. Every piece is made to last, can be ordered to the exact size of your home, and only gets better with time.",
    valuesKicker: 'Our promise',
    valuesTitle: 'Core values',
    values: [
      { icon: 'tree', title: 'Solid wood', desc: 'The wood species is labelled on every product. No engineered wood in our main lines.' },
      { icon: 'hammer', title: 'Handcrafted', desc: 'Every piece is built by hand in our workshop and carefully checked before delivery.' },
      { icon: 'ruler', title: 'Made to measure', desc: 'Ordered to fit your home exactly – height, width and wood colour.' },
    ],
    showroomTitle: 'Visit the showroom',
    book: 'Book a showroom visit',
    directions: 'Directions',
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
  // Ảnh câu chuyện: khối "Câu chuyện thương hiệu" của trang chủ (CMS). Chưa có → ẩn cột ảnh, chữ một cột
  // (không hiện khung placeholder, không lấy ảnh khác thay). Showroom: chưa có ảnh showroom thật → nền tối trơn
  // (không dùng lại ảnh người mẫu ở hero trang chủ) – bug sheet STT 50.
  const [sections, { site, hoursText }] = await Promise.all([getHomeSections({ locale }), getSiteData(locale)]);
  const story = sections.find((s) => s.type === 'brandStory');
  const storyImg = story?.type === 'brandStory' && story.data.img ? { src: story.data.img, alt: story.data.alt || c.storyAlt } : null;

  // Thứ tự (bug sheet STT 50): Hero → Câu chuyện → Con số → Cam kết → Showroom.
  return (
    <div className="vct">
      {/* ===== Hero ===== */}
      <section className="vct-hero">
        <div className="wrap vct-hero-in">
          <p className="kicker gold">{c.kicker}</p>
          <h1 className="display vct-hero-h1">
            {c.h1a} <i>{c.h1b}</i>
          </h1>
          <p className="vct-hero-lead">{c.lead}</p>
        </div>
      </section>

      {/* ===== Câu chuyện ===== */}
      <section className="wrap vct-sec vct-story-section">
        <div className={`vct-story-grid${storyImg ? '' : ' vct-story-noimg'}`}>
          {storyImg && (
            <div className="vct-story-img-wrap">
              <div className="vct-story-photo">
                <CmsImage src={storyImg.src} alt={storyImg.alt} sizes="(max-width: 900px) 100vw, 50vw" />
              </div>
            </div>
          )}
          <div className="vct-story-copy">
            <p className="kicker accent">{c.storyKicker}</p>
            <h2 className="h2">{c.storyTitle}</h2>
            <ReadMore lines={5} mobileOnly>
              <p className="vct-story-text">{c.storyText}</p>
            </ReadMore>
          </div>
        </div>
      </section>

      {/* ===== Con số ===== */}
      <section className="vct-stats-band">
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

      {/* ===== Cam kết ===== */}
      <section className="wrap vct-sec vct-values-sec">
        <div className="section-head">
          <p className="kicker accent">{c.valuesKicker}</p>
          <h2 className="h2 vct-values-h">{c.valuesTitle}</h2>
        </div>
        <ul className="vct-values" role="list">
          {c.values.map(({ icon, title, desc }) => (
            <li key={title} className="vct-value-card">
              <span className="vct-value-icon" aria-hidden="true"><Icon name={icon} size={28} stroke={1.5} /></span>
              <div>
                <h3 className="vct-value-title">{title}</h3>
                <p className="vct-value-desc muted">{desc}</p>
              </div>
            </li>
          ))}
        </ul>
      </section>

      {/* ===== Showroom ===== */}
      <section className="vct-showroom" aria-labelledby="vct-showroom-h">
        <div className="wrap vct-showroom-content">
          <p className="kicker gold">Showroom</p>
          <h2 id="vct-showroom-h" className="h2 h2-light vct-showroom-h2">{c.showroomTitle}</h2>
          <p className="vct-showroom-info">{site.address}<br />{compactHours(hoursText)}</p>
          <div className="vct-showroom-actions">
            <BookingButton className="btn btn-primary">{c.book}</BookingButton>
            <a href={site.directions} target="_blank" rel="noopener" className="btn btn-outline-light">{c.directions}</a>
          </div>
        </div>
      </section>
    </div>
  );
}
