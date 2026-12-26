import { describe, expect, it } from 'vitest';
import { PRODUCT_GROUPS, ROOM_SLUGS } from './catalog';
import { COLLECTION_MENU, MENU_BAR, PRODUCT_MENU, ROOM_MENU, footerColumns, staticMenu } from './menu';
import { visibleCollectionColumns } from '@/lib/menu';

describe('cấu hình menu header', () => {
  it('thanh menu đúng 5 mục, chỉ Cảm hứng là link thẳng', () => {
    expect(MENU_BAR.map((b) => b.label.vi)).toEqual(['Sản phẩm', 'Theo phòng', 'Bộ sưu tập', 'Cảm hứng', 'Về chúng tôi']);
    expect(MENU_BAR.filter((b) => !b.panel).map((b) => b.href)).toEqual(['/cam-hung']);
  });

  it('menu Sản phẩm: 5 cột, mọi link /danh-muc/<slug> là danh mục có thật (đúng cột cha)', () => {
    expect(PRODUCT_MENU.columns).toHaveLength(5);
    for (const col of PRODUCT_MENU.columns) {
      if (col.key === 'decor') {
        expect(col.href).toBe('/phong-tho');
        expect(col.items.map(i => i.href)).toEqual(['ban-tho', 'tu-son-mau', 'den-gom', 'den', 'tuong-go', 'vuon-tuong', 'guong', 'kinh', 'gom-su', 'don-ghe-bang', 'tranh'].map(slug => (slug === 'tu-son-mau' ? '/bo-suu-tap/' : '/danh-muc/') + slug));
        continue;
      }
      const group = PRODUCT_GROUPS.find((g) => `/danh-muc/${g.slug}` === col.href);
      expect(group, col.key).toBeDefined();
      for (const it of col.items.filter((i) => i.href.startsWith('/danh-muc/'))) {
        expect(group!.items.map((c) => `/danh-muc/${c.slug}`), it.label.vi).toContain(it.href);
      }
    }
  });

  it('menu Theo phòng: đúng 5 phòng, khớp trang phòng', () => {
    expect(ROOM_MENU.rooms.map((r) => r.slug)).toEqual([...ROOM_SLUGS]);
    expect(staticMenu().rooms.rooms.every((r) => r.img === null)).toBe(true);
  });

  it('Về chúng tôi trên điện thoại: danh sách phẳng, Liên hệ cuối', () => {
    expect(staticMenu().about.mobile.map((l) => l.label)).toEqual(["Về Linh's", 'Giao hàng & lắp đặt', 'Thanh toán', 'Đổi trả', 'Bảo hành', 'Liên hệ']);
  });

  it('tiếng Anh có đủ nhãn', () => {
    const en = staticMenu('en');
    expect(en.bar[0].label).toBe('Products');
    expect(en.products.columns.flatMap((c) => c.items).every((i) => i.label && !/[ăâđêôơư]/i.test(i.label))).toBe(true);
  });
});

describe('visibleCollectionColumns (ẩn mục < 3 sản phẩm)', () => {
  it('không có số liệu → chỉ còn Phong cách', () => {
    expect(visibleCollectionColumns(new Map(), 'vi').map((c) => c.key)).toEqual(['styles']);
  });

  it('ẩn mục < 3 sản phẩm, giữ mục ≥ 3', () => {
    const cols = visibleCollectionColumns(new Map([['/san-pham?avail=new', 8], ['/san-pham?sale=1', 2], ['/bo-suu-tap/don-tet', 3]]), 'vi');
    expect(cols.find((c) => c.key === 'status')!.items.map((i) => i.label)).toEqual(['Mới về']);
    expect(cols.find((c) => c.key === 'occasions')!.items.map((i) => i.label)).toEqual(['Đón Tết']);
  });

  it('không còn nhóm "Dòng thiết kế" (bug sheet STT 55)', () => {
    expect(COLLECTION_MENU.columns.some((c) => c.key === 'lines')).toBe(false);
    const lineHrefs = ['/bo-suu-tap/phan-nan', '/bo-suu-tap/chan-xeo', '/bo-suu-tap/tay-nam-dong', '/bo-suu-tap/tu-son-mau'];
    const cols = visibleCollectionColumns(new Map(lineHrefs.map((h) => [h, 9])), 'vi');
    expect(cols.flatMap((c) => c.items).some((i) => lineHrefs.includes(i.href))).toBe(false);
  });

  it('Phong cách không còn "Đông Dương" (bug sheet STT 56)', () => {
    const styles = visibleCollectionColumns(new Map(), 'vi').find((c) => c.key === 'styles')!;
    expect(styles.items.map((i) => i.label)).toEqual(['Đương đại', 'Mộc mạc', 'Tối giản']);
    expect(staticMenu('vi').collections.columns.flatMap((c) => c.items).some((i) => i.href === '/phong-cach/dong-duong')).toBe(false);
  });
});

describe('footerColumns (footer 4 cột)', () => {
  it('cột Sản phẩm + Hỗ trợ khách hàng, không lặp "Về Linh\'s", Liên hệ cuối', () => {
    const [products, support] = footerColumns('vi');
    expect(products.links.map((l) => l.label)).toEqual(['Tất cả sản phẩm', 'Sofa & ghế', 'Bàn', 'Giường & tủ đầu giường', 'Tủ & kệ', 'Decord']);
    expect(support.title).toBe('Hỗ trợ khách hàng');
    expect(support.links.map((l) => l.label)).toEqual(['Giao hàng & lắp đặt', 'Thanh toán', 'Đổi trả', 'Bảo hành', 'Liên hệ']);
    expect(footerColumns('en')[1].title).toBe('Customer support');
  });
});
