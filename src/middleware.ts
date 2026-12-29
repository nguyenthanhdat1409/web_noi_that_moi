import { NextResponse, type NextRequest } from 'next/server';
import {
  BYPASS_COOKIE, PREVIEW_COOKIE, PREVIEW_HEADER, PREVIEW_PARAM, previewScope, validDeadline,
} from '@/lib/draftPreviewScope';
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
// Chỉ dùng lựa chọn tường minh của khách, không đoán theo trình duyệt.
export function middleware(request: NextRequest) {
  const { pathname, searchParams } = request.nextUrl;
  if (pathname === '/admin' || pathname.startsWith('/admin/')) return adminMiddleware(request);

  const deadline = searchParams.get(PREVIEW_PARAM);
  const scope = request.cookies.get(PREVIEW_COOKIE)?.value;
  const bypass = request.cookies.has(BYPASS_COOKIE);
  const active = bypass && deadline && validDeadline(deadline) && scope === previewScope(pathname, deadline);
  const stale = !active && (bypass || scope !== undefined);
  const prefetch = request.headers.has('next-router-prefetch') || request.headers.get('purpose') === 'prefetch';
  const override = active || stale || request.headers.has(PREVIEW_HEADER);
  if (override) {
    request.headers.delete(PREVIEW_HEADER);
    if (active) request.headers.set(PREVIEW_HEADER, deadline);
    else {
      // Do not pass the bypass to the public render, even on a speculative fetch.
      request.cookies.delete(BYPASS_COOKIE);
      request.cookies.delete(PREVIEW_COOKIE);
    }
  }

  const response = publicRoute(request, !!active, !!override);
  if (stale && !prefetch) {
    response.cookies.delete(BYPASS_COOKIE);
    response.cookies.delete(PREVIEW_COOKIE);
  }
  if (active || (stale && !prefetch)) response.headers.set('Cache-Control', 'private, no-store');
  return response;
}

function publicRoute(request: NextRequest, preview: boolean, override: boolean) {
  const { pathname, search } = request.nextUrl;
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
    const [path, query] = localizePath(moved, resolved.locale).split('?');
    url.pathname = path;
    url.search = query ? `?${query}${search ? `&${search.slice(1)}` : ''}` : search;
    return NextResponse.redirect(url, 301);
  }
  if (!preview && resolved.locale === 'vi' && request.cookies.get(LOCALE_COOKIE)?.value === 'en') {
    const url = request.nextUrl.clone();
    url.pathname = localizePath(resolved.viPath, 'en');
    const res = NextResponse.redirect(url, 307);
    res.headers.set('Vary', 'Cookie');
    res.headers.set('Cache-Control', 'private, no-store');
    return res;
  }
  const url = request.nextUrl.clone();
  url.pathname = resolved.internal;
  return NextResponse.rewrite(url, override ? { request: { headers: request.headers } } : undefined);
}

export const config = {
  // Bỏ qua API, file tĩnh, ảnh tối ưu của Next và mọi đường dẫn có phần mở rộng (sitemap.xml, robots.txt, ảnh…).
  matcher: ['/((?!api|_next|admin|.*\\..*).*)', '/admin', '/admin/:path*'],
};
