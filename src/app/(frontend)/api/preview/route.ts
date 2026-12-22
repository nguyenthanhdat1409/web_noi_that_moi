import { draftMode } from 'next/headers';
import { redirect } from 'next/navigation';
import { getPayload } from 'payload';
import config from '@payload-config';
import { localizePath } from '@/lib/i18n/routing';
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
  (await draftMode()).enable();
  redirect(searchParams.get('locale') === 'en' ? localizePath(path, 'en') : path);
}
