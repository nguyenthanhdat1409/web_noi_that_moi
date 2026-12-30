import { describe, expect, it } from 'vitest';
import { PRODUCT_GROUPS, ROOM_SLUGS } from './catalog';
import { MENU_BAR, PRODUCT_MENU, ROOM_MENU, footerColumns, stackColumns, staticMenu } from './menu';
import { cmsCollectionColumn } from '@/lib/menu';

describe('cấu hình menu header', () => {
  it('hiển thị Decor trong menu Phòng, dẫn tới /decor', () => {
    expect(staticMenu('vi').rooms.rooms.find(r => r.href === '/decor')).toMatchObject({
      title: 'Decor',
      note: 'Đồ trang trí, Indoor, Outdoor',
    });
  });

  it('thanh menu 5 mục, Sản phẩm mới đứng đầu, Cảm hứng đang ẩn (STT 146, 148)', () => {
    expect(staticMenu().bar.map((b) => b.label)).toEqual(['Sản phẩm mới', 'Sản phẩm', 'Phòng', 'Thương hiệu', 'Về chúng tôi']);
    expect(staticMenu().bar[0]).toEqual({ key: 'new', label: 'Sản phẩm mới', href: '/san-pham?avail=new', panel: false });
    expect(MENU_BAR.filter((b) => b.hidden).map((b) => b.href)).toEqual(['/cam-hung']);
  });

  it('menu Sản phẩm: 8 nhóm, mọi link /danh-muc/<slug> là danh mục có thật (đúng cột cha)', () => {
    expect(PRODUCT_MENU.columns).toHaveLength(8);
    for (const col of PRODUCT_MENU.columns) {
      const group = PRODUCT_GROUPS.find((g) => `/danh-muc/${g.slug}` === col.href);
      expect(group, col.key).toBeDefined();
      for (const it of col.items) {
        expect(group!.items.map((c) => `/danh-muc/${c.slug}`), it.label.vi).toContain(it.href);
      }
    }
  });

  it('lối tắt cuối menu Sản phẩm', () => {
    expect(staticMenu('vi').products.shortcuts.map((l) => l.label)).toEqual(['Có sẵn tại showroom', 'Nhận đặt làm', 'Bán chạy', 'Giảm giá']);
  });

  it('Sofa/Ghế và Tủ/Kệ là nhóm riêng, xếp chung cột; Tủ sơn màu đứng riêng', () => {
    const cols = staticMenu('vi').products.columns;
    expect(stackColumns(cols).map((g) => g.map((c) => c.title))).toEqual([
      ['Sofa', 'Ghế'], ['Bàn'], ['Giường'], ['Tủ', 'Kệ'], ['Tủ sơn màu'], ['Decor'],
    ]);
    expect(cols[0].items.map((i) => i.label)).toEqual(['Sofa 2–3 chỗ', 'Sofa góc chữ L', 'Sofa gỗ – daybed']);
    expect(cols[1].items.map((i) => i.label)).toEqual(['Ghế đơn', 'Ghế ăn', 'Đôn – ghế băng', 'Ghế bar']);
    // Nhóm trên đang ẩn → tự đứng thành cột, không dính vào cột khác.
    expect(stackColumns(cols.filter((c) => c.key !== 'sofa' && c.key !== 'tu')).map((g) => g[0].title)).toEqual(['Ghế', 'Bàn', 'Giường', 'Kệ', 'Tủ sơn màu', 'Decor']);
  });

  it('STT 142–145, 150: bỏ nhóm Bàn thờ, Tủ sơn màu thành nhóm riêng, nhóm Decor đủ 9 mục', () => {
    const col = (key: string) => PRODUCT_MENU.columns.find((c) => c.key === key)!;
    expect(col('ban-tho')).toBeUndefined();
    expect(col('ban').items.map((i) => i.label.vi)).toContain('Bàn thờ');
    expect(col('tu').items.map((i) => i.label.vi)).toEqual(['Tủ hộc kéo', 'Tủ đầu giường', 'Tủ tivi']);
    expect(col('giuong').items.map((i) => i.label.vi)).toEqual(['Giường gỗ', 'Giường bọc vải']);
    expect(col('ke').items.map((i) => i.label.vi)).toEqual(['Kệ sách – tủ sách']);
    expect(col('tu-son-mau')).toMatchObject({ href: '/danh-muc/tu-son-mau', items: [] });
    expect(col('den-trang-tri').title.vi).toBe('Decor');
    expect(col('den-trang-tri').items).toHaveLength(9);
    expect(PRODUCT_GROUPS.flatMap((g) => g.items).find((c) => c.slug === 'tu-chen')?.title).toBe('Tủ hộc kéo');
    const hrefs = PRODUCT_MENU.columns.flatMap((c) => c.items.map((i) => i.href));
    expect(new Set(hrefs).size).toBe(hrefs.length); // không mục nào lặp ở hai cột
  });

  it('menu Phòng: 5 trang phòng + khối Mền gối nhung (STT 149)', () => {
    expect(ROOM_MENU.rooms.map((r) => r.slug)).toEqual([...ROOM_SLUGS, 'men-goi-nhung']);
    expect(staticMenu().rooms.rooms.at(-1)).toMatchObject({ title: 'Mền gối nhung', href: '/thuong-hieu/men-goi-nhung', inProducts: true });
    expect(staticMenu().rooms.rooms.filter((r) => !r.inProducts)).toHaveLength(5);
    expect(staticMenu().rooms.rooms.every((r) => r.img === null)).toBe(true);
  });

  it('Về chúng tôi trên điện thoại: danh sách phẳng, Liên hệ cuối', () => {
    expect(staticMenu().about.mobile.map((l) => l.label)).toEqual(["Về Linh's", 'Giao hàng & lắp đặt', 'Thanh toán', 'Đổi trả', 'Bảo hành', 'Liên hệ']);
  });

  it('tiếng Anh có đủ nhãn', () => {
    const en = staticMenu('en');
    expect(en.bar.slice(0, 2).map((b) => b.label)).toEqual(['New products', 'Products']);
    expect(en.products.columns.flatMap((c) => c.items).every((i) => i.label && !/[ăâđêôơư]/i.test(i.label))).toBe(true);
  });
});

