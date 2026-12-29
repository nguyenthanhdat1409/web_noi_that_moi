import { describe, expect, it } from 'vitest';
import { PRODUCT_GROUPS, ROOM_SLUGS } from './catalog';
import { COLLECTION_MENU, MENU_BAR, PRODUCT_MENU, ROOM_MENU, footerColumns, stackColumns, staticMenu } from './menu';
import { cmsCollectionColumn, visibleCollectionColumns } from '@/lib/menu';

describe('cấu hình menu header', () => {
  it('hiển thị Decor trong menu Phòng, dẫn tới /decor', () => {
    expect(staticMenu('vi').rooms.rooms.find(r => r.href === '/decor')).toMatchObject({
      title: 'Decor',
      note: 'Đồ trang trí, Indoor, Outdoor',
    });
  });

  it('thanh menu 5 mục, Sản phẩm mới đứng đầu, Cảm hứng đang ẩn (STT 146, 148)', () => {
    expect(staticMenu().bar.map((b) => b.label)).toEqual(['Sản phẩm mới', 'Sản phẩm', 'Phòng', 'Bộ sưu tập', 'Về chúng tôi']);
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
    expect(staticMenu().rooms.rooms.at(-1)).toMatchObject({ title: 'Mền gối nhung', href: '/bo-suu-tap/men-goi-nhung', inProducts: true });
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

describe('visibleCollectionColumns (ẩn bộ sưu tập trống)', () => {
  it('không có số liệu → chỉ còn Phong cách', () => {
    expect(visibleCollectionColumns(new Map(), 'vi').map((c) => c.key)).toEqual(['styles']);
  });

  it('chỉ hiện dịp đã có sản phẩm; tình trạng hàng nằm ở menu Sản phẩm', () => {
    const cols = visibleCollectionColumns(new Map([['/bo-suu-tap/don-tet', 1]]), 'vi');
    expect(cols.map((c) => c.key)).toEqual(['styles', 'occasions']);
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

describe('cmsCollectionColumn (STT 151)', () => {
  it('mỗi bộ sưu tập là 1 mục con, trừ Dòng thiết kế và mục đã có ở Theo dịp', () => {
    const cols = ['bo-moi', 'don-tet', 'phan-nan', 'tu-son-mau'].map((slug) => ({ slug, title: slug }));
    expect(cmsCollectionColumn(cols, 'vi')).toEqual([{ key: 'cms', title: 'Bộ sưu tập', items: [{ label: 'bo-moi', href: '/bo-suu-tap/bo-moi' }] }]);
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
