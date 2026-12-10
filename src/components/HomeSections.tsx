import Link from '@/components/i18n/Link';
import CmsImage, { CameraGlyph } from './CmsImage';
import Tr from './i18n/Tr';
import {
  BRAND_STORY_DEFAULT,
  COLLECTIONS_DEFAULT,
  JOURNAL_DEFAULT,
  SPACES_DEFAULT,
  STYLES_DEFAULT,
  roomSpans,
  type BrandStoryData,
  type CollectionsData,
  type CollectionsStripData,
  type DesignLinesData,
  type NewArrivalsData,
  type RoomsData,
  type JournalData,
  type SpacesData,
  type StylesData,
} from '@/data/home';
import { withEm } from './Em';
import BookingButton from './BookingButton';
import {
  CountUp,
  DrawLine,
  ImageReveal,
  ParallaxLayer,
  RevealHeading,
  RevealSection,
  StaggerReveal,
} from './AnimatedSection';
import SpacesCarousel from './SpacesCarousel';
import NewArrivalsRail from './NewArrivalsRail';
import Icon from './Icon';

// Hero được tách ra HeroAnimated (client component)
// File này export các section còn lại

export function FeaturedCollections({ data = COLLECTIONS_DEFAULT }: { data?: CollectionsData }) {
  const { main, small } = data;
  return (
    <section id={data.anchor || undefined} className="wrap section">
      <RevealSection>
        <div className="section-head split">
          <div>
            <p className="kicker accent">{data.kicker}</p>
            <RevealHeading as="h2" className="h2">{withEm(data.heading)}</RevealHeading>
          </div>
          {data.intro && (
            <p className="muted measure">
              {data.intro}
            </p>
          )}
        </div>
      </RevealSection>

      <div className="collections">
        <ImageReveal className="col-main-wrap">
          {main.img ? (
            <Link href={main.href} className={`col-main card${main.cutout ? ' cutout' : ''}`} style={{ position: 'relative', display: 'block' }}>
              <CmsImage src={main.img} alt={main.alt} sizes="(max-width: 760px) 100vw, 55vw" position={main.pos} />
              <span className={`col-caption${main.cutout ? '' : ' dark'}`}>
                <span className={`kicker${main.cutout ? '' : ' light'}`}>{main.kicker}</span>
                <span className="col-title card-title">{main.name}</span>
                <span className="underline">{data.mainLinkLabel}</span>
              </span>
            </Link>
          ) : (
            <Link href={main.href} className="col-main card col-placeholder" style={{ position: 'relative', display: 'block' }}>
              <span className="col-caption-placeholder">
                <span className="kicker light">{main.kicker}</span>
                <span className="col-title card-title">{main.name}</span>
                <span className="underline">{data.mainLinkLabel}</span>
              </span>
            </Link>
          )}
        </ImageReveal>

        <StaggerReveal className="col-side" stagger={0.15}>
          {small.map((c, i) => (
            c.img ? (
              <Link
                key={`${c.name}-${i}`}
                href={c.href}
                className={`col-small card${c.cutout ? ' cutout' : ''}`}
              >
                <CmsImage src={c.img} alt={c.alt} sizes="(max-width: 760px) 100vw, 45vw" position={c.pos} />
                <span className={`col-caption${c.cutout ? '' : ' dark'}`}>
                  <span className={`kicker${c.cutout ? '' : ' light'}`}>{c.kicker}</span>
                  <span className="col-title sm card-title">{c.name}</span>
                </span>
              </Link>
            ) : (
              <Link
                key={`${c.name}-${i}`}
                href={c.href}
                className="col-small card col-placeholder"
              >
                <span className="col-caption-placeholder">
                  <span className="kicker">{c.kicker}</span>
                  <span className="col-title sm">{c.name}</span>
                </span>
              </Link>
            )
          ))}
        </StaggerReveal>
      </div>
    </section>
  );
}

