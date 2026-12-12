import { draftMode } from 'next/headers';
import { redirect } from 'next/navigation';
import { localizePath } from '@/lib/i18n/routing';

// Bật chế độ xem trước bản nháp từ admin: /api/preview?secret=...&path=/san-pham/abc[&locale=en]
// locale=en (đang sửa nội dung tiếng Anh trong admin) → mở bản tiếng Anh (/en/products/abc).
export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const secret = searchParams.get('secret');
  const path = searchParams.get('path') || '/';
  if (!process.env.PAYLOAD_PREVIEW_SECRET || secret !== process.env.PAYLOAD_PREVIEW_SECRET) {
    return new Response('Invalid preview secret', { status: 401 });
  }
  if (!path.startsWith('/') || path.startsWith('//') || path.includes('\\')) return new Response('Invalid path', { status: 400 });
  (await draftMode()).enable();
  redirect(searchParams.get('locale') === 'en' ? localizePath(path, 'en') : path);
}