describe('cmsCollectionColumn (STT 151)', () => {
  it('mỗi bộ sưu tập admin đăng là 1 mục con, không có mục viết cứng', () => {
    const cols = ['bo-moi', 'duong-dai', 'phan-nan'].map((slug) => ({ slug, title: slug }));
    expect(cmsCollectionColumn(cols, 'vi')).toEqual([{ key: 'cms', title: 'Thương hiệu', items: cols.map((x) => ({ label: x.title, href: `/thuong-hieu/${x.slug}` })) }]);
    expect(staticMenu('vi').collections.columns).toEqual([]);
    expect(cmsCollectionColumn([{ slug: 'x', title: 'Translation pending', untranslated: true }], 'en')).toEqual([]);
    expect(cmsCollectionColumn([], 'vi')).toEqual([]);
    expect(cmsCollectionColumn(null, 'vi')).toEqual([]);
  });
});

describe('footerColumns (footer 4 cột)', () => {
  it('cột Sản phẩm + Hỗ trợ khách hàng, không lặp "Về Linh\'s", Liên hệ cuối', () => {
    const [products, support] = footerColumns('vi');
    expect(products.links.map((l) => l.label)).toEqual(['Tất cả sản phẩm', 'Sofa', 'Ghế', 'Bàn', 'Giường', 'Tủ', 'Kệ', 'Tủ sơn màu', 'Decor']);
    expect(support.title).toBe('Hỗ trợ khách hàng');
    expect(support.links.map((l) => l.label)).toEqual(['Giao hàng & lắp đặt', 'Thanh toán', 'Đổi trả', 'Bảo hành', 'Liên hệ']);
    expect(footerColumns('en')[1].title).toBe('Customer support');
  });
});
