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
    metaTitle: "Về Linh's Furniture – Nội thất Gỗ An Khánh",
    description: "Linh's Furniture là showroom nội thất gỗ tự nhiên phong cách Đông Dương tại Phường An Khánh, TP.HCM. Chuyên giường, tủ, bàn ăn, bàn thờ gỗ có sẵn và đặt làm.",
    ogTitle: "Về Linh's Furniture – Nội thất Gỗ Đông Dương Phường An Khánh, TP.HCM",
    ogDescription: 'Showroom nội thất gỗ tự nhiên tại Phường An Khánh, TP.HCM. Phong cách Đông Dương – có sẵn và đặt làm.',
    kicker: 'Về chúng tôi',
    h1a: "Chạm tay vào gỗ,",
    h1b: "thấy mình ở nhà",
    lead: "Đồ gỗ Đông Dương từ gỗ tự nhiên, làm vừa đúng căn nhà của bạn.",
    stats: [
      { number: 'Gỗ tự nhiên', label: 'ghi rõ tên gỗ từng món' },
      { number: 'Làm theo số đo', label: 'vừa khít chỗ nhà bạn' },
      { number: 'Mở cả tuần', label: 'ghé 67 Xuân Thuỷ xem tận tay' },
    ],
    storyAlt: "Câu chuyện Linh's Furniture",
    storyKicker: 'Câu chuyện',
    storyTitle: "Đồ gỗ để dùng mỗi ngày",
    storyText: "Một chiếc giường tốt không cần chạm trổ cầu kỳ. Chỉ cần vân gỗ thật, tỉ lệ vừa mắt và một tay nắm đồng càng dùng càng lên màu. Linh's giữ nét Đông Dương xưa, bớt phần rườm rà, rồi đo lại cho khớp căn hộ hôm nay.",
    valuesKicker: 'Cam kết',
    valuesTitle: 'Giá trị cốt lõi',
    values: [
      { icon: 'tree', title: "Gỗ thật, gọi đúng tên", desc: "Căm xe, óc chó, gõ đỏ hay hương: món nào gỗ gì, Linh's ghi rõ gỗ đó." },
      { icon: 'hammer', title: "Thợ làm, tay kiểm", desc: "Đóng thủ công tại xưởng, kiểm kỹ trước khi tới nhà bạn." },
      { icon: 'ruler', title: "Vừa khít nhà bạn", desc: "Bạn đưa số đo, chọn màu gỗ. Linh's làm món vừa đúng khoảng trống ấy." },
    ],
    showroomTitle: "Ảnh không cho bạn sờ được vân gỗ. Ghé Linh's nhé.",
    book: 'Đặt lịch xem showroom',
    directions: 'Chỉ đường',
  },
  en: {
    metaTitle: "About Linh's Furniture – Solid-Wood Furniture in An Khanh Ward",
    description: "Linh's Furniture is an Indochine-style solid-wood furniture showroom in An Khanh Ward, Ho Chi Minh City. Beds, cabinets, dining tables and altars – in stock and made to order.",
    ogTitle: "About Linh's Furniture – Indochine Solid-Wood Furniture, An Khanh",
    ogDescription: 'Solid-wood furniture showroom in An Khanh Ward, Ho Chi Minh City. Indochine style – in stock and made to order.',
    kicker: 'About us',
    h1a: "Touch the wood,",
    h1b: "feel at home",
    lead: "Solid wood furniture in the Indochine tradition, made to fit your home.",
    stats: [
      { number: 'Solid wood', label: 'each piece names the wood we use' },
      { number: 'Made to measure', label: 'a precise fit for your home' },
      { number: 'Open every day', label: 'visit us at 67 Xuan Thuy' },
    ],
    storyAlt: "The Linh's Furniture story",
    storyKicker: 'Our story',
    storyTitle: "Furniture for everyday life",
    storyText: "A good bed needs little carving. It’s the grain of the wood, the balance of its proportions and the patina of a brass handle that make it yours. At Linh’s, we keep the character of traditional Indochine furniture, simplify the details and size each piece for today’s apartments.",
    valuesKicker: 'Our promise',
    valuesTitle: 'Core values',
    values: [
      { icon: 'tree', title: "Know your wood", desc: "From walnut to cam xe, we name the wood used in each piece." },
      { icon: 'hammer', title: "Made and checked by hand", desc: "Our craftspeople build each piece in the workshop and inspect it carefully before delivery." },
      { icon: 'ruler', title: "Made for your space", desc: "Send us your measurements and choose a finish. We’ll build a piece that fits." },
    ],
    showroomTitle: "You can’t feel the grain in a photo. Come visit us.",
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
          <p className="vct-hero-lead">{c.lead}{site.foundingYear && (locale === 'vi' ? ' Từ năm ' : ' Since ') + site.foundingYear + '.'}</p>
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
            {(site.aboutHighlights ?? c.stats).map(({ number, label }) => (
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
