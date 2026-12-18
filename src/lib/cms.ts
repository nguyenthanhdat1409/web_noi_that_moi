// Chỉ dùng ở server (Server Components / route handlers). Không import file này vào client component.
//
// Đọc nội dung từ Payload CMS qua Local API và chuyển thành đúng "hình dạng" dữ liệu mà các component đang dùng.
// Mọi lỗi (DB tắt, CMS trống, field rỗng) đều rơi về dữ liệu tĩnh trong src/data/*.ts, nên giao diện không đổi.
/* eslint-disable @typescript-eslint/no-explicit-any */
import { cache } from 'react';
import { getPayload, type Payload } from 'payload';
import config from '@payload-config';
import { mapsLinks } from './maps';
import { roomImageField } from './roomImageFields';
import { PRODUCT_GROUPS } from '@/data/catalog';
import { footerColumns, roomNote } from '@/data/menu';
import {
  BRAND_LINKS,
  FOOTER_ABOUT,
  HOURS,
  HOURS_TEXT,
  MEGA,
  NAV,
  SITE,
  defaultSocial,
  type BrandLink,
  type FooterData,
  type Hours,
  type MegaGroup,
  type NavItem,
  type Site,
} from '@/data/site';
import {
  BRAND_STORY_DEFAULT,
  COLLECTIONS_DEFAULT,
  FEATURED_PRODUCTS_DEFAULT,
  HERO_DEFAULT,
  HOME_SECTIONS_DEFAULT,
  JOURNAL_DEFAULT,
  SPACES_DEFAULT,
  STYLES_DEFAULT,
  styleHref,
  type BrandStoryData,
  type CollectionItem,
  type CollectionsData,
  type FeaturedProductsData,
  type HeroButton,
  type HeroData,
  type HeroPick,
  type HomeSection,
  type JournalData,
  type JournalMain,
  type JournalSide,
  type LinkData,
  type ProductCard,
  type SpacesData,
  type Status,
  type StylesData,
} from '@/data/home';
import { STATUS_LABEL, dimsText, discountPct, priceParts, vnd, type CardProduct } from './product';

type Doc = Record<string, any>;
export type Locale = 'vi' | 'en';

// ---------------------------------------------------------------------------
// Payload client
// ---------------------------------------------------------------------------

const CONNECT_TIMEOUT_MS = 8000;
const RETRY_AFTER_MS = 30_000;
let lastFailure = 0;

/** Payload Local API. Ném lỗi nếu không kết nối được (các fetcher bên dưới tự bắt lỗi). */
export async function getPayloadClient(): Promise<Payload> {
  // Vừa lỗi kết nối → bỏ qua ngay để build/render không bị chậm lặp lại.
  if (lastFailure && Date.now() - lastFailure < RETRY_AFTER_MS) throw new Error('CMS unavailable (recent failure)');
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      getPayload({ config }),
      new Promise<never>((_, reject) => {
        timer = setTimeout(() => reject(new Error('CMS connect timeout')), CONNECT_TIMEOUT_MS);
      }),
    ]);
  } catch (err) {
    lastFailure = Date.now();
    throw err;
  } finally {
    if (timer) clearTimeout(timer);
  }
}

const warn = (what: string, err: unknown) => {
  if (process.env.NODE_ENV !== 'test') console.warn(`[cms] ${what} → dùng dữ liệu mặc định:`, err instanceof Error ? err.message : err);
};

// ---------------------------------------------------------------------------
// Fetchers (cache theo từng request bằng React cache; null khi lỗi)
// ---------------------------------------------------------------------------

const _getGlobal = cache(async (slug: string, locale: Locale, draft: boolean, depth: number): Promise<Doc | null> => {
  try {
    const payload = await getPayloadClient();
    const doc = await payload.findGlobal({
      slug: slug as any,
      locale,
      fallbackLocale: 'vi',
      depth,
      draft,
      // Xem trước bản nháp: bỏ qua access control để đọc được bản nháp + quan hệ chưa xuất bản.
      // Bình thường: tôn trọng access control (chỉ thấy nội dung đã xuất bản).
      overrideAccess: draft,
    } as any);
    return (doc as Doc) ?? null;
  } catch (err) {
    warn(`findGlobal(${slug})`, err);
    return null;
  }
});

