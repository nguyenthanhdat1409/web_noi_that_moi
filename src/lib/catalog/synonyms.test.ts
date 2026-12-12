import { describe, expect, it } from 'vitest';
import { normalizeQuery } from './facets';
import { buildProductWhere, EMPTY_FILTERS } from './filters';

describe('normalizeQuery (bug sheet STT 20)', () => {
  it('đổi "ghế thư giãn" / "ghế bành" / armchair thành "ghe don"', () => {
    expect(normalizeQuery('Ghế thư giãn')).toBe('ghe don');
    expect(normalizeQuery('ghe banh go')).toBe('ghe don go');
    expect(normalizeQuery('Armchair')).toBe('ghe don');
  });
  it('không đổi từ khác hoặc từ chỉ khớp một phần', () => {
    expect(normalizeQuery('ghế ăn')).toBe('ghe an');
    expect(normalizeQuery('banh')).toBe('banh');
  });
  it('buildProductWhere tìm theo tên danh mục', () => {
    const where = JSON.stringify(buildProductWhere({ ...EMPTY_FILTERS, q: 'ghế bành' }));
    expect(where).toContain('" ghe"');
    expect(where).toContain('" don"');
    expect(where).not.toContain('" banh"');
  });
});
