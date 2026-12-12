import type { Metadata } from 'next';
import CmsImage from '@/components/CmsImage';
import Link from '@/components/i18n/Link';
import { DESIGN_LINES } from '@/data/catalog';
import { getCollections, type CollectionSummary } from '@/lib/catalog/collections';
import { localeOf, pageMetadata, type LangProps } from '@/lib/i18n/page';
import { getStyles } from '@/lib/styles';

// Bộ sưu tập: Phong cách + bộ sưu tập khác trong CMS. Nhóm "Dòng thiết kế" đã bỏ (bug sheet STT 55): các bộ sưu tập
// trong DESIGN_LINES không hiện ở đây (trang /bo-suu-tap/<slug> vẫn mở được).
export const revalidate = 60;

const COPY = {
  vi: {
    title: 'Bộ sưu tập',
    metaTitle: "Bộ sưu tập Nội thất Gỗ – Phong cách | Linh's Furniture",
    description: 'Các phong cách Đương đại, Mộc mạc, Tối giản – nội thất gỗ tự nhiên tại Phường An Khánh, TP.HCM.',
    intro: 'Những món đồ cùng một tinh thần thiết kế, dễ phối đồng bộ cho cả căn nhà.',
    styles: 'Phong cách',
    others: 'Bộ sưu tập khác',
    home: 'Trang chủ',
    view: 'Xem',
  },
  en: {
    title: 'Collections',
    metaTitle: "Solid-Wood Furniture Collections – Styles | Linh's Furniture",
    description: 'Contemporary, rustic and minimalist styles – solid-wood furniture in An Khanh Ward, Ho Chi Minh City.',
    intro: 'Pieces that share one design spirit, easy to pair across your whole home.',
    styles: 'Styles',
    others: 'More collections',
    home: 'Home',
    view: 'View',
  },
};

export async function generateMetadata({ params }: LangProps): Promise<Metadata> {
  const locale = await localeOf(params);
  const c = COPY[locale];
  return pageMetadata(locale, '/bo-suu-tap', { title: c.metaTitle, description: c.description });
}

function Card({ href, title, kicker, img, alt }: { href: string; title: string; kicker?: string; img: string; alt: string }) {
  return (
    <Link href={href} className="bst-card">
      <span className="bst-card-img card">{img && <CmsImage src={img} alt={alt} sizes="(max-width: 760px) 50vw, 25vw" />}</span>
      {kicker && <span className="kicker small">{kicker}</span>}
      <span className="bst-card-title">{title}</span>
    </Link>
  );
}

export default async function CollectionsIndex({ params }: LangProps) {
  const locale = await localeOf(params);
  const c = COPY[locale];
  const [cols, { items: styles }] = await Promise.all([getCollections(locale), getStyles(locale)]);
  const all = cols ?? [];
  const lineSlugs = DESIGN_LINES.map((l) => l.slug);
  const others: CollectionSummary[] = all.filter((x) => !lineSlugs.includes(x.slug));

  return (
    <section className="wrap section bst">
      <nav className="crumbs small" aria-label="Breadcrumb">
        <Link href="/">{c.home}</Link> / <span aria-current="page">{c.title}</span>
      </nav>
      <h1 className="h2">{c.title}</h1>
      <p className="muted plist-intro">{c.intro}</p>

      <h2 className="bst-h">{c.styles}</h2>
      <div className="bst-grid">{styles.map((s) => <Card key={s.slug} href={s.href} title={s.name} img={s.img} alt={s.alt} />)}</div>

      {others.length > 0 && (
        <>
          <h2 className="bst-h">{c.others}</h2>
          <div className="bst-grid">{others.map((x) => <Card key={x.slug} href={`/bo-suu-tap/${x.slug}`} title={x.title} kicker={x.kicker} img={x.img} alt={x.alt} />)}</div>
        </>
      )}
    </section>
  );
}
