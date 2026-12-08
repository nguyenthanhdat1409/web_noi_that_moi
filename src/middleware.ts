import { NextResponse, type NextRequest } from 'next/server';
import { LOCALE_COOKIE } from '@/lib/i18n/config';
import { legacyRedirect, localizePath, resolvePublicPath } from '@/lib/i18n/routing';

// ---------------------------------------------------------------------------
// 1) Admin: giao diện mặc định tiếng Việt.
// Payload chọn ngôn ngữ giao diện theo cookie "payload-lng", nếu chưa có thì theo Accept-Language của trình duyệt
// → máy cài tiếng Anh sẽ ra admin tiếng Anh. Ở đây: chưa có cookie thì đặt sẵn "vi".
// Người dùng đổi sang English trong "Tài khoản" thì Payload ghi đè cookie → lựa chọn được giữ.
// ---------------------------------------------------------------------------
const ADMIN_LANG_COOKIE = 'payload-lng';
const ADMIN_DEFAULT_LANG = 'vi';

function adminMiddleware(request: NextRequest) {
  if (request.cookies.has(ADMIN_LANG_COOKIE)) return NextResponse.next();
  // Gắn cookie vào chính request này để lần render đầu tiên đã là tiếng Việt.
  request.cookies.set(ADMIN_LANG_COOKIE, ADMIN_DEFAULT_LANG);
  const response = NextResponse.next({ request: { headers: request.headers } });
  response.cookies.set({ name: ADMIN_LANG_COOKIE, value: ADMIN_DEFAULT_LANG, path: '/', maxAge: 60 * 60 * 24 * 365, sameSite: 'lax' });
  return response;
}

// ---------------------------------------------------------------------------
// 2) Website: URL tiếng Việt giữ nguyên (không tiền tố), tiếng Anh dưới /en/... (xem src/lib/i18n/routing.ts).
// Không tự chuyển hướng theo ngôn ngữ trình duyệt. Chỉ trang chủ "/" đưa về "/en" khi khách ĐÃ CHỌN
// tiếng Anh bằng nút chuyển ngôn ngữ (cookie lf-locale=en); bot tìm kiếm không có cookie nên luôn thấy bản gốc.
// ---------------------------------------------------------------------------
export function middleware(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  if (pathname === '/admin' || pathname.startsWith('/admin/')) return adminMiddleware(request);

  if (pathname === '/' && request.cookies.get(LOCALE_COOKIE)?.value === 'en') {
    const url = request.nextUrl.clone();
    url.pathname = '/en';
    const res = NextResponse.redirect(url, 307);
    res.headers.set('Vary', 'Cookie');
    return res;
  }

  const resolved = resolvePublicPath(pathname);
  if (resolved.kind === 'redirect') {
    const url = request.nextUrl.clone();
    url.pathname = resolved.to;
    url.search = search;
    return NextResponse.redirect(url, 308);
  }
  // Link cũ (danh mục theo phòng, trang tổng Phong cách / Không gian – CR 12/2026) → URL mới, giữ ngôn ngữ. 301 vĩnh viễn.
  const moved = legacyRedirect(resolved.viPath);
  if (moved) {
    const url = request.nextUrl.clone();
    url.pathname = localizePath(moved, resolved.locale);
    url.search = search;
    return NextResponse.redirect(url, 301);
  }
  const url = request.nextUrl.clone();
  url.pathname = resolved.internal;
  return NextResponse.rewrite(url);
}

export const config = {
  // Bỏ qua API, file tĩnh, ảnh tối ưu của Next và mọi đường dẫn có phần mở rộng (sitemap.xml, robots.txt, ảnh…).
  matcher: ['/((?!api|_next|admin|.*\\..*).*)', '/admin', '/admin/:path*'],
};
