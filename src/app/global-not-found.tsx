// Trang 404 cho mọi URL không khớp route nào. Cần vì app có 2 root layout
// ((frontend) và (payload)); thiếu file này Next dev có thể làm hỏng cache .next
// và báo "missing required error components".
import type { Metadata } from 'next';
import Link from 'next/link';
import '@/app/fonts.css';
import './(frontend)/globals.css';
import NotFoundView from '@/components/NotFoundView';
import { getDict } from '@/lib/i18n/dict';

export const metadata: Metadata = { title: "Không tìm thấy trang | Linh's Furniture", robots: { index: false } };

export default function GlobalNotFound() {
  return (
    <html lang="vi">
      <body>
        <main id="main">
          <NotFoundView t={getDict('vi').notFound} Link={Link} searchAction="/tim-kiem" />
        </main>
      </body>
    </html>
  );
}
