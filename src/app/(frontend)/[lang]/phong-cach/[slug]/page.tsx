import type { Metadata } from 'next';
import Link from '@/components/i18n/Link';
import { draftMode } from 'next/headers';
import { notFound } from 'next/navigation';
import BookingButton from '@/components/BookingButton';
import CmsImage from '@/components/CmsImage';
import { withEm } from '@/components/Em';
import Motion from '@/components/Motion';
import ProductGrid from '@/components/ProductGrid';
import { STYLE_DETAILS, productsForStyle } from '@/data/styles';
import { getAllProductCards } from '@/lib/catalog';
import type { Locale } from '@/lib/i18n/config';
import { asLocale } from '@/lib/i18n/config';
import { pageMetadata } from '@/lib/i18n/page';
import { PRODUCT_GROUPS } from '@/data/catalog';
import { getStyle } from '@/lib/styles';

// ISR 60 giây.
export const revalidate = 60;

type Props = { params: Promise<{ lang: string; slug: string }> };

const COPY = {
  vi: {
    metaTitle: (n: string) => `Phong cách ${n} – Nội thất gỗ tự nhiên`,
    metaDesc: (intro: string, n: string) => `${intro} Xem bảng màu, chất liệu, gợi ý phối trong căn hộ và sản phẩm phong cách ${n} tại showroom Phường An Khánh, TP.HCM.`,
    home: 'Trang chủ', styles: 'Phong cách', style: 'Phong cách', spirit: 'Tinh thần', asideLabel: 'Bảng màu và chất liệu', palette: 'Bảng màu', materials: 'Chất liệu',
    images: (n: string) => `Hình ảnh phong cách ${n}`, traitsKicker: 'Đặc trưng', traitsA: 'Nhận ra ', traitsB: ' qua bốn điều',
    tipsKicker: 'Gợi ý phối', tipsA: 'Đưa ', tipsB: ' vào căn hộ của bạn', productsKicker: 'Sản phẩm', productsA: 'Món đồ mang tinh thần ', allProducts: 'Tất cả sản phẩm',
    byRoom: 'Lọc theo loại', noProducts: 'Các mẫu cho phong cách này đang được cập nhật. Ghé showroom 67 Xuân Thuỷ, Phường An Khánh, TP.HCM để xem trực tiếp.',
    ctaLabel: 'Đặt lịch xem showroom', ctaKicker: 'Showroom An Khánh', ctaA: 'Xem tận nơi góc ', ctaText: 'Đặt lịch để chúng tôi chuẩn bị sẵn những món hợp phong cách và mẫu gỗ, màu sơn, vải cho bạn chọn.', hours: 'Địa chỉ & giờ mở cửa',
    moreKicker: 'Khám phá thêm', moreA: 'Những ', moreEm: 'phong cách', moreB: ' khác',
  },
  en: {
    metaTitle: (n: string) => `${n} Style – Solid Wood Furniture`,
    metaDesc: (intro: string, n: string) => `${intro} See the palette, materials, styling tips and ${n} pieces at our An Khanh showroom, Ho Chi Minh City.`,
    home: 'Home', styles: 'Styles', style: 'Style', spirit: 'The spirit', asideLabel: 'Palette and materials', palette: 'Palette', materials: 'Materials',
    images: (n: string) => `${n} style images`, traitsKicker: 'Key traits', traitsA: 'Recognise ', traitsB: ' by four things',
    tipsKicker: 'Styling tips', tipsA: 'Bring ', tipsB: ' into your home', productsKicker: 'Products', productsA: 'Pieces with the spirit of ', allProducts: 'All products',
    byRoom: 'Filter by type', noProducts: 'Pieces for this style are being updated. Visit our showroom at 67 Xuan Thuy, An Khanh Ward, Ho Chi Minh City to see them in person.',
    ctaLabel: 'Book a showroom visit', ctaKicker: 'An Khanh showroom', ctaA: 'See the ', ctaText: 'Book a visit and we will prepare matching pieces plus wood, paint and fabric samples for you to choose from.', hours: 'Address & opening hours',
    moreKicker: 'Explore more', moreA: 'Other ', moreEm: 'styles', moreB: '',
  },
} satisfies Record<Locale, unknown>;