export const getSiteSettings = (locale: Locale = 'vi') => _getGlobal('site-settings', locale, false, 1); // depth 1: ảnh logo Bộ Công Thương
export const getNavigation = (locale: Locale = 'vi') => _getGlobal('navigation', locale, false, 1);
export const getRoomImages = (locale: Locale = 'vi') => _getGlobal('room-images', locale, false, 1);
export const getFooter = (locale: Locale = 'vi') => _getGlobal('footer', locale, false, 0);
export const getHomepage = ({ draft = false, locale = 'vi' }: { draft?: boolean; locale?: Locale } = {}) =>
  _getGlobal('homepage', locale, draft, 2);

/** Bài viết mới nhất (cho khối "Cảm hứng" khi admin không chọn bài). */
export const getLatestPosts = cache(async (limit: number, draft: boolean, locale: Locale = 'vi'): Promise<Doc[]> => {
  try {
    const payload = await getPayloadClient();
    const res = await payload.find({
      collection: 'posts' as any,
      locale,
      fallbackLocale: 'vi',
      depth: 1,
      limit,
      sort: '-publishedAt',
      draft,
      overrideAccess: draft,
      ...(draft ? {} : { where: { _status: { equals: 'published' } } }),
    } as any);
    return (res.docs as Doc[]) ?? [];
  } catch (err) {
    warn('find(posts)', err);
    return [];
  }
});

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/** Chuỗi có nội dung → chính nó; còn lại → undefined (để rơi về mặc định). */
const s = (v: unknown): string | undefined => (typeof v === 'string' && v.trim() ? v : undefined);
const n = (v: unknown): number | undefined => (typeof v === 'number' && Number.isFinite(v) ? v : undefined);
const arr = (v: unknown): Doc[] => (Array.isArray(v) ? v.filter((x) => x && typeof x === 'object') : []);
const obj = (v: unknown): Doc | null => (v && typeof v === 'object' && !Array.isArray(v) ? (v as Doc) : null);

/** Gộp từng field: field CMS rỗng → giữ giá trị mặc định. */
function mergeStrings<T extends Record<string, unknown>>(def: T, doc: Doc | null, keys: (keyof T & string)[]): T {
  const out: Record<string, unknown> = { ...def };
  if (!doc) return out as T;
  for (const k of keys) {
    const v = s(doc[k]);
    if (v !== undefined) out[k] = v;
  }
  return out as T;
}

const SERVER_URL = (process.env.NEXT_PUBLIC_SERVER_URL || '').replace(/\/$/, '');

/** URL ảnh từ một media doc (ưu tiên cỡ "card"). URL cùng origin với server được rút gọn thành đường dẫn tương đối. */
export function mediaUrl(media: unknown, size: 'card' | 'thumbnail' | 'large' = 'card'): string {
  const m = obj(media);
  if (!m) return '';
  const url = s(m.sizes?.[size]?.url) || s(m.url) || '';
  if (SERVER_URL && url.startsWith(SERVER_URL + '/')) return url.slice(SERVER_URL.length);
  // File do chính Payload phục vụ (/api/media/file/...) → luôn dùng đường dẫn tương đối,
  // để next/image tối ưu được ở mọi cổng/miền (không cần remotePatterns).
  const local = url.match(/^https?:\/\/[^/]+(\/api\/media\/.+)$/);
  if (local) return local[1];
  return url;
}
export const mediaAlt = (media: unknown) => s(obj(media)?.alt) || '';
/** Tiêu điểm ảnh (Payload focalX/focalY, 0–100) → giá trị object-position; mặc định giữa → không trả về. */
export function mediaFocal(media: unknown): string | undefined {
  const m = obj(media);
  const x = n(m?.focalX);
  const y = n(m?.focalY);
  if (x === undefined || y === undefined || (x === 50 && y === 50)) return undefined;
  return `${Math.round(x)}% ${Math.round(y)}%`;
}

const linkOf = (g: unknown, def: LinkData | null): LinkData | null => {
  const d = obj(g);
  const label = s(d?.label);
  const href = s(d?.href);
  if (!label && !href) return def;
  return { label: label || def?.label || '', href: href || def?.href || '#', ...(d?.newTab ? { newTab: true } : {}) };
};

const STATUS: Record<string, Status> = STATUS_LABEL;

/**
 * Giá hiển thị trên thẻ: giá đang bán (khuyến mãi nếu có) + giá gốc bị gạch.
 * Sản phẩm không có giá nhưng biến thể có giá → lấy giá thấp nhất của biến thể ("Giá từ").
 */
