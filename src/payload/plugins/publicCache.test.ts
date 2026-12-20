import type { Config } from 'payload';
import { revalidatePath } from 'next/cache.js';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { publicCache } from './publicCache';

vi.mock('next/cache.js', () => ({ revalidatePath: vi.fn() }));
const collections = ['products', 'product-collections', 'categories', 'media', 'pages', 'posts'];
const globals = ['navigation', 'footer', 'room-images', 'site-settings'];
const prior = vi.fn();
const config = publicCache({
  collections: [...collections, 'orders', 'users'].map(slug => ({ slug, fields: [], hooks: { afterChange: [prior] } })),
  globals: [...globals, 'homepage', 'email-settings'].map(slug => ({ slug, fields: [] })),
} as unknown as Config) as Config;

function change(slug: string, status?: string, query = {}, previous = 'published') {
  const collection = config.collections!.find(c => c.slug === slug);
  const global = config.globals!.find(g => g.slug === slug);
  const hook = (collection ?? global)?.hooks?.afterChange?.at(-1);
  const doc = { _status: status };
  const req = { query, payload: { logger: { warn: vi.fn() } } };
  return hook?.({ collection, global, doc, previousDoc: { _status: previous }, req } as never);
}

describe('Cache sau khi thay đổi nội dung', () => {
  beforeEach(() => { vi.clearAllMocks(); });
  it('làm mới cả đường dẫn bên ngoài và hai ngôn ngữ sau khi xuất bản trang chủ', () => {
    change('homepage', 'published');
    expect(vi.mocked(revalidatePath).mock.calls).toEqual([['/'], ['/vi'], ['/en']]);
  });
  it.each([...collections, ...globals])('làm mới nội dung dùng chung: %s', slug => {
    change(slug);
    expect(revalidatePath).toHaveBeenCalledWith('/', 'layout');
  });
  it.each(collections)('giữ hook cũ và làm mới khi xoá: %s', slug => {
    const collection = config.collections!.find(c => c.slug === slug)!;
    expect(collection.hooks!.afterChange![0]).toBe(prior);
    collection.hooks!.afterDelete![0]({ collection, doc: {}, req: {} } as never);
    expect(revalidatePath).toHaveBeenCalledWith('/', 'layout');
  });
  it('bỏ qua lưu nháp, tự lưu, dữ liệu nội bộ', () => {
    change('homepage', 'draft', { draft: 'true' });
    change('products', 'draft', { autosave: true });
    change('pages', 'draft', {}, 'draft');
    for (const slug of ['users', 'orders', 'email-settings']) change(slug);
    expect(revalidatePath).not.toHaveBeenCalled();
  });
  it('làm mới khi bỏ xuất bản', () => {
    change('posts', 'draft');
    expect(revalidatePath).toHaveBeenCalledWith('/', 'layout');
  });
  it('lỗi cache không làm hỏng thao tác lưu', () => {
    vi.mocked(revalidatePath).mockImplementationOnce(() => { throw new Error('cache unavailable'); });
    expect(change('products', 'published')).toEqual({ _status: 'published' });
  });
});
