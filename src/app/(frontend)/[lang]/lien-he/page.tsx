import type { Metadata } from 'next';
import { Fragment } from 'react';
import { SITE } from '@/data/site';
import { getSiteData } from '@/lib/cms';
import { dayRangeLabel, fmtHour, groupHours } from '@/lib/hours';
import { contactJsonLd } from '@/lib/jsonld';
import { localeOf, pageMetadata, type LangProps } from '@/lib/i18n/page';

export const revalidate = 60;

const COPY = {
  vi: {
    metaTitle: "Liên hệ & Showroom Nội thất Quận 2 | Linh's Furniture",
    description: "Showroom nội thất gỗ Linh's Furniture tại 67 Xuân Thuỷ, Phường An Khánh, TP.HCM. Mở cửa Thứ 2–Thứ 7: 9:00–19:00, Chủ nhật: 9:00–18:00. Gọi 0902 317 767 hoặc đặt lịch xem hàng online.",
    ogTitle: "Showroom Nội thất Gỗ Thảo Điền Quận 2 | Linh's Furniture",
    ogDescription: 'Ghé xem trực tiếp giường, tủ, bàn ăn gỗ tự nhiên tại 67 Xuân Thuỷ, Phường An Khánh, TP.HCM. Mở cửa cả tuần.',
    topAddress: '67 Xuân Thuỷ, Phường An Khánh, TP.HCM',
    kicker: 'Liên hệ & Showroom',
    h1a: 'Ghé thăm chúng tôi',
    h1b: 'tại Thảo Điền, Quận 2',
    lead: 'Showroom trưng bày đầy đủ giường, tủ, bàn ăn, bàn thờ gỗ tự nhiên. Bạn có thể sờ chất gỗ, xem màu thật và hỏi về đặt làm theo kích thước.',
    address: 'Địa chỉ',
    addr1: '67 Xuân Thuỷ, Phường An Khánh',
    addr2: 'TP.HCM',
    hours: 'Giờ mở cửa',
    phone: 'Điện thoại',
    callZalo: ' (WhatsApp / Viber / Zalo)',
    maps: 'Chỉ đường Google Maps',
    zalo: 'Nhắn Zalo',
    howTo: 'Đến bằng cách nào?',
    transport: [
      { icon: '🛵', label: 'Xe máy', desc: 'Có bãi đậu xe trong hẻm, miễn phí.' },
      { icon: '🚗', label: 'Ô tô', desc: 'Đỗ xe dọc Xuân Thuỷ hoặc bãi xe gần showroom.' },
      { icon: '🚌', label: 'Xe buýt', desc: 'Tuyến 150, 02, 19 – dừng Xuân Thuỷ.' },
    ],
    mapTitle: "Bản đồ showroom Linh's Furniture – 67 Xuân Thuỷ, Phường An Khánh, TP.HCM",
    faqTitle: 'Câu hỏi thường gặp',
    faqs: [
      { q: 'Có cần đặt lịch trước khi ghé showroom không?', a: 'Không cần – bạn có thể ghé bất kỳ lúc nào trong giờ mở cửa. Tuy nhiên nếu muốn tư vấn riêng về đặt làm theo kích thước, đặt lịch trước giúp chúng tôi chuẩn bị tốt hơn.' },
      { q: 'Showroom có sản phẩm mẫu không hay chỉ nhận đặt?', a: 'Showroom trưng bày hơn 50 món có sẵn, bạn có thể mua và mang về ngay. Ngoài ra chúng tôi nhận đặt làm theo kích thước và màu gỗ theo yêu cầu.' },
      { q: 'Có giao hàng và lắp đặt tại nhà không?', a: 'Có – miễn phí giao hàng và lắp đặt trong nội khu Quận 2 và Thủ Đức. Các quận khác trong TP.HCM có phí vận chuyển tùy khoảng cách.' },
      { q: 'Thời gian làm hàng đặt mất bao lâu?', a: 'Thông thường 3–5 tuần tuỳ độ phức tạp và loại gỗ. Chúng tôi sẽ xác nhận thời gian cụ thể khi nhận đơn.' },
    ],
    bandKicker: 'Tư vấn trực tiếp',
    bandTitle: 'Muốn tư vấn trực tiếp?',
    bandText: 'Đặt lịch trước để chúng tôi chuẩn bị tốt hơn – xem sản phẩm thực tế, hỏi về đặt làm theo kích thước.',
    bandZalo: 'Đặt lịch qua Zalo',
  },
  en: {
    metaTitle: "Contact & Furniture Showroom in District 2 | Linh's Furniture",
    description: "Linh's Furniture solid-wood showroom at 67 Xuan Thuy, An Khanh Ward, Ho Chi Minh City. Open Mon–Sat 9:00–19:00, Sun 9:00–18:00. Call 0902 317 767 or book a visit online.",
    ogTitle: "Solid-Wood Furniture Showroom in Thao Dien, District 2 | Linh's Furniture",
    ogDescription: 'See our solid-wood beds, cabinets and dining tables in person at 67 Xuan Thuy, An Khanh Ward, Ho Chi Minh City. Open every day.',
    topAddress: '67 Xuan Thuy, An Khanh Ward, Ho Chi Minh City',
    kicker: 'Contact & Showroom',
    h1a: 'Come and visit us',
    h1b: 'in Thao Dien, District 2',
    lead: 'Our showroom displays a full range of solid-wood beds, cabinets, dining tables and altars. Touch the wood, see the real colours and ask about made-to-measure pieces.',
    address: 'Address',
    addr1: '67 Xuan Thuy, An Khanh Ward',
    addr2: 'Ho Chi Minh City',
    hours: 'Opening hours',
    phone: 'Phone',
    callZalo: ' (WhatsApp / Viber / Zalo)',
    maps: 'Google Maps directions',
    zalo: 'Message on Zalo',
    howTo: 'Getting here',
    transport: [
      { icon: '🛵', label: 'Motorbike', desc: 'Free parking in the alley.' },
      { icon: '🚗', label: 'Car', desc: 'Park along Xuan Thuy or in nearby car parks.' },
      { icon: '🚌', label: 'Bus', desc: 'Routes 150, 02, 19 – Xuan Thuy stop.' },
    ],
    mapTitle: "Map of Linh's Furniture showroom – 67 Xuan Thuy, An Khanh Ward, Ho Chi Minh City",
    faqTitle: 'Frequently asked questions',
    faqs: [
      { q: 'Do I need to book before visiting?', a: 'No – drop by any time during opening hours. If you would like dedicated advice on made-to-measure pieces, booking ahead helps us prepare.' },
      { q: 'Does the showroom have pieces in stock or only made to order?', a: 'We display more than 50 pieces in stock that you can buy and take home right away. We also make furniture to your measurements and wood colour.' },
      { q: 'Do you deliver and assemble at home?', a: 'Yes – delivery and assembly are free within District 2 and Thu Duc. Other districts of Ho Chi Minh City are charged by distance.' },
      { q: 'How long do made-to-order pieces take?', a: 'Usually 3–5 weeks depending on complexity and wood type. We confirm the exact time when you order.' },
    ],
    bandKicker: 'Personal advice',
    bandTitle: 'Would you like personal advice?',
    bandText: 'Book ahead so we can prepare – see the pieces in person and ask about custom sizes.',
    bandZalo: 'Book via Zalo',
  },
};

