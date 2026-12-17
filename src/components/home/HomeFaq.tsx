// "Câu hỏi thường gặp" trên trang chủ (Figma Hi-fi 17/12/2026): accordion <details>, câu đầu mở sẵn.
// Cùng nội dung với dữ liệu có cấu trúc FAQPage của trang chủ → câu hỏi hiện trên trang khớp schema.
import { getDict } from '@/lib/i18n/dict';
import type { Locale } from '@/lib/i18n/config';

export type FaqItem = { q: string; a: string };

export default function HomeFaq({ items, locale }: { items: FaqItem[]; locale: Locale }) {
  const t = getDict(locale);
  if (!items.length) return null;
  return (
    <section className="wrap section home-faq" aria-labelledby="home-faq-h">
      <div className="section-head">
        <p className="kicker accent">{t.home.faqKicker}</p>
        <h2 id="home-faq-h" className="h2">{t.home.faqTitle}</h2>
      </div>
      <div className="home-faq-list">
        {items.map((f, i) => (
          <details key={f.q} open={i === 0}>
            <summary>{f.q}</summary>
            <p>{f.a}</p>
          </details>
        ))}
      </div>
    </section>
  );
}
