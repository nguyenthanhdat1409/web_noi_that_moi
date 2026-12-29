import type { Metadata } from 'next';
import CmsImage from '@/components/CmsImage';
import Link from '@/components/i18n/Link';
import { getCollections } from '@/lib/catalog/collections';
import { localeOf, pageMetadata, type LangProps } from '@/lib/i18n/page';

export const revalidate = 60;

const COPY = {
  vi: {
    title: 'Bộ sưu tập',
    metaTitle: "Bộ sưu tập Nội thất Gỗ | Linh's Furniture",
    description: 'Các bộ sưu tập nội thất gỗ tự nhiên phối sẵn theo chủ đề tại Phường An Khánh, TP.HCM.',
    intro: 'Mỗi bộ là một câu chuyện. Chọn câu chuyện hợp nhà bạn.',
    empty: 'Các bộ sưu tập đang được cập nhật.',
    home: 'Trang chủ',
    view: 'Xem',
  },
  en: {
    title: 'Collections',
    metaTitle: "Solid-Wood Furniture Collections | Linh's Furniture",
    description: 'Solid-wood furniture collections curated by theme in An Khanh Ward, Ho Chi Minh City.',
    intro: 'Every collection tells a story. Choose the one that suits your home.',
    empty: 'Our collections are being updated.',
    home: 'Home',
    view: 'View',
  },
};

export async function generateMetadata({ params }: LangProps): Promise<Metadata> {
  const locale = await localeOf(params);
  const c = COPY[locale];
  return pageMetadata(locale, '/bo-suu-tap', { title: c.metaTitle, description: c.description });
}

function Card({ href, title, kicker, img, alt, lead }: { href: string; title: string; kicker?: string; img: string; alt: string; lead?: string }) {
  return (
    <Link href={href} className="bst-card">
      <span className="bst-card-img card">{img && <CmsImage src={img} alt={alt} sizes="(max-width: 760px) 50vw, 25vw" />}</span>
      {kicker && <span className="kicker small">{kicker}</span>}
      <span className="bst-card-title">{title}</span>
      {lead && <span className="muted small">{lead}</span>}
    </Link>
  );
}

export default async function CollectionsIndex({ params }: LangProps) {
  const locale = await localeOf(params);
  const c = COPY[locale];
  const cols = (await getCollections(locale)) ?? [];

  return (
    <section className="wrap section bst">
      <nav className="crumbs small" aria-label="Breadcrumb">
        <Link href="/">{c.home}</Link> / <span aria-current="page">{c.title}</span>
      </nav>
      <h1 className="h2">{c.title}</h1>
      <p className="muted plist-intro">{c.intro}</p>

      {cols.length > 0
        ? <div className="bst-grid bst-list">{cols.map((x) => <Card key={x.slug} href={`/bo-suu-tap/${x.slug}`} title={x.title} kicker={x.kicker} lead={x.lead} img={x.img} alt={x.alt} />)}</div>
        : <p className="muted bst-list">{c.empty}</p>}
    </section>
  );
}
