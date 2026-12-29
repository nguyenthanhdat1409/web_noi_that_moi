import { describe, expect, it } from 'vitest';
import { groupRoomCategories } from './roomFilters';

const titles: Record<string, string> = {
  'sofa-2-3-cho': 'Sofa 2–3 chỗ',
  'ghe-don': 'Ghế đơn',
  'ban-tra-ban-cafe': 'Bàn trà – bàn cafe',
  'ke-tivi': 'Tủ tivi',
  den: 'Đèn',
  tranh: 'Tranh trang trí',
  'ban-an': 'Bàn ăn',
  'ghe-an': 'Ghế ăn',
  'tu-chen': 'Tủ chén',
};

describe('groupRoomCategories (bug sheet STT 20)', () => {
  it('phòng khách: chia nhóm, món chính trước, đi kèm sau', () => {
    const counts = { 'sofa-2-3-cho': 5, 'ghe-don': 3, 'ban-tra-ban-cafe': 4, 'ke-tivi': 3, den: 6, tranh: 3 };
    const out = groupRoomCategories('phong-khach', ['sofa-2-3-cho', 'ban-tra-ban-cafe', 'ke-tivi'], titles, counts, 'vi');
    expect(out.map((c) => c.slug)).toEqual(['sofa-2-3-cho', 'ghe-don', 'ban-tra-ban-cafe', 'ke-tivi', 'den', 'tranh']);
    expect(out[0].group).toBe('Sofa và ghế');
    expect(out[2].group).toBe('Bàn, tủ & kệ');
    expect(out.filter((c) => c.extra).map((c) => c.slug)).toEqual(['den', 'tranh']);
    expect(out[4].group).toBe('Đi kèm');
  });

  it('Phòng ăn: chỉ Bàn ăn, Ghế ăn, Tủ', () => {
    const out = groupRoomCategories('phong-an', ['tu-chen', 'den'], { ...titles, tu: 'Tủ' }, { 'ban-an': 4, 'ghe-an': 1, 'tu-chen': 5, den: 9 }, 'vi');
    expect(out).toEqual([{ slug: 'ban-an', title: 'Bàn ăn' }, { slug: 'ghe-an', title: 'Ghế ăn' }, { slug: 'tu', title: 'Tủ' }]);
  });

  it('Phòng khách: 7 mục chính luôn hiện đúng thứ tự dù ít sản phẩm', () => {
    const all = ['sofa-2-3-cho', 'sofa-goc-chu-l', 'sofa-go-daybed', 'ghe-don', 'ban-console', 'ban-tra-ban-cafe', 'ke-tivi'];
    const names = Object.fromEntries([...all, 'don-ghe-bang', 'den'].map((slug) => [slug, slug]));
    const out = groupRoomCategories('phong-khach', [], names, { 'ghe-don': 1, 'don-ghe-bang': 2, den: 1 }, 'vi');
    expect(out.map((c) => c.slug)).toEqual(all);
  });

  it('Phòng khách: Tủ sơn màu xếp ngay sau Tủ tivi', () => {
    const out = groupRoomCategories('phong-khach', ['tu-son-mau'], { ...titles, 'tu-son-mau': 'Tủ sơn màu' }, { 'ban-tra-ban-cafe': 3, 'ke-tivi': 3, 'tu-son-mau': 5, den: 3 }, 'vi');
    expect(out.map((c) => c.slug)).toEqual(['sofa-2-3-cho', 'ghe-don', 'ban-tra-ban-cafe', 'ke-tivi', 'tu-son-mau', 'den']);
  });

  it('ẩn danh mục có dưới 3 sản phẩm', () => {
    const out = groupRoomCategories('phong-ngu', ['giuong-go', 'giuong-boc-vai'], { ...titles, 'giuong-go': 'Giường gỗ', 'giuong-boc-vai': 'Giường bọc vải' }, { 'giuong-go': 4, 'giuong-boc-vai': 2, den: 3 }, 'vi');
    expect(out.map((c) => c.slug)).toEqual(['giuong-go', 'den']);
    expect(out[0].group).toBeUndefined();
  });

  it('danh mục admin thêm cho phòng mà chưa có trong nhóm → vào nhóm món chính', () => {
    const out = groupRoomCategories('phong-ngu', ['giuong-go', 'ke-tivi'], { ...titles, 'giuong-go': 'Giường gỗ' }, { 'giuong-go': 3, 'ke-tivi': 3, den: 3 }, 'vi');
    expect(out.map((c) => c.slug)).toEqual(['giuong-go', 'ke-tivi', 'den']);
    expect(out[1].extra).toBeUndefined();
  });

  it('tiếng Anh dùng tên nhóm tiếng Anh', () => {
    const out = groupRoomCategories('phong-khach', [], { den: titles.den }, { den: 3 }, 'en');
    expect(out).toEqual([{ slug: 'den', title: 'Đèn', group: 'To go with it', extra: true }]);
  });
});