function productPrice(p: Doc): { price?: string; oldPrice?: string; priceFrom?: boolean; discount?: number } {
  const base = priceParts(p.price, p.salePrice);
  const variantNows = arr(p.variants)
    .map((v) => priceParts(v.price, v.salePrice).now)
    .filter((v): v is number => v !== undefined);
  if (base.now === undefined && variantNows.length) {
    const min = Math.min(...variantNows);
    return { price: vnd(min), priceFrom: new Set(variantNows).size > 1 };
  }
  if (base.now === undefined) return {};
  const priceFrom = variantNows.some((v) => v < base.now!);
  return {
    price: vnd(priceFrom ? Math.min(base.now, ...variantNows) : base.now),
    ...(base.was !== undefined && !priceFrom ? { oldPrice: vnd(base.was) } : {}),
    ...(!priceFrom && discountPct(base.now, base.was) ? { discount: discountPct(base.now, base.was) } : {}),
    ...(priceFrom ? { priceFrom } : {}),
  };
}
const productHref = (p: Doc) => (s(p.slug) ? `/san-pham/${p.slug}` : '/san-pham');

export function mapProductCard(p: Doc): CardProduct | null {
  const name = s(p.name);
  if (!name) return null;
  const availability = STATUS[p.availability as string] ? (p.availability as string) : 'in-stock';
  return {
    id: String(p.id),
    name,
    code: s(p.code) || '',
    material: s(p.material) || '',
    status: STATUS[availability],
    availability,
    // Chỉ dùng "Ảnh đại diện" admin đã chọn cho đúng sản phẩm này; trống → ô trống (không lấy ảnh khác thay).
    img: mediaUrl(p.featuredImage),
    alt: mediaAlt(p.featuredImage) || name,
    ...(() => {
      const pos = mediaFocal(p.featuredImage);
      return pos ? { imgPos: pos } : {};
    })(),
    href: productHref(p),
    ...productPrice(p),
    // Chỉ khi truy vấn có chọn inStockAny; "Nhận đặt làm" không tính là hết hàng.
    ...(p.inStockAny === false && availability !== 'made-to-order' ? { soldOut: true } : {}),
    // Nhiều phiên bản (kích thước / màu / gỗ) → chọn ở trang chi tiết, không thêm giỏ từ danh sách (bug sheet STT 46).
    ...(arr(p.variants).length > 1 ? { hasOptions: true } : {}),
    ...(dimsText(p.lengthCm, p.widthCm, p.heightCm) ? { dims: dimsText(p.lengthCm, p.widthCm, p.heightCm) } : {}),
  };
}

function mapHeroPick(p: Doc): HeroPick | null {
  const c = mapProductCard(p);
  if (!c) return null;
  return { name: c.name, code: c.code, img: c.img, alt: c.alt || c.name, href: c.href, ...(c.price ? { price: c.price } : {}) };
}

/** Chỉ giữ các quan hệ đã được populate (object), bỏ id trần / doc không đọc được. */
const populated = (v: unknown): Doc[] => arr(v);

// ---------------------------------------------------------------------------
// Site settings / navigation / footer
// ---------------------------------------------------------------------------

export type SiteData = { site: Site; hours: Hours; hoursText: string };

export function mapSiteSettings(doc: Doc | null): SiteData {
  const site = mergeStrings(SITE, doc, [
    'name', 'company', 'taxId', 'promo', 'phone', 'phoneDisplay', 'email', 'emailAlt', 'zalo', 'facebook', 'instagram', 'address', 'addressShort', 'maps',
  ]);
  site.geo = { lat: n(doc?.geo?.lat) ?? SITE.geo.lat, lng: n(doc?.geo?.lng) ?? SITE.geo.lng };
  // Link Google Maps luôn tính từ tên + địa chỉ (đúng địa điểm doanh nghiệp trên Google), xem src/lib/maps.ts.
  {
    const links = mapsLinks({ name: site.name, address: site.address, maps: s(doc?.maps) });
    site.maps = links.place;
    site.directions = links.directions;
    site.mapEmbed = links.embed;
  }
  site.moitLogo = mediaUrl(doc?.moitLogo, 'thumbnail') || '';
  site.moitUrl = /^https?:\/\//.test(s(doc?.moitUrl) ?? '') ? s(doc?.moitUrl)! : '';
  if (doc && !s(doc.phoneDisplay) && s(doc.phone)) site.phoneDisplay = doc.phone;

  const hours: Hours = { ...HOURS };
  for (const row of arr(doc?.openingHours)) {
    const d = Number(row.dayOfWeek);
    if (!Number.isInteger(d) || d < 0 || d > 6) continue;
    if (row.closed) hours[d] = null;
    else {
      const open = n(row.open);
      const close = n(row.close);
      if (open !== undefined && close !== undefined && close > open) hours[d] = { open, close };
    }
  }
  return { site, hours, hoursText: s(doc?.hoursText) || HOURS_TEXT };
}

