import { describe, expect, it } from 'vitest';
import { legacyRedirect, localeAlternates, localizePath, parsePublicPath, resolvePublicPath, switchLocalePath } from './routing';

describe('localizePath', () => {
  it('giữ nguyên URL tiếng Việt', () => {
    expect(localizePath('/san-pham/ban-an-c852', 'vi')).toBe('/san-pham/ban-an-c852');
    expect(localizePath('/', 'vi')).toBe('/');
  });

  it('thêm /en và dịch đoạn đầu cho tiếng Anh, giữ slug + query + hash', () => {
    expect(localizePath('/', 'en')).toBe('/en');
    expect(localizePath('/san-pham', 'en')).toBe('/en/products');
    expect(localizePath('/san-pham/ban-an-c852', 'en')).toBe('/en/products/ban-an-c852');
    expect(localizePath('/phong-khach/ban-cafe?sort=price-asc#top', 'en')).toBe('/en/living-room/ban-cafe?sort=price-asc#top');
    expect(localizePath('/yeu-thich', 'en')).toBe('/en/wishlist');
    expect(localizePath('/#bo-suu-tap', 'en')).toBe('/en#bo-suu-tap');
  });

  it('đoạn không có trong bảng dịch (trang CMS) giữ nguyên slug', () => {
    expect(localizePath('/gioi-thieu-xuong', 'en')).toBe('/en/gioi-thieu-xuong');
  });

  it('không đụng link ngoài / đã là tiếng Anh', () => {
    expect(localizePath('https://zalo.me/1', 'en')).toBe('https://zalo.me/1');
    expect(localizePath('tel:0902', 'en')).toBe('tel:0902');
    expect(localizePath('//cdn.x/y', 'en')).toBe('//cdn.x/y');
    expect(localizePath('/en/products', 'en')).toBe('/en/products');
  });
});

describe('resolvePublicPath (middleware)', () => {
  it('bí danh /wishlist → /yeu-thich; /en/wishlist giữ nguyên', () => {
    expect(resolvePublicPath('/wishlist')).toEqual({ kind: 'redirect', to: '/yeu-thich' });
    expect(resolvePublicPath('/en/wishlist')).toEqual({ kind: 'rewrite', locale: 'en', internal: '/en/yeu-thich', viPath: '/yeu-thich' });
  });
  it('URL tiếng Việt → rewrite /vi/...', () => {
    expect(resolvePublicPath('/')).toEqual({ kind: 'rewrite', locale: 'vi', internal: '/vi', viPath: '/' });
    expect(resolvePublicPath('/san-pham/x')).toEqual({ kind: 'rewrite', locale: 'vi', internal: '/vi/san-pham/x', viPath: '/san-pham/x' });
  });

  it('URL tiếng Anh → rewrite về đường dẫn tiếng Việt nội bộ', () => {
    expect(resolvePublicPath('/en')).toEqual({ kind: 'rewrite', locale: 'en', internal: '/en', viPath: '/' });
    expect(resolvePublicPath('/en/products/x')).toEqual({ kind: 'rewrite', locale: 'en', internal: '/en/san-pham/x', viPath: '/san-pham/x' });
    expect(resolvePublicPath('/en/wishlist/')).toEqual({ kind: 'rewrite', locale: 'en', internal: '/en/yeu-thich', viPath: '/yeu-thich' });
  });

  it('chuyển hướng URL trùng lặp về URL chuẩn', () => {
    expect(resolvePublicPath('/vi')).toEqual({ kind: 'redirect', to: '/' });
    expect(resolvePublicPath('/vi/san-pham/x')).toEqual({ kind: 'redirect', to: '/san-pham/x' });
    expect(resolvePublicPath('/en/san-pham/x')).toEqual({ kind: 'redirect', to: '/en/products/x' });
  });
});

describe('chuyển ngôn ngữ giữ đúng trang', () => {
  it('vi ↔ en', () => {
    expect(switchLocalePath('/phong-ngu/giuong-go?page=2', 'en')).toBe('/en/bedroom/giuong-go?page=2');
    expect(switchLocalePath('/en/bedroom/giuong-go?page=2', 'vi')).toBe('/phong-ngu/giuong-go?page=2');
    expect(switchLocalePath('/en', 'vi')).toBe('/');
    expect(switchLocalePath('/', 'en')).toBe('/en');
    expect(switchLocalePath('/en/wishlist', 'en')).toBe('/en/wishlist');
  });

  it('parsePublicPath', () => {
    expect(parsePublicPath('/en/products/x')).toEqual({ locale: 'en', viPath: '/san-pham/x' });
    expect(parsePublicPath('/vi/lien-he')).toEqual({ locale: 'vi', viPath: '/lien-he' });
  });
});

