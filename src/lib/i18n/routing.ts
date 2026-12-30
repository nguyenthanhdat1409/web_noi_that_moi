// Định tuyến theo ngôn ngữ (thuần, không phụ thuộc Next): dùng chung cho middleware, link, SEO và test.
//
// - Tiếng Việt: giữ NGUYÊN URL hiện tại, không tiền tố (/san-pham/ban-an-c852).
// - Tiếng Anh: tiền tố /en và dịch đoạn đường dẫn ĐẦU TIÊN (/en/products/ban-an-c852).
//   Slug sản phẩm / danh mục con / bài viết giữ nguyên (lấy từ CMS, dùng chung hai ngôn ngữ).
// - Bên trong app, mọi trang nằm dưới app/(frontend)/[lang]/<đường dẫn tiếng Việt>;
//   middleware rewrite URL công khai → đường dẫn nội bộ đó.
import { categoryPath, legacySubPath } from '@/data/catalog';
import { DEFAULT_LOCALE, type Locale } from './config';

/** Đoạn đầu tiên của đường dẫn: tiếng Việt → tiếng Anh. */
export const SEGMENTS_VI_TO_EN: Readonly<Record<string, string>> = {
  'san-pham': 'products',
  'phong-khach': 'living-room',
  'phong-an': 'dining-room',
  'phong-ngu': 'bedroom',
  'phong-lam-viec': 'home-office',
  decor: 'decor',
  'phong-tho': 'altar-room', // đường dẫn cũ → /decor (LEGACY_PAGES)
  'danh-muc': 'category',
  'tu-son-mau': 'painted-cabinets',
  'phu-kien': 'accessories',
  'cam-hung': 'inspiration',
  'phong-cach': 'styles',
  'khong-gian': 'spaces',
  've-chung-toi': 'about',
  'lien-he': 'contact',
  'chinh-sach': 'policies',
  'gio-hang': 'cart',
  'tra-cuu-don-hang': 'order-tracking',
  'thanh-toan': 'checkout',
  'dat-hang-thanh-cong': 'order-success',
  'yeu-thich': 'wishlist',
  'tim-kiem': 'search',
  'thuong-hieu': 'brands',
  'bo-suu-tap': 'collections', // đường dẫn cũ → /thuong-hieu (legacyRedirect)
};

export const SEGMENTS_EN_TO_VI: Readonly<Record<string, string>> = Object.fromEntries(
  Object.entries(SEGMENTS_VI_TO_EN).map(([vi, en]) => [en, vi]),
);

/** Bí danh không tiền tố → đoạn đầu tiếng Việt (chuyển hướng 308). */
export const VI_ALIASES: Readonly<Record<string, string>> = {
  wishlist: 'yeu-thich',
};