export function StyleExplorer({ data = STYLES_DEFAULT }: { data?: StylesData }) {
  return (
    <section className="band section-band">
      <div className="wrap">
        <RevealSection>
          <div className="section-head center">
            <p className="kicker accent">{data.kicker}</p>
            <RevealHeading as="h2" className="h2">
              {withEm(data.heading)}
            </RevealHeading>
            {data.intro && (
              <p className="muted">
                {data.intro}
              </p>
            )}
          </div>
        </RevealSection>

        <StaggerReveal className="styles rail" stagger={0.1} y={40}>
          {data.items.map((s, i) => (
            <Link
              key={`${s.name}-${i}`}
              href={s.href}
              className="style card"
            >
              {s.img ? (
                <span className="style-arch">
                  <CmsImage src={s.img} alt={s.alt} sizes="(max-width: 760px) 72vw, 25vw" />
                </span>
              ) : (
                <span className="style-arch style-arch-placeholder">
                  <CameraGlyph />
                </span>
              )}
              <span className="style-name card-title">{s.name}</span>
              <span className="muted small center-text">{s.desc}</span>
            </Link>
          ))}
        </StaggerReveal>
      </div>
    </section>
  );
}

export function ShopBySpace({ data = SPACES_DEFAULT }: { data?: SpacesData }) {
  return (
    <section className="wrap section">
      <RevealSection>
        <div className="section-head split">
          <div>
            <p className="kicker accent">{data.kicker}</p>
            <RevealHeading as="h2" className="h2">{withEm(data.heading)}</RevealHeading>
          </div>
          {data.viewAll && <Link href={data.viewAll.href} className="link-more" {...(data.viewAll.newTab ? { target: '_blank', rel: 'noopener' } : {})}>{data.viewAll.label}</Link>}
        </div>
      </RevealSection>
      <SpacesCarousel items={data.items} />
    </section>
  );
}

/** "Sản phẩm mới": 4 thẻ/hàng trên máy tính; điện thoại / tablet: carousel 1 thẻ mỗi lần (NewArrivalsRail). */
export function NewArrivals({ data }: { data: NewArrivalsData }) {
  return (
    <section className="wrap section">
      <RevealSection>
        <div className="section-head split">
          <div>
            <p className="kicker accent"><Tr k="home.newKicker" /></p>
            <RevealHeading as="h2" className="h2">{withEm(data.heading)}</RevealHeading>
          </div>
          <Link href={data.viewAll.href} className="link-more">{data.viewAll.label}</Link>
        </div>
      </RevealSection>
      <NewArrivalsRail items={data.items} viewAll={data.viewAll} />
      <div className="new-more">
        <Link href={data.viewAll.href} className="btn btn-ghost">{data.viewAll.label}</Link>
      </div>
    </section>
  );
}

/** "Chọn theo phòng": cùng dữ liệu với menu "Theo phòng"; hàng 2 ô lớn + hàng 3 ô (tự chia khi số phòng khác 5). */
export function RoomsGrid({ data }: { data: RoomsData }) {
  // Ô phòng chưa có ảnh thật → ẩn cho tới khi có ảnh (bug sheet STT 44, 52); lưới chia lại theo số ô còn lại.
  const rooms = data.rooms.filter((r) => r.img);
  const spans = roomSpans(rooms.length);
  if (!rooms.length) return null;
  return (
    <section className="wrap section" id="chon-theo-phong">
      <RevealSection>
        <div className="section-head split">
          <div>
            {data.kicker && <p className="kicker accent">{data.kicker}</p>}
            <RevealHeading as="h2" className="h2">{withEm(data.heading)}</RevealHeading>
          </div>
          {data.viewAll && <Link href={data.viewAll.href} className="link-more" {...(data.viewAll.newTab ? { target: '_blank', rel: 'noopener' } : {})}>{data.viewAll.label}</Link>}
        </div>
      </RevealSection>
      <div className="room-grid">
        {rooms.map((r, i) => (
          <Link key={r.href} href={r.href} className={`room-tile${spans[i] === 3 ? ' room-tile-lg' : ''}`} style={{ '--span': spans[i] } as React.CSSProperties}>
            <span className="room-tile-img">
              <CmsImage src={r.img} alt="" sizes={i === 0 ? '(max-width: 767px) 100vw, 50vw' : '(max-width: 767px) 50vw, 33vw'} />
            </span>
            <span className="room-tile-text">
              <span className="room-tile-name">{r.title}</span>
              {r.note && <span className="room-tile-note">{r.note}</span>}
              <span className="room-tile-cta"><Tr k="home.view" /> {r.title.toLocaleLowerCase()} <Icon name="right" size={14} stroke={1.8} /></span>
            </span>
          </Link>
        ))}
      </div>
    </section>
  );
}

