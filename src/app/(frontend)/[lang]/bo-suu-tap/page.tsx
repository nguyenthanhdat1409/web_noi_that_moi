import type { Metadata } from 'next';
import CmsImage from '@/components/CmsImage';
import Link from '@/components/i18n/Link';
import { getCollections } from '@/lib/catalog/collections';
import { localeOf, pageMetadata, type LangProps } from '@/lib/i18n/page';

// Bộ sưu tập (bug sheet STT 143): thay danh sách tĩnh bằng các bộ sưu tập admin chọn trong CMS
// (đã xuất bản + bật "Hiện ở trang Bộ sưu tập", nổi bật trước). Bộ sưu tập con hiện trong trang bộ sưu tập cha.
export const revalidate = 60;

const COPY = {
  vi: {
    title: 'Bộ sưu tập',
    metaTitle: "Bộ sưu tập Nội thất Gỗ | Linh's Furniture",
    description: 'Các bộ sưu tập nội thất gỗ tự nhiên do Linh’s Furniture tuyển chọn – showroom tại Phường An Khánh, TP.HCM.',
    intro: 'Những món đồ cùng một tinh thần thiết kế, dễ phối đồng bộ cho cả căn nhà.',
    empty: 'Các bộ sưu tập đang được cập nhật. Ghé showroom 67 Xuân Thuỷ, Phường An Khánh, TP.HCM để xem trực tiếp.',
    home: 'Trang chủ',
  },
  en: {
    title: 'Collections',
    metaTitle: "Solid-Wood Furniture Collections | Linh's Furniture",
    description: 'Curated solid-wood furniture collections by Linh’s Furniture – showroom in An Khanh Ward, Ho Chi Minh City.',
    intro: 'Pieces that share one design spirit, easy to pair across your whole home.',
    empty: 'Collections are being updated. Visit our showroom at 67 Xuan Thuy, An Khanh Ward, Ho Chi Minh City to see them in person.',
    home: 'Home',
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
  const cols = (await getCollections(locale)) ?? [];

  return (
    <section className="wrap section bst">
      <nav className="crumbs small" aria-label="Breadcrumb">
        <Link href="/">{c.home}</Link> / <span aria-current="page">{c.title}</span>
      </nav>
      <h1 className="h2">{c.title}</h1>
      <p className="muted plist-intro">{c.intro}</p>

      {cols.length > 0 ? (
        <div className="bst-grid">{cols.map((x) => <Card key={x.slug} href={`/bo-suu-tap/${x.slug}`} title={x.title} kicker={x.kicker} img={x.img} alt={x.alt} />)}</div>
      ) : (
        <p className="muted">{c.empty}</p>
      )}
    </section>
  );
}