export type NavigationData = { nav: NavItem[]; mega: MegaGroup[]; brands: BrandLink[] };

/**
 * roomImages = global "Ảnh loại phòng". Đọc được global → ảnh phòng lấy ở đó (để trống = ô trống).
 * Không đọc được (lỗi / chưa migrate) → dùng ảnh cũ trong Menu điều hướng.
 */
export function mapNavigation(doc: Doc | null, roomImages: Doc | null = null): NavigationData {
  const nav = arr(doc?.mainNav)
    .map((i) => ({ label: s(i.label), href: s(i.href) }))
    .filter((i): i is NavItem => !!i.label && !!i.href);

  const mega = arr(doc?.megaMenu)
    .map((g): MegaGroup | null => {
      const title = s(g.title);
      const href = s(g.href);
      if (!title || !href) return null;
      const items = arr(g.items)
        .map((it) => ({ label: s(it.label), href: s(it.href) }))
        .filter((it) => !!it.label)
        .map((it) => (it.href ? { label: it.label!, href: it.href } : it.label!));
      // Ảnh trống → để trống (không lấy ảnh khác thay). Menu / trang chủ / trang phòng dùng ảnh trong src/data/menu.ts.
      const field = roomImageField(href);
      const image = roomImages && field ? roomImages[field] : g.image;
      const img = mediaUrl(image, 'thumbnail');
      const imgCard = mediaUrl(image, 'card');
      const imgLarge = mediaUrl(image, 'large');
      return { title, href, img, imgCard, imgLarge, note: roomNote(href), items };
    })
    .filter((g): g is MegaGroup => !!g);

  // Có global trong CMS → dùng đúng danh sách admin đặt (để trống = ẩn). Chưa đọc được CMS → mặc định.
  const brands = !doc
    ? BRAND_LINKS
    : arr(doc.brandLinks)
        .map((b): BrandLink | null => {
          const label = s(b.label);
          const url = s(b.url);
          if (!label || !url || !/^https?:\/\//.test(url)) return null;
          const note = s(b.note);
          return { label, url, ...(note ? { note } : {}), newTab: b.newTab !== false };
        })
        .filter((b): b is BrandLink => !!b);

  return { nav: nav.length ? nav : NAV, mega: mega.length ? mega : MEGA, brands };
}

export function mapFooter(doc: Doc | null, site: Site = SITE, locale: Locale = 'vi'): FooterData {
  // Cột liên kết: dựng từ cấu hình menu (src/data/menu.ts) để footer luôn khớp menu (bug sheet STT 34); cột trong CMS không dùng nữa.
  const columns = footerColumns(locale);

  const social = arr(doc?.socialLinks)
    .map((l) => ({ platform: s(l.platform) || '', url: s(l.url) || '', label: s(l.label) || `${s(l.platform) || ''} ${site.name}`.trim() }))
    .filter((l) => l.platform && l.url);

  return {
    about: s(doc?.about) || FOOTER_ABOUT,
    columns,
    copyright: s(doc?.copyright) || null,
    social: social.length ? social : defaultSocial(site),
  };
}

// ---------------------------------------------------------------------------
// Homepage blocks
// ---------------------------------------------------------------------------

const BTN_CLASS: Record<string, string> = { primary: 'btn btn-primary btn-square', outline: 'btn btn-ghost btn-square', text: 'btn-text' };

function mapHero(b: Doc, site: Site): HeroData {
  const base = mergeStrings(HERO_DEFAULT, b, ['kicker', 'heading', 'subheading', 'picksHeading']);

  const slides = [
    ...(b.backgroundImage ? [{ image: b.backgroundImage, alt: '' }] : []),
    ...arr(b.slides),
  ]
    .map((sl) => ({ src: mediaUrl(sl.image, 'large'), alt: s(sl.alt) || mediaAlt(sl.image) || base.heading.replace(/\*/g, '') }))
    .filter((sl) => sl.src);

  const buttons = arr(b.buttons)
    .map((btn): HeroButton | null => {
      const label = s(btn.label);
      if (!label) return null;
      const className = BTN_CLASS[btn.style as string] || BTN_CLASS.primary;
      switch (btn.action) {
        case 'booking':
          return { kind: 'booking', label, className };
        case 'phone':
          return { kind: 'link', label, href: `tel:${site.phone}`, className };
        case 'zalo':
          return { kind: 'link', label, href: site.zalo, className, external: true };
        default: {
          const href = s(btn.href);
          if (!href) return null;
          return { kind: 'link', label, href, className, external: /^https?:\/\//.test(href) };
        }
      }
    })
    .filter((x): x is HeroButton => !!x)
    // Hero chỉ 1 nút "Khám phá bộ sưu tập" (bug sheet STT 57): giữ nút đầu tiên admin xếp, bỏ các nút sau (vd. "Đặt lịch xem showroom").
    .slice(0, 1);

  const picks = populated(b.picks).map(mapHeroPick).filter((x): x is HeroPick => !!x);

  return {
    ...base,
    slides: slides.length ? slides : HERO_DEFAULT.slides,
    buttons: buttons.length ? buttons : HERO_DEFAULT.buttons,
    // Không có sản phẩm admin chọn → không hiện (không tự lấy sản phẩm mẫu).
    picks,
  };
}

function mapCollectionItem(it: Doc | null, def: CollectionItem | undefined): CollectionItem | null {
  if (!it) return def ?? null;
  const col = it.source !== 'manual' ? obj(it.collection) : null;
  const name = s(it.title) || s(col?.title);
  if (!name) return def ?? null;
  const image = it.image || col?.coverImage;
  return {
    name,
    kicker: s(it.kicker) || s(col?.kicker) || '',
    img: mediaUrl(image),
    alt: s(it.alt) || mediaAlt(image) || name,
    href: s(it.href) || (s(col?.slug) ? `/bo-suu-tap/${col!.slug}` : def?.href || '#'),
    cutout: !!it.cutout,
    pos: s(it.imagePosition) || 'center',
  };
}

function mapCollections(b: Doc): CollectionsData {
  const base = mergeStrings(COLLECTIONS_DEFAULT, b, ['kicker', 'heading', 'intro', 'mainLinkLabel']);
  const small = arr(b.small)
    .map((it, i) => mapCollectionItem(it, COLLECTIONS_DEFAULT.small[i]))
    .filter((x): x is CollectionItem => !!x);
  return {
    ...base,
    anchor: s(b.anchor) || COLLECTIONS_DEFAULT.anchor,
    main: mapCollectionItem(obj(b.main), COLLECTIONS_DEFAULT.main)!,
    small: small.length ? small : COLLECTIONS_DEFAULT.small,
  };
}

function mapStyles(b: Doc): StylesData {
  const base = mergeStrings(STYLES_DEFAULT, b, ['kicker', 'heading', 'intro']);
  const items = arr(b.items)
    .map((it) => {
      const name = s(it.name);
      if (!name) return null;
      const def = STYLES_DEFAULT.items.find((d) => d.name === name);
      return {
        name,
        desc: s(it.desc) || def?.desc || '',
        img: mediaUrl(it.image),
        alt: s(it.alt) || mediaAlt(it.image) || def?.alt || name,
        href: s(it.href) || styleHref(name),
      };
    })
    .filter((x): x is StylesData['items'][number] => !!x);
  return { ...base, items: items.length ? items : STYLES_DEFAULT.items };
}

function mapSpaces(b: Doc): SpacesData {
  const base = mergeStrings(SPACES_DEFAULT, b, ['kicker', 'heading']);
  const items = arr(b.items)
    .map((it) => {
      const cat = obj(it.category);
      const name = s(it.name) || s(cat?.title);
      if (!name) return null;
      const def = SPACES_DEFAULT.items.find((d) => d.name === name);
      const image = it.image || cat?.image;
      return {
        name,
        href: s(it.href) || (s(cat?.slug) ? `/${cat!.slug}` : def?.href || '#'),
        img: mediaUrl(image),
        alt: s(it.alt) || mediaAlt(image) || def?.alt || name,
        cutout: !!it.cutout,
      };
    })
    .filter((x): x is SpacesData['items'][number] => !!x);
  return { ...base, viewAll: linkOf(b.viewAll, SPACES_DEFAULT.viewAll), items: items.length ? items : SPACES_DEFAULT.items };
}

function mapFeaturedProducts(b: Doc): FeaturedProductsData {
  const heading = s(b.heading) || FEATURED_PRODUCTS_DEFAULT.heading;
  const tabs = arr(b.tabs)
    .map((t, i) => ({
      id: `tab-${i}`,
      label: s(t.label) || '',
      items: populated(t.products).map(mapProductCard).filter((x): x is ProductCard => !!x),
    }))
    .filter((t) => t.label && t.items.length);
  const source = b.source === 'new' ? 'new' : 'manual';
  return { heading, viewAll: linkOf(b.viewAll, FEATURED_PRODUCTS_DEFAULT.viewAll), tabs: tabs.length ? tabs : FEATURED_PRODUCTS_DEFAULT.tabs, source };
}

/**
 * Chuyên mục bài viết hiển thị thống nhất với tên dùng toàn site (bug sheet STT 49): "Không gian thờ" → "Phòng thờ".
 * Dữ liệu trong CMS giữ nguyên; đổi hẳn tên trong CMS thì bỏ dòng tương ứng ở đây.
 */
const POST_CAT_ALIAS: Record<string, string> = { 'Không gian thờ': 'Phòng thờ' };

export function mapPost(p: Doc) {
  const title = s(p.title);
  if (!title) return null;
  const cat = s(p.category) || '';
  return {
    cat: POST_CAT_ALIAS[cat] ?? cat,
    title,
    desc: s(p.excerpt) || '',
    img: mediaUrl(p.coverImage),
    alt: mediaAlt(p.coverImage) || title,
    href: s(p.slug) ? `/cam-hung/${p.slug}` : '/cam-hung',
    cutout: !!p.coverCutout,
    date: s(p.publishedAt) || '',
    /** Số sản phẩm gắn trong bài ("Sản phẩm liên quan" của bài viết). */
    products: Array.isArray(p.relatedProducts) ? p.relatedProducts.length : 0,
  };
}

function mapJournal(b: Doc, latest: Doc[]): JournalData {
  const base = mergeStrings(JOURNAL_DEFAULT, b, ['kicker', 'heading']);
  const chosen = populated(b.posts);
  const posts = (chosen.length ? chosen : latest).map(mapPost).filter((x): x is NonNullable<ReturnType<typeof mapPost>> => !!x);
  const viewAll = linkOf(b.viewAll, JOURNAL_DEFAULT.viewAll);
  if (!posts.length) return { ...base, viewAll, main: JOURNAL_DEFAULT.main, side: JOURNAL_DEFAULT.side };
  const [first, ...rest] = posts;
  const main: JournalMain = { cat: first.cat, title: first.title, desc: first.desc, img: first.img, alt: first.alt, href: first.href };
  const side: JournalSide[] = rest.map((p) => ({ cat: p.cat, title: p.title, img: p.img, alt: p.alt, href: p.href, cutout: p.cutout }));
  return { ...base, viewAll, main, side };
}

function mapBrandStory(b: Doc): BrandStoryData {
  const base = mergeStrings(BRAND_STORY_DEFAULT, b, ['kicker', 'heading', 'text']);
  const facts = arr(b.facts)
    .map((f) => ({ value: s(f.value) || '', label: s(f.label) || '' }))
    .filter((f) => f.value);
  return {
    ...base,
    img: mediaUrl(b.image, 'large'),
    alt: s(b.alt) || mediaAlt(b.image) || BRAND_STORY_DEFAULT.alt,
    facts: facts.length ? facts : BRAND_STORY_DEFAULT.facts,
    link: linkOf(b.link, BRAND_STORY_DEFAULT.link)!,
  };
}

/**
 * Homepage global → danh sách section theo đúng thứ tự khối trong CMS.
 * Không có khối nào (CMS trống / lỗi) → thứ tự & nội dung mặc định. Khối không hỗ trợ bị bỏ qua.
 */
export function mapHomepage(doc: Doc | null, opts: { site?: Site; latestPosts?: Doc[] } = {}): HomeSection[] {
  const site = opts.site ?? SITE;
  const blocks = arr(doc?.layout);
  if (!blocks.length) return HOME_SECTIONS_DEFAULT;
  const sections: HomeSection[] = [];
  for (const b of blocks) {
    try {
      switch (b.blockType) {
        case 'hero': sections.push({ type: 'hero', data: mapHero(b, site) }); break;
        case 'featuredCollections': sections.push({ type: 'featuredCollections', data: mapCollections(b) }); break;
        case 'styles': sections.push({ type: 'styles', data: mapStyles(b) }); break;
        case 'spaces': sections.push({ type: 'spaces', data: mapSpaces(b) }); break;
        case 'featuredProducts': sections.push({ type: 'featuredProducts', data: mapFeaturedProducts(b) }); break;
        case 'journal': sections.push({ type: 'journal', data: mapJournal(b, opts.latestPosts ?? []) }); break;
        case 'brandStory': sections.push({ type: 'brandStory', data: mapBrandStory(b) }); break;
        default: break; // khối chưa có component (banner, cta, richText…) → bỏ qua
      }
    } catch (err) {
      warn(`map block ${b.blockType}`, err);
    }
  }
  return sections.length ? sections : HOME_SECTIONS_DEFAULT;
}

// ---------------------------------------------------------------------------
// Tiện ích gộp sẵn cho layout / page
// ---------------------------------------------------------------------------

export const getSiteData = cache(async (locale: Locale = 'vi'): Promise<SiteData> => mapSiteSettings(await getSiteSettings(locale)));

// Nhãn menu mặc định khi admin chưa nhập bản tiếng Anh (Payload trả về nhãn tiếng Việt do fallbackLocale).
const NAV_EN: Record<string, string> = {
  'Sản phẩm': 'Products', 'Bộ sưu tập': 'Collections', 'Phong cách': 'Styles', 'Không gian': 'Spaces',
  'Cảm hứng': 'Inspiration', 'Về chúng tôi': 'About us', 'Liên hệ': 'Contact', 'Phòng khách': 'Living room',
  'Phòng ăn': 'Dining room', 'Phòng ngủ': 'Bedroom', 'Phòng làm việc': 'Home office', 'Tủ sơn màu & bàn thờ': 'Painted cabinets & altars',
  'Phụ kiện trang trí': 'Decor & accessories', 'Phụ kiện': 'Decor', 'Phòng thờ': 'Altar room', 'Thờ cúng': 'Altar',
  ...Object.fromEntries([...PRODUCT_GROUPS, ...PRODUCT_GROUPS.flatMap((g) => g.items)].map((c) => [c.title, c.en])),
};
const navEn = (label: string) => NAV_EN[label] ?? label;
export const getNavigationData = cache(async (locale: Locale = 'vi'): Promise<NavigationData> => {
  const [nav, rooms] = await Promise.all([getNavigation(locale), getRoomImages(locale)]);
  const data = mapNavigation(nav, rooms);
  if (locale !== 'en') return data;
  return {
    nav: data.nav.map((i) => ({ ...i, label: navEn(i.label) })),
    mega: data.mega.map((g) => ({ ...g, title: navEn(g.title), note: roomNote(g.href, 'en'), items: g.items.map((it) => (typeof it === 'string' ? navEn(it) : { ...it, label: navEn(it.label) })) })),
    brands: data.brands,
  };
});

export const getFooterData = cache(async (locale: Locale = 'vi'): Promise<FooterData> => {
  const [{ site }, doc] = await Promise.all([getSiteData(locale), getFooter(locale)]);
  return mapFooter(doc, site, locale);
});

export async function getHomeSections({ draft = false, locale = 'vi' }: { draft?: boolean; locale?: Locale } = {}): Promise<HomeSection[]> {
  const [{ site }, doc] = await Promise.all([getSiteData(locale), getHomepage({ draft, locale })]);
  const needsLatest = arr(doc?.layout).some((b) => b.blockType === 'journal' && !populated(b.posts).length);
  const latestPosts = needsLatest ? await getLatestPosts(3, draft, locale) : [];
  return mapHomepage(doc, { site, latestPosts });
}

// Tiện ích dùng lại cho src/lib/catalog.ts
export { s as str, n as num, arr, obj, warn };
