import { productFixture } from '@/payload/products/testFixture';
let fixture: Awaited<ReturnType<typeof productFixture>>;
// Test tích hợp: lưu sản phẩm có danh mục không được làm mất field song ngữ.
// Lỗi cũ: hook productDerived truy vấn locale 'all' trên chính req → req.locale bị đổi thành 'all' →
// tên sản phẩm bị bỏ, mô tả richText ghi vào locale "root" (lỗi DB).
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { Payload } from 'payload';

try {
  process.loadEnvFile('.env');
} catch {
  /* dùng biến môi trường sẵn có */
}

let payload: Payload;
const RUN = `PD${Date.now().toString(36)}`;
const ids: { products: (string | number)[]; cats: (string | number)[] } = { products: [], cats: [] };
const rich = (text: string) => ({
  root: { type: 'root', children: [{ type: 'paragraph', children: [{ type: 'text', text, version: 1 }], version: 1 }], direction: null, format: '', indent: 0, version: 1 },
});

beforeAll(async () => {
  const { getPayload } = await import('payload');
  payload = await getPayload({ config: (await import('@payload-config')).default });
  fixture = await productFixture(payload, RUN);
  const cat = await payload.create({ collection: 'categories', locale: 'vi', overrideAccess: true, data: { title: `Danh mục ${RUN}`, slug: `dm-${RUN}`.toLowerCase() } as never });
  await payload.update({ collection: 'categories', id: cat.id, locale: 'en', overrideAccess: true, data: { title: `Category ${RUN}` } as never });
  ids.cats.push(cat.id);
});

afterAll(async () => {
  if (!payload) return;
  for (const id of ids.products) await payload.delete({ collection: 'products', id, overrideAccess: true, trash: false } as never).catch(() => {});
  for (const id of ids.cats) await payload.delete({ collection: 'categories', id, overrideAccess: true }).catch(() => {});
  await fixture?.cleanup();
});

describe('productDerived giữ nguyên locale của thao tác lưu', () => {
  it('tạo sản phẩm có danh mục + mô tả: giữ tên, mô tả; tìm được theo tên danh mục cả 2 ngôn ngữ', async () => {
    const p = (await payload.create({
      collection: 'products',
      locale: 'vi',
      overrideAccess: true,
      data: { code: `${RUN}-A`, name: `Ghế ${RUN}`, slug: `ghe-${RUN}`.toLowerCase(), description: rich('Mô tả tiếng Việt'), _status: 'published', ...fixture.fields, categories: [ids.cats[0]] } as never,
    })) as Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any
    ids.products.push(p.id);
    const vi = (await payload.findByID({ collection: 'products', id: p.id, locale: 'vi', overrideAccess: true, depth: 0 })) as Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any
    expect(vi.name).toBe(`Ghế ${RUN}`);
    expect(JSON.stringify(vi.description)).toContain('Mô tả tiếng Việt');
    expect(String(vi.searchText)).toContain(RUN.toLowerCase());
    expect(String(vi.searchText)).toMatch(/category/);
  });

  it('cập nhật bản tiếng Anh không ghi đè bản tiếng Việt', async () => {
    const id = ids.products[0];
    await payload.update({ collection: 'products', id, locale: 'en', overrideAccess: true, data: { name: `Chair ${RUN}`, description: rich('English text') } as never });
    const all = (await payload.findByID({ collection: 'products', id, locale: 'all' as never, overrideAccess: true, depth: 0 })) as Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any
    expect(all.name).toEqual({ vi: `Ghế ${RUN}`, en: `Chair ${RUN}` });
    expect(JSON.stringify(all.description.vi)).toContain('Mô tả tiếng Việt');
    expect(JSON.stringify(all.description.en)).toContain('English text');
  });
});
