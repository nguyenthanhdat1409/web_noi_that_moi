import { cookies, draftMode } from 'next/headers';
import { redirect } from 'next/navigation';
import { PREVIEW_COOKIE, PREVIEW_PARAM } from '@/lib/draftPreviewScope';

export async function GET(req: Request) {
  (await draftMode()).disable();
  (await cookies()).delete(PREVIEW_COOKIE);
  const url = new URL(req.url);
  const path = url.searchParams.get('path') || '/';
  if (!path.startsWith('/') || path.startsWith('//') || /[\\\r\n\t]/.test(path)) redirect('/');
  const target = new URL(path, url);
  if (target.origin !== url.origin || target.pathname.startsWith('//')) redirect('/');
  target.searchParams.delete(PREVIEW_PARAM);
  redirect(target.pathname + target.search + target.hash);
}
