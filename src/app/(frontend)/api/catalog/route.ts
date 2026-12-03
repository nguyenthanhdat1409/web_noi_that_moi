import { NextResponse, type NextRequest } from 'next/server';
import { parseFilters } from '@/lib/catalog/filters';
import { getCardsByIds, searchProducts } from '@/lib/catalog/search';
import { asLocale } from '@/lib/i18n/config';

// Danh sách sản phẩm cho bộ lọc (client) và cho Yêu thích / Đã xem gần đây.
// KHÔNG đặt ở /api/products: đường dẫn đó là REST API của Payload (admin dùng để liệt kê, sửa nhanh,
// sửa hàng loạt, chọn sản phẩm trong đơn hàng / bộ sưu tập). Đặt trùng sẽ che mất API của Payload.
//   GET /api/catalog?locale=en&scope=phong-an&mat=go-soi&sort=price-asc&page=2&mode=only
//   GET /api/catalog?locale=vi&ids=12,5,9
// CDN cache ngắn (60 giây, giống ISR của trang) → nhiều khách cùng bộ lọc không truy vấn DB lặp lại.
const CACHE = 'public, s-maxage=60, stale-while-revalidate=300';

export async function GET(req: NextRequest) {
  const sp = req.nextUrl.searchParams;
  const locale = asLocale(sp.get('locale'));

  const ids = sp.get('ids');
  if (ids !== null) {
    const items = await getCardsByIds(ids.split(','), locale);
    if (!items) return NextResponse.json({ error: 'CMS_UNAVAILABLE' }, { status: 503 });
    return NextResponse.json({ items }, { headers: { 'Cache-Control': CACHE } });
  }

  const scope = sp.get('scope') || undefined;
  if (scope && !/^[a-z0-9-]{1,80}$/.test(scope)) return NextResponse.json({ error: 'BAD_SCOPE' }, { status: 400 });
  const res = await searchProducts({ filters: parseFilters(sp), locale, scope, mode: sp.get('mode') === 'only' ? 'only' : 'upto' });
  if (!res) return NextResponse.json({ error: 'CMS_UNAVAILABLE' }, { status: 503 });
  return NextResponse.json(res, { headers: { 'Cache-Control': CACHE } });
}
