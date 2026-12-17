// "Ghé showroom" trên trang chủ (Figma Hi-fi 17/12/2026): chữ trái + ảnh phải trên máy tính, ảnh trên + chữ dưới trên điện thoại.
// Địa chỉ, giờ mở cửa, link chỉ đường lấy từ Cài đặt chung (CMS) – cùng nguồn với footer / trang Liên hệ.
import Image from 'next/image';
import BookingButton from '@/components/BookingButton';
import Icon from '@/components/Icon';
import OpenStatus from '@/components/OpenStatus';
import type { SiteData } from '@/lib/cms';
import { getDict } from '@/lib/i18n/dict';
import type { Locale } from '@/lib/i18n/config';

export default function HomeShowroom({ data, img, locale }: { data: SiteData; img: string; locale: Locale }) {
  const t = getDict(locale);
  const { site, hours, hoursText } = data;
  return (
    <section className="home-showroom" aria-labelledby="home-showroom-h">
      <div className="wrap home-showroom-in">
        <div className="home-showroom-copy">
          <p className="kicker accent">{t.home.showroomKicker}</p>
          <h2 id="home-showroom-h" className="h2">{t.home.showroomTitle}</h2>
          <ul className="home-showroom-facts">
            <li><Icon name="pin" size={18} stroke={1.4} /> {site.address}</li>
            <li><Icon name="clock" size={18} stroke={1.4} /> {hoursText}</li>
          </ul>
          <OpenStatus hours={hours} className="home-showroom-status" />
          <div className="home-showroom-actions">
            <BookingButton className="btn btn-primary">{t.header.bookVisit}</BookingButton>
            <a href={site.directions} className="btn btn-ghost" target="_blank" rel="noopener noreferrer">
              <Icon name="pin" size={18} stroke={1.4} /> {t.header.directions}
            </a>
          </div>
        </div>
        <div className="home-showroom-img">
          <Image src={img} alt={t.home.showroomImgAlt} fill sizes="(max-width: 767px) 100vw, 50vw" />
        </div>
      </div>
    </section>
  );
}