/**
 * "Dòng thiết kế" (bug sheet STT 45): banner ảnh lớn, chữ xen kẽ trái / phải trên máy tính; điện thoại: ảnh trên, chữ dưới.
 * Chưa có ảnh bìa → banner chữ trên nền be (không ô camera trống).
 */
export function DesignLines({ data }: { data: DesignLinesData }) {
  return (
    <section className="wrap section dlines" id="dong-thiet-ke" aria-labelledby="dlines-h">
      <RevealSection>
        <div className="section-head">
          <p className="kicker accent"><Tr k="home.linesKicker" /></p>
          <h2 className="h2" id="dlines-h"><Tr k="home.linesHeading" /></h2>
          <p className="muted dlines-sub"><Tr k="home.linesSub" /></p>
        </div>
      </RevealSection>
      <div className="dlines-list">
        {data.lines.map((l, i) => (
          <Link key={l.slug} href={l.href} className={`dline${i % 2 ? ' dline-flip' : ''}${l.img ? '' : ' dline-noimg'}`}>
            <span className="dline-img">
              {l.img && <CmsImage src={l.img} alt={l.alt} sizes="(max-width: 767px) 100vw, 60vw" />}
            </span>
            <span className="dline-text">
              <span className="dline-name">{l.title}</span>
              {l.lead && <span className="dline-lead">{l.lead}</span>}
              <span className="dline-cta"><Tr k="home.linesCta" /> <Icon name="right" size={14} stroke={1.8} /></span>
            </span>
          </Link>
        ))}
      </div>
    </section>
  );
}

