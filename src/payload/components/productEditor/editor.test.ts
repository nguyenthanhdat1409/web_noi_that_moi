import { describe, expect, it, vi } from 'vitest';
import { Products } from '../../collections/Products';
import { categoryTree, matches, roomNames } from './categoryTree';
import { editorProduct, showPriceField, missingFields, suggestCode, validateVariantCode } from './model';

vi.mock('../../products/quickUpdate', () => ({ productQuickUpdateEndpoint: {} }));

const tabs = Products.fields.find((f) => f.type === 'tabs')!.tabs;
const details = tabs[0].fields;
const field = (name: string) => details.find((f) => 'name' in f && f.name === name);
const ready = { code: 'C836', name: 'Giường', categories: [1], featuredImage: 5 };

describe('Form sản phẩm', () => {
  it('đặt các ô chính cùng tab, giữ dữ liệu cũ không có priceType', () => {
    for (const key of ['name', 'code', 'featuredImage', 'stock', 'categories']) expect(field(key)).toBeDefined();
    expect(field('priceType')).toMatchObject({ type: 'radio' });
    expect(field('priceType')).not.toHaveProperty('defaultValue');
    expect(Products.admin?.defaultColumns).toContain('priceType');
    expect(field('rooms')).toMatchObject({ type: 'select', hasMany: true });
    expect(field('primaryCategory')).toMatchObject({ type: 'relationship', relationTo: 'categories' });
    expect(tabs.at(-1)?.fields).toContainEqual(
      expect.objectContaining({ name: 'popularity', admin: expect.objectContaining({ readOnly: true }) }),
    );
  });

  it('chỉ mở ô giá phù hợp, tự khoá khoảng theo biến thể, giữ giá thủ công', () => {
    const rows = details.filter((f) => f.type === 'row');
    const visible = (data: Record<string, unknown>) =>
      rows.flatMap((row) => row.fields.flatMap((f) =>
        'name' in f && f.admin?.components?.Field === '/payload/components/productEditor/Pricing#ProductMoney'
          && showPriceField(editorProduct(data), f.name) ? [f.name] : [],
      ));
    expect(showPriceField({ priceType: 'range' }, 'price', true)).toBe(true);
    expect(showPriceField({ priceType: 'contact' }, 'price', true)).toBe(false);
    const values = { price: 50, priceFrom: 10, priceTo: 20 };
    expect(visible(values)).toEqual(['price', 'salePrice']);
    expect(visible({ ...values, variants: 0 })).toEqual(['price', 'salePrice']);
    expect(visible({ ...values, priceType: 'range' })).toEqual(['priceFrom', 'priceTo']);
    expect(visible({ ...values, priceType: 'contact' })).toEqual([]);
    expect(visible({ ...values, variants: [{ price: 1 }, { price: 2 }] })).toEqual([]);
    expect(values.priceFrom).toBe(10);
  });

  it('liệt kê ô thiếu để xuất bản và chấp nhận giá liên hệ', () => {
    expect(missingFields({}).map((m) => m.path)).toEqual(['name', 'code', 'featuredImage', 'categories']);
    expect(missingFields({ ...ready, priceType: 'contact', price: 1, salePrice: 2 })).toEqual([]);
    expect(missingFields({ ...ready, priceType: 'range', priceFrom: 2, priceTo: 1 })[0].path).toBe('priceFrom');
  });

  it.each([0, 1_000_000, 2_000_000])('chỉ đúng ô khi giá khuyến mãi sai (%i)', (salePrice) => {
    const row = { price: 1_000_000, salePrice };
    expect(missingFields({ ...ready, ...row })[0].path).toBe('salePrice');
    expect(missingFields({ ...ready, variants: [{ ...row, code: 'C-1' }] })[0].path).toBe('variantTable');
  });

  it('gợi ý mã chưa dùng và chặn trùng không phân biệt hoa thường', () => {
    const rows = [{ code: 'c836-02 ' }, { code: 'C836-02' }];
    expect(suggestCode('C836', rows, 1)).toBe('C836-03');
    expect(validateVariantCode('C836-02', rows)).toMatch(/trùng/);
    expect(validateVariantCode(' ', rows)).toMatch(/nhập/);
    expect(validateVariantCode('C836-03', rows)).toBe(true);
  });
});

describe('Danh mục', () => {
  const tree = categoryTree([
    { id: 2, parent: { id: 1 }, title: 'Kệ tivi', slug: 'ke-tivi' },
    { id: 1, title: 'Tủ & kệ', slug: 'tu-ke' },
    { id: 3, parent: 3, title: 'Bàn', slug: 'ban' },
  ]);
  it('xếp theo cha, tìm không dấu và tránh vòng lặp', () => {
    expect(tree.options.map((o) => o.label)).toEqual(['Bàn', 'Tủ & kệ', 'Tủ & kệ > Kệ tivi']);
    expect(matches(tree.options[2].label, 'ke tivi')).toBe(true);
    expect(tree.path('2').map((c) => c.id)).toEqual([1, 2]);
    expect(tree.path(3)).toHaveLength(1);
  });
  it('ưu tiên phòng chọn tay, suy ra phòng khi chưa chọn', () => {
    expect(roomNames([], tree.path(2), [])).toContain('Phòng khách');
    expect(roomNames(['phong-ngu', 'phong-tho'], tree.path(2), [])).toEqual(['Phòng ngủ', 'Phòng thờ']);
    expect(roomNames([], tree.path(3), [{ href: '/phong-an', items: [{ href: '/danh-muc/ban' }] }])).toContain('Phòng ăn');
  });
});
