import { describe, expect, it } from 'vitest';
import type { CollectionConfig, Config, Field } from 'payload';
import { adminUX } from './adminUX';

const make = (slug: string, fields: Field[] = []): CollectionConfig => ({
  slug, fields, admin: { components: { beforeList: ['Previous'] } },
  labels: { singular: { vi: 'Cũ', en: 'Item' }, plural: { vi: 'Cũ', en: 'Items' } },
  access: { create: () => false },
});
const run = async (...collections: CollectionConfig[]) => (await adminUX({
  collections, globals: [{ slug: 'home', fields: [] }],
} as unknown as Config));

describe('admin presentation', () => {
  it('configures readable defaults and preserves other list slots and permissions', async () => {
    const source = ['product-collections', 'pages', 'posts', 'leads', 'products', 'orders', 'appointments', 'categories'].map((slug) => make(slug));
    const result = await run(...source);
    expect(result.collections?.slice(0, 4).map((c) => c.admin?.defaultColumns)).toEqual([
      ['title', 'coverImage', '_status', 'updatedAt'], ['title', '_status', 'updatedAt'],
      ['title', '_status', 'updatedAt'], ['name', 'phone', 'type', 'status', 'createdAt'],
    ]);
    expect(result.collections?.slice(0, 4).map((c) => c.admin?.useAsTitle)).toEqual(['title', 'title', 'title', 'name']);
    result.collections?.forEach((c, i) => {
      expect(c.access).toBe(source[i].access);
      expect(c.admin?.components?.beforeList?.[0]).toBe('Previous');
      expect(c.admin?.components?.beforeList?.[1]).toMatchObject({ clientProps: { showCreate: i === 0 || i >= 4, resetColumns: i < 4 } });
      expect(c.admin?.hideAPIURL).toBe(true);
    });
    expect(result.globals?.[0].admin?.hideAPIURL).toBe(true);
    expect(result.collections?.[4].admin?.listSearchableFields).toEqual(['name', 'code', 'searchText']);
  });

  it('keeps original fields and autosave settings while changing nested labels', async () => {
    const product = make('products', [{ type: 'tabs', tabs: [{ label: { vi: 'Liên kết', en: 'Relations' }, fields: [
      { name: 'slug', type: 'text' }, { name: 'seo', type: 'group', fields: [{ name: 'title', type: 'text', localized: true }] },
    ] }] }]);
    product.versions = { drafts: { autosave: { interval: 1500 }, validate: true } };
    const result = await run(product, make('leads'), make('product-imports'), { ...make('media'), upload: true });
    expect(result.collections?.[0].fields[1]).toMatchObject({ tabs: [{ label: { vi: 'Danh mục & liên quan' }, fields: [
      { label: { vi: 'Đường dẫn (tự tạo)' } }, { fields: [{ localized: true, label: { vi: 'Tiêu đề' } }] },
    ] }] });
    expect(product.fields).toHaveLength(1);
    expect(result.collections?.[0].versions).toEqual({ drafts: { autosave: { interval: 1500, showSaveDraftButton: true }, validate: true } });
    expect(result.collections?.slice(1).map((c) => c.labels?.plural)).toEqual(['Khách liên hệ', 'Nhập từ Excel', 'Thư viện ảnh'].map((vi) => ({ vi, en: 'Items' })));
    expect(result.i18n?.translations?.vi).toMatchObject({
      general: { language: 'Ngôn ngữ giao diện', locale: 'Đang nhập nội dung' },
      version: { publishChanges: 'Đăng lên web', unpublish: 'Gỡ khỏi web', versions: 'Lịch sử chỉnh sửa' },
    });
  });
});
