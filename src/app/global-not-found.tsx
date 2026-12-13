// Trang 404 cho mọi URL không khớp route nào. Cần vì app có 2 root layout
// ((frontend) và (payload)); thiếu file này Next dev có thể làm hỏng cache .next
// và báo "missing required error components".
import type { Metadata } from 'next';
import Link from 'next/link';
import { Be_Vietnam_Pro, Playfair_Display } from 'next/font/google';
import './(frontend)/globals.css';
import NotFoundView from '@/components/NotFoundView';
import { getDict } from '@/lib/i18n/dict';

const display = Playfair_Display({ subsets: ['latin', 'latin-ext', 'vietnamese'], weight: ['500', '600'], variable: '--font-display', display: 'swap' });
const body = Be_Vietnam_Pro({ subsets: ['latin', 'latin-ext', 'vietnamese'], weight: ['400', '500', '600'], variable: '--font-body', display: 'swap' });

export const metadata: Metadata = { title: "Không tìm thấy trang | Linh's Furniture", robots: { index: false } };

export default function GlobalNotFound() {
  return (
    <html lang="vi" className={`${display.variable} ${body.variable}`}>
      <body>
        <main id="main">
          <NotFoundView t={getDict('vi').notFound} Link={Link} searchAction="/tim-kiem" />
        </main>
      </body>
    </html>
  );
}
