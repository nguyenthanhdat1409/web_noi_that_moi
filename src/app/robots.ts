import type { MetadataRoute } from 'next';
import { SITE } from '@/data/site';

// Trang giỏ hàng / thanh toán / tìm kiếm / yêu thích (cả bản /en) không cần lập chỉ mục.
const PRIVATE = ['/gio-hang', '/thanh-toan', '/dat-hang-thanh-cong', '/tim-kiem', '/yeu-thich', '/wiki'];
const PRIVATE_EN = ['/en/cart', '/en/checkout', '/en/order-success', '/en/search', '/en/wishlist'];

export default function robots(): MetadataRoute.Robots {
  return { rules: [{ userAgent: '*', allow: '/', disallow: ['/api/', '/admin', ...PRIVATE, ...PRIVATE_EN] }], sitemap: `${SITE.url}/sitemap.xml` };
}
