import { describe, expect, it } from 'vitest';
import { COLUMNS } from '../import/columns';
import { autoMap, importOptions, makePreset, mappedRows, outputTable, reusePreset } from './importMapping';

describe('product import mapping', () => {
  it('recognizes all template columns, normalized headers and aliases', () => {
    const map = autoMap(COLUMNS.map(c => c.header + ' *'));
    COLUMNS.forEach(({ key }, index) => expect(map[key]).toBe(index));
    expect(autoMap([' MA SP *', 'Giá từ (VNĐ)', 'salePrice', 'ẢNH'])).toEqual({
      code: 0, priceFrom: 1, salePrice: 2, images: 3,
    });
    expect(autoMap(['SKU', 'Mã sản phẩm'])).toEqual({});
  });

  it('restores manual choices by header after reordering and rejects ambiguous matches', () => {
    const preset = makePreset(' Shop ', ['ID', 'Cost'], { code: 0, price: 1 });
    expect(preset.name).toBe('Shop');
    expect(reusePreset(['Cost', 'ID', 'Tên sản phẩm'], preset)).toEqual({ code: 1, price: 0 });
    expect(() => reusePreset(['ID', 'ID', 'Cost'], preset)).toThrow();
    expect(() => reusePreset(['ID'], preset)).toThrow();
    expect(() => makePreset('Shop', ['ID', 'ID'], { code: 0 })).toThrow();
  });

  it('restricts price updates even with stale mappings and uploaded files', () => {
    const rows = mappedRows('price', { code: 0, name: 1, price: 2, images: 3 }, [['001', 'A', '100', 'b.jpg']], false);
    expect(rows).toEqual([{ code: '001', price: '100' }]);
    expect(outputTable('price', rows, { '001': ['c.jpg'] })).toEqual([['Mã sản phẩm', 'Giá (VNĐ)'], ['001', '100']]);
    expect(importOptions('price', 'draft')).toEqual({ mode: 'update', operation: 'price', publishMode: 'draft' });
  });

  it('supports ZIP-only rows and preserves unmatched Excel filenames', () => {
    expect(importOptions('images', 'published').mode).toBe('update');
    expect(outputTable('images', [{ code: 'A' }, { code: 'B', images: 'old.jpg', price: '15' }],
      { A: ['saved-1.jpg', 'saved-2.jpg'] })).toEqual([
      ['Mã sản phẩm', 'Ảnh'], ['A', 'saved-1.jpg, saved-2.jpg'], ['B', 'old.jpg'],
    ]);
  });

  it('validates manual selections and rejects missing data', () => {
    expect(() => mappedRows('create', { code: 0 }, [['A']], false)).toThrow(/tên/);
    expect(() => mappedRows('update', { code: 0, name: 0 }, [['A']], false)).toThrow(/một trường/);
    expect(() => mappedRows('price', { code: 0, name: 1 }, [['A', 'B']], false)).toThrow();
    expect(() => mappedRows('images', { code: 0, images: 1 }, [['', 'a.jpg']], false)).toThrow(/thiếu mã/);
    expect(mappedRows('images', { code: 0 }, [['A']], true)).toEqual([{ code: 'A' }]);
    for (const op of ['create', 'update', 'upsert'] as const) expect(importOptions(op, 'draft').mode).toBe(op);
  });
});