/** "Bộ sưu tập nổi bật" + "Phong cách" trong một dải gọn: thẻ bộ sưu tập + hàng phong cách. */
export function CollectionsStrip({ data }: { data: CollectionsStripData }) {
  const { collections: c, styles } = data;
  const cards = [c.main, ...c.small].filter((x) => x?.name);
  return (
    <section id={c.anchor || undefined} className="band section-band">
      <div className="wrap">
        <RevealSection>
          <div className="section-head split">
            <div>
              <p className="kicker accent">{c.kicker}</p>
              <RevealHeading as="h2" className="h2">{withEm(c.heading)}</RevealHeading>
            </div>
            <Link href="/bo-suu-tap" className="link-more"><Tr k="header.allCollections" /></Link>
          </div>
        </RevealSection>
        <div className="cstrip">
          {cards.map((x, i) => (
            <Link key={`${x.href}-${i}`} href={x.href} className="cstrip-card card">
              <span className="cstrip-img">
                {x.img ? <CmsImage src={x.img} alt={x.alt} sizes="(max-width: 760px) 80vw, 33vw" position={x.pos} /> : <CameraGlyph />}
              </span>
              <span className="kicker accent">{x.kicker}</span>
              <span className="cstrip-name card-title">{x.name}</span>
            </Link>
          ))}
        </div>
        {styles.items.length > 0 && (
          <div className="cstrip-styles">
            <span className="cstrip-styles-label">{styles.kicker}</span>
            {styles.items.map((st) => (
              <Link key={st.href} href={st.href} className="cstrip-style">
                <span className="cstrip-style-img">{st.img ? <CmsImage src={st.img} alt="" sizes="48px" /> : null}</span>
                {st.name}
              </Link>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}

export function Journal({ data = JOURNAL_DEFAULT }: { data?: JournalData }) {
  const { main, side } = data;
  return (
    <section className="wrap section">
      <RevealSection>
        <div className="section-head split">
          <div>
            <p className="kicker accent">{data.kicker}</p>
            <RevealHeading as="h2" className="h2">
              {withEm(data.heading)}
            </RevealHeading>
          </div>
          {data.viewAll && <Link href={data.viewAll.href} className="link-more" {...(data.viewAll.newTab ? { target: '_blank', rel: 'noopener' } : {})}>{data.viewAll.label}</Link>}
        </div>
      </RevealSection>

      <div className="journal">
        <ImageReveal className="journal-main-wrap">
          <Link
            href={main.href}
            className={`journal-main card${main.img ? '' : ' journal-main-placeholder'}`}
            style={{ display: 'flex', position: 'relative', flexDirection: 'column', justifyContent: 'flex-end' }}
          >
            {main.img && <CmsImage src={main.img} alt={main.alt} sizes="(max-width: 760px) 100vw, 60vw" />}
            <span className="journal-note">
              <span className="kicker accent">{main.cat}</span>
              <span className="journal-title card-title">{main.title}</span>
              <span className="muted small">{main.desc}</span>
            </span>
          </Link>
        </ImageReveal>

        <StaggerReveal className="journal-side" stagger={0.14} y={28}>
          {side.map((j, i) => (
            <Link
              key={`${j.title}-${i}`}
              href={j.href}
              className="journal-item card"
            >
              {j.img ? (
                <span className={`journal-img${j.cutout ? ' cutout' : ''}`}>
                  <CmsImage src={j.img} alt={j.alt} sizes="(max-width: 760px) 100vw, 40vw" />
                </span>
              ) : (
                <span className="journal-img journal-img-placeholder">
                  <CameraGlyph size={26} />
                </span>
              )}
              <span className="kicker accent">{j.cat}</span>
              <span className="journal-title sm card-title">{j.title}</span>
            </Link>
          ))}
        </StaggerReveal>
      </div>
    </section>
  );
}

export function BrandStory({ data = BRAND_STORY_DEFAULT }: { data?: BrandStoryData }) {
  return (
    <section className="story">
      {data.img ? (
        <div className="story-img-wrap">
          <div className="story-img">
            <CmsImage src={data.img} alt={data.alt} sizes="(max-width: 760px) 100vw, 50vw" />
          </div>
        </div>
      ) : (
        <div className="story-img-wrap story-img-placeholder">
          <div className="story-img story-img-empty">
            <CameraGlyph size={40} />
            <span className="story-img-label"><Tr k="common.imageComing" /></span>
          </div>
        </div>
      )}

      <div className="story-copy">
        <RevealSection delay={0.1}>
          <p className="kicker gold">{data.kicker}</p>
          <RevealHeading as="h2" className="h2 light">
            {withEm(data.heading)}
          </RevealHeading>
          {data.text && (
            <p className="story-text">
              {data.text}
            </p>
          )}
        </RevealSection>

        <DrawLine className="story-divider" />

        <StaggerReveal className="story-facts" stagger={0.15}>
          {data.facts.map((f, i) => (
            <div key={`${f.value}-${i}`}>
              <dt className="story-facts-dt">
                {/^\d{1,6}$/.test(f.value) ? <CountUp to={Number(f.value)} duration={1.6} className="display-num" /> : f.value}
              </dt>
              <dd>{f.label}</dd>
            </div>
          ))}
        </StaggerReveal>

        <RevealSection delay={0.2}>
          <Link href={data.link.href} className="btn btn-outline-light btn-square" {...(data.link.newTab ? { target: '_blank', rel: 'noopener' } : {})}>
            {data.link.label}
          </Link>
        </RevealSection>
      </div>
    </section>
  );
}

// Export Hero từ HeroAnimated để page.tsx dùng được cùng pattern
export { default as Hero } from './HeroAnimated';