export async function generateMetadata({ params }: LangProps): Promise<Metadata> {
  const locale = await localeOf(params);
  const c = COPY[locale];
  return pageMetadata(locale, '/lien-he', { title: c.metaTitle, description: c.description, ogTitle: c.ogTitle, ogDescription: c.ogDescription });
}

export default async function LienHePage({ params }: LangProps) {
  const locale = await localeOf(params);
  const c = COPY[locale];
  // Thông tin showroom từ CMS (Global "Thông tin showroom"); lỗi/trống → dữ liệu mặc định.
  const { site, hours, hoursText } = await getSiteData(locale);
  const jsonLd = contactJsonLd(site, hours);
  // Địa chỉ trùng mặc định → giữ cách trình bày chi tiết cũ; khác → hiển thị chuỗi từ CMS.
  const defaultAddress = site.address === SITE.address;
  const hourGroups = groupHours(hours);
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      {/* Topbar nhanh */}
      <div className="lienhe-topbar">
        <div className="wrap lienhe-topbar-in">
          <span className="lienhe-topbar-item">
            <span>📍</span>
            <strong>{site.addressShort === SITE.addressShort ? c.topAddress : site.addressShort}</strong>
          </span>
          <span className="lienhe-topbar-item">
            <span>🕐</span>
            <span>{hoursText}</span>
          </span>
          <span className="lienhe-topbar-item">
            <span>📞</span>
            <a href={`tel:${site.phone}`} style={{ textDecoration: 'none', color: 'inherit' }}>
              <strong>{site.phoneDisplay}</strong>
            </a>
          </span>
        </div>
      </div>

      <div className="wrap section lienhe-wrap">
        {/* Grid chính */}
        <div className="lienhe-grid">

          {/* Cột trái – thông tin */}
          <div className="lienhe-info">
            <p className="kicker accent">{c.kicker}</p>
            <h1 className="h2">
              {c.h1a}<br />
              <i>{c.h1b}</i>
            </h1>
            <p className="lienhe-lead">
              {c.lead}
            </p>

            <address className="lienhe-address">
              <div className="lienhe-row">
                <span className="lienhe-label">{c.address}</span>
                {defaultAddress ? (
                  <span>
                    <strong>{c.addr1}</strong><br />
                    {c.addr2}
                  </span>
                ) : (
                  <span><strong>{site.address}</strong></span>
                )}
              </div>
              <div className="lienhe-row">
                <span className="lienhe-label">{c.hours}</span>
                <span>
                  {hourGroups.length ? hourGroups.map((g, i) => (
                    <Fragment key={g.days.join('')}>
                      {i > 0 && <br />}
                      {dayRangeLabel(g.days, locale)}: <strong>{fmtHour(g.open)} – {fmtHour(g.close)}</strong>
                    </Fragment>
                  )) : hoursText}
                </span>
              </div>
              <div className="lienhe-row">
                <span className="lienhe-label">{c.phone}</span>
                <span>
                  <a href={`tel:${site.phone}`} className="lienhe-phone">
                    {site.phoneDisplay}
                  </a>
                  <span className="muted small">{c.callZalo}</span>
                </span>
              </div>
              <div className="lienhe-row">
                <span className="lienhe-label">Email</span>
                <a href={`mailto:${site.email}`}>{site.email}</a>
              </div>
            </address>

            <div className="lienhe-actions">
              <a
                href={site.directions}
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-primary btn-square"
              >
                {c.maps}
              </a>
              <a
                href={site.zalo}
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-ghost btn-square"
              >
                {c.zalo}
              </a>
            </div>

            {/* Đến bằng cách nào? */}
            <div style={{ marginTop: 40 }}>
              <p className="kicker" style={{ marginBottom: 4 }}>{c.howTo}</p>
              <div className="lienhe-transport">
                {c.transport.map(({ icon, label, desc }) => (
                  <div key={label} className="lienhe-transport-item">
                    <h3>{icon} {label}</h3>
                    <p>{desc}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Cột phải – bản đồ */}
          <div className="lienhe-map">
            <iframe
              src={locale === 'en' ? site.mapEmbed.replace('&hl=vi&', '&hl=en&') : site.mapEmbed}
              width="100%"
              height="100%"
              style={{ border: 0, minHeight: '420px' }}
              allowFullScreen
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
              title={c.mapTitle}
            />
          </div>
        </div>

        {/* FAQ */}
        <div className="lienhe-faq">
          <h2 className="h2 lienhe-faq-title">{c.faqTitle}</h2>
          <div className="lienhe-faq-grid">
            {c.faqs.map(({ q, a }) => (
              <div key={q} className="lienhe-faq-item">
                <h3 className="lienhe-faq-q">{q}</h3>
                <p className="lienhe-faq-a">{a}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Section đặt lịch – full width, ngoài .wrap */}
      <div className="lienhe-booking-band">
        <p className="kicker light">{c.bandKicker}</p>
        <h2>{c.bandTitle}</h2>
        <p>
          {c.bandText}
        </p>
        <div className="lienhe-booking-actions">
          <a
            href={site.zalo}
            target="_blank"
            rel="noopener noreferrer"
            className="btn btn-outline-light btn-square"
          >
            {c.bandZalo}
          </a>
          <a
            href={`tel:${site.phone}`}
            className="btn btn-outline-light btn-square"
          >
            {site.phoneDisplay}
          </a>
        </div>
      </div>
    </>
  );
}
