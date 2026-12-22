import { describe, expect, it } from 'vitest';
import { addProductSearch } from './productSearch';
import { availableTranslations, missingTranslations } from './translations';

describe('admin product search', () => {
  it.each(['giuong', 'GIƯỜNG', 'GiUoNg'])('matches %s in both header and inventory', (term) => {
    for (const root of ['where', 'where[and][0]']) {
      const params = new URLSearchParams();
      addProductSearch(params, term, root);
      expect(params.get(`${root}[or][2][and][0][searchText][contains]`)).toBe(' giuong');
      expect(params.get(`${root}[or][0][name][like]`)).toBe(term);
    }
  });
  it('retains literal SKUs, requires every normalized word, and preserves filters', () => {
    const params = new URLSearchParams('draft=true');
    addProductSearch(params, 'ĐỎ C819');
    expect(Array.from(params.values())).toEqual(['true', 'ĐỎ C819', 'ĐỎ C819', ' do', ' c819']);
    addProductSearch(params, '  ');
    expect(params.size).toBe(5);
  });
});

describe('English translation assistance', () => {
  const text = { root: { children: [{ type: 'paragraph', children: [{ type: 'text', text: 'Gỗ' }] }] } };
  const doc = {
    name: { vi: 'Giường', en: 'Bed' }, code: 'C819', seo: { title: { vi: 'Gỗ', en: ' ' } },
    content: { vi: text, en: { root: { children: [{ type: 'paragraph', children: [] }] } } },
    layout: [{ id: 'abc', items: [{ id: 'nested', label: { vi: 'Mẫu' } }] }],
    absent: { vi: '' }, image: 28,
  };
  it('counts only translated leaves with a Vietnamese source, including blocks and rich text', () => {
    expect(missingTranslations(doc).map((x) => x.path)).toEqual(['seo.title', 'content', 'layout.0.items.0.label']);
  });
  it('never overwrites live edits, missing form fields or reordered rows', () => {
    const fields = { 'seo.title': { value: 'Already typed' }, 'layout.0.id': { value: 'abc' },
      'layout.0.items.0.id': { value: 'moved' }, 'layout.0.items.0.label': { value: '' } };
    expect(availableTranslations(missingTranslations(doc), fields)).toEqual([]);
    fields['layout.0.items.0.id'].value = 'nested';
    expect(availableTranslations(missingTranslations(doc), fields)).toMatchObject([{ value: 'Mẫu' }]);
  });
});