describe('localeAlternates (SEO)', () => {
  it('canonical theo locale + hreflang vi/en/x-default', () => {
    expect(localeAlternates('/san-pham/x', 'en')).toEqual({
      canonical: '/en/products/x',
      languages: { vi: '/san-pham/x', en: '/en/products/x', 'x-default': '/san-pham/x' },
    });
    expect(localeAlternates('/', 'vi').canonical).toBe('/');
  });
});

describe('legacyRedirect (CR danh mục 12/2026)', () => {
  it('chuyển danh mục con theo phòng cũ sang /danh-muc', () => {
    expect(legacyRedirect('/phong-an/ban-an')).toBe('/danh-muc/ban-an');
    expect(legacyRedirect('/phong-khach/ban-cafe')).toBe('/danh-muc/ban-tra-ban-cafe');
    expect(legacyRedirect('/phu-kien/den-gom')).toBe('/danh-muc/den');
    expect(legacyRedirect('/danh-muc/giuong-tu-dau-giuong')).toBe('/san-pham?cat=giuong,tu-dau-giuong-tu-hoc-keo');
    expect(legacyRedirect('/danh-muc/tu-ke')).toBe('/san-pham?cat=tu,ke,tu-son-mau');
    expect(legacyRedirect('/danh-muc/sofa-ghe')).toBe('/san-pham?cat=sofa,ghe');
    expect(legacyRedirect('/ban-tho')).toBe('/danh-muc/ban-tho-dung');
    expect(legacyRedirect('/danh-muc/tu-tho')).toBe('/danh-muc/ban-tho-dung');
    expect(legacyRedirect('/danh-muc/ban-tho')).toBe('/danh-muc/ban-tho-dung');
    expect(legacyRedirect('/tu-son-mau/tu-son-mau-tu-son-mau')).toBe('/danh-muc/tu-son-mau');
  });
  it('chuyển trang phòng đã bỏ, giữ nguyên trang phòng còn dùng', () => {
    expect(legacyRedirect('/phong-tho')).toBe('/decor');
    expect(localizePath('/decor', 'en')).toBe('/en/decor');
    expect(legacyRedirect('/phu-kien')).toBe('/danh-muc/den-trang-tri');
    expect(legacyRedirect('/tu-son-mau')).toBe('/danh-muc/tu-son-mau');
    expect(legacyRedirect('/phong-an')).toBeNull();
    expect(legacyRedirect('/san-pham/ban-an-c852')).toBeNull();
    expect(legacyRedirect('/danh-muc/ban-an')).toBeNull();
  });
  it('trang tổng Phong cách / Không gian → Bộ sưu tập / Sản phẩm, giữ trang con', () => {
    expect(legacyRedirect('/phong-cach')).toBe('/thuong-hieu');
    expect(legacyRedirect('/khong-gian')).toBe('/san-pham');
    expect(legacyRedirect('/phong-cach/duong-dai')).toBe('/thuong-hieu/duong-dai');
    expect(legacyRedirect('/phong-cach/dong-duong')).toBeNull();
  });
  it('Bộ sưu tập đổi đường dẫn thành Thương hiệu, link cũ cả hai ngôn ngữ vẫn chạy', () => {
    expect(legacyRedirect('/bo-suu-tap')).toBe('/thuong-hieu');
    expect(legacyRedirect('/bo-suu-tap/men-goi-nhung')).toBe('/thuong-hieu/men-goi-nhung');
    expect(legacyRedirect('/thuong-hieu/men-goi-nhung')).toBeNull();
    expect(localizePath('/thuong-hieu/men-goi-nhung', 'en')).toBe('/en/brands/men-goi-nhung');
    expect(resolvePublicPath('/en/collections/men-goi-nhung')).toMatchObject({ kind: 'rewrite', viPath: '/bo-suu-tap/men-goi-nhung' });
    expect(resolvePublicPath('/en/brands/men-goi-nhung')).toMatchObject({ kind: 'rewrite', internal: '/en/thuong-hieu/men-goi-nhung' });
  });
});