/** Tách "/a/b?x=1#y" → ["/a/b", "?x=1#y"]. */
function splitSuffix(href: string): [string, string] {
  const i = href.search(/[?#]/);
  return i < 0 ? [href, ''] : [href.slice(0, i), href.slice(i)];
}

const isInternal = (href: string) => href.startsWith('/') && !href.startsWith('//');

/** Chuẩn hoá đường dẫn: bỏ "/" cuối (trừ "/"). */
const trimSlash = (p: string) => (p.length > 1 && p.endsWith('/') ? p.slice(0, -1) : p);

/**
 * Đường dẫn tiếng Việt (canonical, không tiền tố) → URL công khai theo ngôn ngữ.
 * Link ngoài (https:, tel:, mailto:, #...) giữ nguyên.
 *   localizePath('/san-pham/x?sort=new', 'en') → '/en/products/x?sort=new'
 */
export function localizePath(href: string, locale: Locale): string {
  if (!isInternal(href) || locale === DEFAULT_LOCALE) return href;
  const [path, suffix] = splitSuffix(href);
  // Đã là đường dẫn tiếng Anh → giữ nguyên.
  if (path === '/en' || path.startsWith('/en/')) return href;
  const parts = trimSlash(path).split('/').filter(Boolean);
  if (!parts.length) return `/en${suffix.startsWith('#') || suffix.startsWith('?') ? suffix : ''}`;
  parts[0] = SEGMENTS_VI_TO_EN[parts[0]] ?? parts[0];
  return `/en/${parts.join('/')}${suffix}`;
}

/** Trang phòng cũ có danh mục con (trước CR danh mục 12/2026): /phong-an/ban-an → /danh-muc/ban-an. */
const LEGACY_ROOMS = new Set(['phong-khach', 'phong-an', 'phong-ngu', 'phong-lam-viec', 'tu-son-mau', 'phu-kien']);
const LEGACY_PAGES: Readonly<Record<string, string>> = {
  '/tu-son-mau': categoryPath('tu-son-mau'),
  '/phong-tho': '/decor',
  '/phu-kien': categoryPath('den-trang-tri'),
  // Bỏ khỏi menu (CR menu 5 mục): trang tổng Phong cách → Bộ sưu tập; trang tổng Không gian → tất cả sản phẩm.
  // Trang phong cách viết cứng trước đây → bộ sưu tập cùng tên trong CMS.
  '/phong-cach/duong-dai': '/thuong-hieu/duong-dai',
  '/phong-cach/moc-mac': '/thuong-hieu/moc-mac',
  '/phong-cach/toi-gian': '/thuong-hieu/toi-gian',
  '/phong-cach': '/thuong-hieu',
  '/khong-gian': '/san-pham',
  // Link footer cũ (CMS) → trang danh mục (bug sheet STT 34).
  '/ban-tho': categoryPath('ban-tho-dung'),
  // Nhóm "Sofa & ghế" tách thành Sofa và Ghế → tất cả sản phẩm, lọc sẵn cả hai nhóm.
  // Nhóm "Tủ & kệ" tách thành Tủ, Kệ và Tủ sơn màu.
  '/danh-muc/tu-ke': '/san-pham?cat=tu,ke,tu-son-mau',
  // Tủ đầu giường chuyển từ nhóm Giường sang nhóm Tủ.
  '/danh-muc/giuong-tu-dau-giuong': '/san-pham?cat=giuong,tu-dau-giuong-tu-hoc-keo',
  '/danh-muc/sofa-ghe': '/san-pham?cat=sofa,ghe',
  // Bỏ nhóm "Bàn thờ" (bug sheet STT 142): bàn thờ và tủ thờ gom vào "Bàn thờ" trong nhóm Bàn.
  '/danh-muc/ban-tho': categoryPath('ban-tho-dung'),
  '/danh-muc/tu-tho': categoryPath('ban-tho-dung'),
  // Danh mục "Bàn bên" đổi slug ban-goc → ban-ben (bug sheet STT 39).
  '/danh-muc/ban-goc': categoryPath('ban-ben'),
};

/** Đường dẫn tiếng Việt cũ → đường dẫn mới (null = không đổi). */
export function legacyRedirect(viPath: string): string | null {
  if (LEGACY_PAGES[viPath]) return LEGACY_PAGES[viPath];
  const parts = viPath.split('/').filter(Boolean);
  // Trang Bộ sưu tập đổi đường dẫn thành Thương hiệu (12/2026), cả trang con.
  if (parts[0] === 'bo-suu-tap') return `/${['thuong-hieu', ...parts.slice(1)].join('/')}`;
  if (parts.length === 2 && LEGACY_ROOMS.has(parts[0])) {
    let sub = parts[1];
    try {
      sub = decodeURIComponent(sub);
    } catch {}
    return legacySubPath(sub.toLowerCase());
  }
  return null;
}

export type ResolvedPath =
  /** Phục vụ trang nội bộ `internal` (app/(frontend)/[lang]/...). */
  | { kind: 'rewrite'; locale: Locale; internal: string; viPath: string }
  /** Chuyển hướng vĩnh viễn (308) tới URL chuẩn. */
  | { kind: 'redirect'; to: string };

/**
 * URL công khai → trang nội bộ. Dùng trong middleware.
 *   '/'                    → rewrite '/vi'
 *   '/san-pham/x'          → rewrite '/vi/san-pham/x'
 *   '/en/products/x'       → rewrite '/en/san-pham/x'
 *   '/vi/san-pham/x'       → redirect '/san-pham/x'     (tránh trùng lặp nội dung)
 *   '/en/san-pham/x'       → redirect '/en/products/x'  (một URL chuẩn cho mỗi trang)
 */
export function resolvePublicPath(pathname: string): ResolvedPath {
  const path = trimSlash(pathname || '/');
  const parts = path.split('/').filter(Boolean);

  if (parts[0] === 'vi') {
    const rest = parts.slice(1);
    return { kind: 'redirect', to: rest.length ? `/${rest.join('/')}` : '/' };
  }

  // Đường dẫn ngắn dễ nhớ (không tiền tố) → URL tiếng Việt chuẩn, ví dụ /wishlist → /yeu-thich.
  if (parts.length && VI_ALIASES[parts[0]]) {
    return { kind: 'redirect', to: `/${[VI_ALIASES[parts[0]], ...parts.slice(1)].join('/')}` };
  }

  if (parts[0] === 'en') {
    const rest = parts.slice(1);
    if (!rest.length) return { kind: 'rewrite', locale: 'en', internal: '/en', viPath: '/' };
    const [first, ...tail] = rest;
    if (SEGMENTS_VI_TO_EN[first] && !SEGMENTS_EN_TO_VI[first]) {
      return { kind: 'redirect', to: `/en/${[SEGMENTS_VI_TO_EN[first], ...tail].join('/')}` };
    }
    const viFirst = SEGMENTS_EN_TO_VI[first] ?? first;
    const viPath = `/${[viFirst, ...tail].join('/')}`;
    return { kind: 'rewrite', locale: 'en', internal: `/en${viPath}`, viPath };
  }

  const viPath = parts.length ? `/${parts.join('/')}` : '/';
  return { kind: 'rewrite', locale: 'vi', internal: viPath === '/' ? '/vi' : `/vi${viPath}`, viPath };
}

/** Ngôn ngữ + đường dẫn tiếng Việt tương ứng của một URL công khai (dùng cho nút chuyển ngôn ngữ). */
export function parsePublicPath(pathname: string): { locale: Locale; viPath: string } {
  const r = resolvePublicPath(pathname);
  if (r.kind === 'rewrite') return { locale: r.locale, viPath: r.viPath };
  return parsePublicPath(r.to);
}

/** URL của cùng trang ở ngôn ngữ khác (giữ query + hash). */
export function switchLocalePath(href: string, target: Locale): string {
  const [path, suffix] = splitSuffix(href);
  const { viPath } = parsePublicPath(path);
  return localizePath(`${viPath}${suffix}`, target);
}

/**
 * alternates cho metadata: canonical theo ngôn ngữ hiện tại + hreflang vi / en / x-default.
 * `viPath` là đường dẫn tiếng Việt (không tiền tố) của trang.
 */
export function localeAlternates(viPath: string, locale: Locale) {
  const vi = localizePath(viPath, 'vi');
  const en = localizePath(viPath, 'en');
  return {
    canonical: locale === 'en' ? en : vi,
    languages: { vi, en, 'x-default': vi },
  };
}
