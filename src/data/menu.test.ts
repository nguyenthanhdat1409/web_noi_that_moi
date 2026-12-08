import { describe, expect, it } from 'vitest';
import { PRODUCT_GROUPS, ROOM_SLUGS } from './catalog';
import { COLLECTION_MENU, MENU_BAR, PRODUCT_MENU, ROOM_MENU, staticMenu } from './menu';
import { visibleCollectionColumns } from '@/lib/menu';

describe('cấu hình menu header', () => {
  it('thanh menu đúng 5 mục, chỉ Cảm hứng là link thẳng', () => {
    expect(MENU_BAR.map((b) => b.label.vi)).toEqual(['Sản phẩm', 'Theo phòng', 'Bộ sưu tập', 'Cảm hứng', 'Về chúng tôi']);
    expect(MENU_BAR.filter((b) => !b.panel).map((b) => b.href)).toEqual(['/cam-hung']);
  });

  it('menu Sản phẩm: 6 cột, mọi link /danh-muc/<slug> là danh mục có thật (đúng cột cha)', () => {
    expect(PRODUCT_MENU.columns).toHaveLength(6);
    for (const col of PRODUCT_MENU.columns) {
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
    expect(staticMenu().about.mobile.map((l) => l.label)).toEqual(['Câu chuyện', 'Showroom & chỉ đường', 'Giao hàng & lắp đặt', 'Thanh toán', 'Đổi trả', 'Bảo hành', 'Liên hệ']);
  });

  it('tiếng Anh có đủ nhãn', () => {
    const en = staticMenu('en');
    expect(en.bar[0].label).toBe('Products');
    expect(en.products.columns.flatMap((c) => c.items).every((i) => i.label && !/[ăâđêôơư]/i.test(i.label))).toBe(true);
  });
});

describe('visibleCollectionColumns (ẩn mục < 3 sản phẩm)', () => {
  const lineHrefs = COLLECTION_MENU.columns.find((c) => c.key === 'lines')!.items.map((i) => i.href);

  it('không có số liệu → chỉ còn Phong cách', () => {
    expect(visibleCollectionColumns(new Map(), 'vi').map((c) => c.key)).toEqual(['styles']);
  });

  it('ẩn mục < 3 sản phẩm, giữ mục ≥ 3', () => {
    const cols = visibleCollectionColumns(new Map([['/san-pham?avail=new', 8], ['/san-pham?sale=1', 2], ['/bo-suu-tap/don-tet', 3]]), 'vi');
    expect(cols.find((c) => c.key === 'status')!.items.map((i) => i.label)).toEqual(['Mới về']);
    expect(cols.find((c) => c.key === 'occasions')!.items.map((i) => i.label)).toEqual(['Đón Tết']);
  });

  it('Dòng thiết kế: ẩn cả nhóm khi < 3 dòng đủ sản phẩm', () => {
    const two = new Map(lineHrefs.slice(0, 2).map((h) => [h, 5]));
    expect(visibleCollectionColumns(two, 'vi').some((c) => c.key === 'lines')).toBe(false);
    const three = new Map(lineHrefs.slice(0, 3).map((h) => [h, 5]));
    expect(visibleCollectionColumns(three, 'vi').find((c) => c.key === 'lines')!.items).toHaveLength(3);
  });
});
