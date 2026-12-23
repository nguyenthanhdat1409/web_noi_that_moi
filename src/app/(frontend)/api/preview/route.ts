import { cookies, draftMode } from 'next/headers';
import { redirect } from 'next/navigation';
import { getPayload } from 'payload';
import config from '@payload-config';
import { localizePath } from '@/lib/i18n/routing';
import { BYPASS_COOKIE, PREVIEW_COOKIE, PREVIEW_PARAM, PREVIEW_SECONDS, previewScope } from '@/lib/draftPreviewScope';
import { validPreviewPath } from '@/lib/previewPath';
import { hasRole } from '@/payload/access';

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const path = searchParams.get('path') || '/';
  if (!validPreviewPath(path)) return new Response('Invalid path', { status: 400 });
  const payload = await getPayload({ config });
  const { user } = await payload.auth({ headers: req.headers });
  if (!user || user.collection !== 'users' || !hasRole(user, 'admin')) {
    return new Response('Vui lòng đăng nhập với quyền quản trị để xem bản nháp.', { status: user ? 403 : 401 });
  }
  const target = new URL(searchParams.get('locale') === 'en' ? localizePath(path, 'en') : path, req.url);
  if (target.pathname !== '/') target.pathname = target.pathname.replace(/\/$/, '');
  const deadline = String(Date.now() + PREVIEW_SECONDS * 1000);
  target.searchParams.set(PREVIEW_PARAM, deadline);

  const jar = await cookies();
  (await draftMode()).enable();
  // Next issues a session cookie. Give it the same hard limit as the scope
  // so even closing the preview tab cannot leave ISR bypassed indefinitely.
  const options = {
    path: '/', httpOnly: true, secure: target.protocol === 'https:',
    sameSite: 'lax' as const, maxAge: PREVIEW_SECONDS,
  };
  const bypass = jar.get(BYPASS_COOKIE);
  if (bypass) jar.set(BYPASS_COOKIE, bypass.value, options);
  jar.set(PREVIEW_COOKIE, previewScope(target.pathname, deadline), options);
  redirect(target.pathname + target.search);
}