export function generateStaticParams() {
  return STYLE_DETAILS.map((d) => ({ slug: d.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { lang, slug } = await params;
  const locale = asLocale(lang);
  const c = COPY[locale];
  const found = await getStyle(decodeURIComponent(slug), locale);
  if (!found) return {};
  const { style } = found;
  const title = c.metaTitle(style.name);
  return pageMetadata(locale, `/phong-cach/${style.slug}`, {
    title,
    description: c.metaDesc(style.detail.intro || style.desc, style.name),
    ogTitle: `${title} | Linh's Furniture`,
    ...(style.img ? { images: [style.img] } : {}),
  });
}

export default async function StyleDetailPage({ params }: Props) {
  const { lang, slug } = await params;
  const locale = asLocale(lang);
  const c = COPY[locale];
  const found = await getStyle(decodeURIComponent(slug), locale);
  if (!found) notFound();
  const { style, others } = found;
  const d = style.detail;

  const { isEnabled: draft } = await draftMode();
  const { items: all } = await getAllProductCards(draft, locale);
  // Chip lọc theo nhóm loại (Sofa & ghế, Bàn…); ProductGrid tự ẩn nhóm không có sản phẩm.
  const roomGroups = PRODUCT_GROUPS.map((g) => ({ slug: g.slug, title: locale === 'en' ? g.en : g.title }));
  const products = productsForStyle(d, all);

  // Dải ảnh: lặp lại cho đủ dài để trượt ngang không lộ khoảng trống.
  const file = (src: string) => src.split(/[?#]/)[0].split('/').pop();
  const shots = d.gallery.length > 2 ? d.gallery.filter((g) => file(g.src) !== file(style.img)) : d.gallery;
  const strip = shots.length ? Array.from({ length: Math.max(6, shots.length) }, (_, i) => shots[i % shots.length]) : [];

  return (
    <Motion className="sd">
      {/* ===== Hero ===== */}
      <header className="sd-hero">
        <div className="sd-hero-media" data-m-par="0.08">
          {style.img && <CmsImage src={style.img} alt={style.alt} sizes="100vw" priority />}
        </div>
        <div className="sd-hero-veil" />
        <div className="wrap sd-hero-in">
          <nav className="crumbs small sd-crumbs rise" aria-label="Breadcrumb" style={{ '--d': '0s' } as React.CSSProperties}>
            <Link href="/">{c.home}</Link> / <Link href="/bo-suu-tap">{c.styles}</Link> / <span aria-current="page">{style.name}</span>
          </nav>
          <p className="kicker gold rise" style={{ '--d': '.06s' } as React.CSSProperties}>{c.style}</p>
          <h1 className="display sd-title rise" style={{ '--d': '.12s' } as React.CSSProperties}>{style.name}</h1>
          <p className="sd-headline rise" style={{ '--d': '.2s' } as React.CSSProperties}>{withEm(d.headline)}</p>
        </div>
      </header>

      {/* ===== Câu chuyện + bảng màu ===== */}
      <section className="wrap section sd-story">
        <div className="sd-story-copy" data-m="stagger">
          <p className="kicker accent">{c.spirit}</p>
          <h2 className="h2">{d.intro || style.desc}</h2>
          {d.story.map((p, i) => <p key={i} className="sd-p">{p}</p>)}
        </div>
        {(d.palette.length > 0 || d.materials.length > 0) && (
          <aside className="sd-aside" aria-label={c.asideLabel}>
            {d.palette.length > 0 && (
              <>
                <p className="kicker small">{c.palette}</p>
                <ul className="sd-palette" data-m="stagger">
                  {d.palette.map((c) => (
                    <li key={c.hex}>
                      <span className="sd-chip" style={{ background: c.hex }} aria-hidden="true" />
                      <span className="sd-chip-name">{c.name}</span>
                      <span className="sd-chip-hex muted xsmall">{c.hex}</span>
                    </li>
                  ))}
                </ul>
              </>
            )}
            {d.materials.length > 0 && (
              <>
                <p className="kicker small sd-aside-k">{c.materials}</p>
                <ul className="sd-materials" data-m="stagger">
                  {d.materials.map((m) => <li key={m}>{m}</li>)}
                </ul>
              </>
            )}
          </aside>
        )}
      </section>

      {/* ===== Dải ảnh mood ===== */}
      {strip.length > 0 && (
        <section className="sd-strip" aria-label={c.images(style.name)}>
          <div className="sd-strip-track" data-m-drift="-18">
            {strip.map((g, i) => (
              <figure key={`${g.src}-${i}`} className={`sd-shot sd-shot-${i % 3}`} data-m="clip">
                <span className="sd-shot-img" data-m-img>
                  <CmsImage src={g.src} alt={i < shots.length ? g.alt : ''} sizes="(max-width: 760px) 70vw, 30vw" position={g.pos} />
                </span>
              </figure>
            ))}
          </div>
        </section>
      )}

      {/* ===== Đặc trưng ===== */}
      {d.traits.length > 0 && (
        <section className="wrap section sd-traits-wrap">
          <div className="section-head" data-m="up">
            <p className="kicker accent">{c.traitsKicker}</p>
            <h2 className="h2">{c.traitsA}<i>{style.name}</i>{c.traitsB}</h2>
          </div>
          <ol className="sd-traits" data-m="stagger">
            {d.traits.map((t, i) => (
              <li key={t.title} className="sd-trait">
                <span className="sd-trait-n">{String(i + 1).padStart(2, '0')}</span>
                <span className="sd-trait-line" data-m="line" aria-hidden="true" />
                <h3 className="sd-trait-title">{t.title}</h3>
                <p className="muted">{t.text}</p>
              </li>
            ))}
          </ol>
        </section>
      )}

      {/* ===== Phối trong căn hộ ===== */}
      {d.tips.length > 0 && (
        <section className="band section-band sd-tips-band">
          <div className="wrap sd-tips">
            <div className="sd-tips-head">
              <div className="sd-tips-sticky" data-m="up">
                <p className="kicker accent">{c.tipsKicker}</p>
                <h2 className="h2">{c.tipsA}<i>{style.name}</i>{c.tipsB}</h2>
                {d.gallery[1] && (
                  <div className="sd-tips-img" data-m="clip">
                    <span className="sd-shot-img" data-m-img>
                      <CmsImage src={d.gallery[1].src} alt={d.gallery[1].alt} sizes="(max-width: 900px) 92vw, 36vw" />
                    </span>
                  </div>
                )}
              </div>
            </div>
            <ol className="sd-tip-list" data-m="stagger">
              {d.tips.map((t, i) => (
                <li key={i} className="sd-tip">
                  <span className="sd-tip-n" aria-hidden="true">{i + 1}</span>
                  <p>{t}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>
      )}

      {/* ===== Sản phẩm ===== */}
      <section className="wrap section sd-products">
        <div className="section-head split" data-m="up">
          <div>
            <p className="kicker accent">{c.productsKicker}</p>
            <h2 className="h2">{c.productsA}<i>{style.name}</i></h2>
          </div>
          <Link href="/san-pham" className="link-more">{c.allProducts}</Link>
        </div>
        {products.length ? (
          <ProductGrid items={products} groups={roomGroups} groupLabel={c.byRoom} />
        ) : (
          <p className="muted">{c.noProducts}</p>
        )}
      </section>

      {/* ===== CTA đặt lịch ===== */}
      <section className="sd-cta" aria-label={c.ctaLabel}>
        <div className="sd-cta-media" data-m-par="0.08" aria-hidden="true">
          {(d.gallery[2] ?? d.gallery[0]) && <CmsImage src={(d.gallery[2] ?? d.gallery[0]).src} alt="" sizes="100vw" />}
        </div>
        <div className="wrap sd-cta-in" data-m="stagger">
          <p className="kicker gold">{c.ctaKicker}</p>
          <h2 className="h2 h2-light">{c.ctaA}<i>{style.name}</i>{locale === 'en' ? ' corner in person' : ''}</h2>
          <p className="pc-band-text">{c.ctaText}</p>
          <div className="pc-band-actions">
            <BookingButton className="btn btn-primary btn-square" />
            <Link href="/lien-he" className="btn btn-outline-light btn-square">{c.hours}</Link>
          </div>
        </div>
      </section>

      {/* ===== Phong cách khác ===== */}
      {others.length > 0 && (
        <section className="wrap section sd-others">
          <div className="section-head center" data-m="up">
            <p className="kicker accent">{c.moreKicker}</p>
            <h2 className="h2">{c.moreA}<i>{c.moreEm}</i>{c.moreB}</h2>
          </div>
          <div className="styles sd-others-grid rail" data-m="stagger">
            {others.map((o) => (
              <Link key={o.slug} href={o.href} className="style card">
                <span className="style-arch">
                  {o.img && <CmsImage src={o.img} alt={o.alt} sizes="(max-width: 760px) 72vw, 30vw" />}
                </span>
                <span className="style-name card-title">{o.name}</span>
                <span className="muted small center-text">{o.desc}</span>
              </Link>
            ))}
          </div>
        </section>
      )}
    </Motion>
  );
}
