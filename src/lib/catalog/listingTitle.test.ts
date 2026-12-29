import { describe, expect, it } from 'vitest';
import { listingTitles } from '@/data/menu';
import { listingTitle } from './listingTitle';

const at = (qs: string, locale: 'vi' | 'en' = 'vi') => listingTitle(new URLSearchParams(qs), listingTitles(locale));

describe('tiêu đề trang danh sách theo mục menu', () => {
  it('khớp tên từng mục trên menu, cả hai ngôn ngữ', () => {
    expect(['avail=new', 'avail=in-stock', 'avail=made-to-order', 'sort=popular', 'sale=1'].map((q) => at(q))).toEqual([
      'Sản phẩm mới', 'Có sẵn tại showroom', 'Nhận đặt làm', 'Bán chạy', 'Giảm giá',
    ]);
    expect(at('sale=1', 'en')).toBe('On sale');
  });

  it('giữ tên khi lọc thêm, về mặc định khi trộn nhiều mục hoặc chỉ đổi thứ tự', () => {
    expect(at('cat=ban&avail=new&sort=price-asc')).toBe('Sản phẩm mới');
    for (const q of ['', 'cat=ban', 'avail=new,in-stock', 'avail=new&sale=1', 'cat=ban&sort=popular', 'sort=price-asc']) expect(at(q), q).toBeUndefined();
  });
});
