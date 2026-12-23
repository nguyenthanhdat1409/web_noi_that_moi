import { describe, expect, it } from 'vitest';
import { warrantyContent, warrantyMonths, warrantySpecs, warrantyText } from './warranty';

describe('shared warranty period', () => {
  const specs = [
    { label: 'Material', value: 'Oak' },
    { label: 'Bảo hành', value: 'Old terms' },
    { label: 'Warranty', value: 'Other terms' },
  ];
  it('keeps existing terms when unset or invalid', () => {
    for (const value of [undefined, null, '', -1, 0, 1.5, NaN, Infinity]) {
      expect(warrantyMonths(value)).toBeNull();
    }
    expect(warrantySpecs(specs, null, 'vi')).toBe(specs);
    expect(warrantyText('Existing terms', null)).toBe('Existing terms');
  });

  it('replaces duplicate warranty rows and adds missing ones in the active language', () => {
    expect(warrantySpecs(specs, warrantyMonths(18), 'en')).toEqual([
      specs[0], { label: 'Warranty', value: '18 months from delivery for manufacturing defects' },
    ]);
    expect(warrantySpecs([], 18, 'vi')).toEqual([{ label: 'Bảo hành', value: '18 tháng từ ngày giao hàng cho lỗi sản xuất' }]);
    expect(warrantySpecs([], 1, 'en')[0].value).toBe('1 month from delivery for manufacturing defects');
  });

  it('substitutes tokens in nested policy text without changing links or cached data', () => {
    const text = '{{warrantyMonths}} tháng / {{warrantyMonths}} months';
    const content = { root: { children: [{ url: text, children: [{ text, format: 1 }] }] } };
    expect(warrantyContent(content, null)).toBe(content);
    expect(warrantyContent(content, 18)?.root.children?.[0]).toEqual({
      url: text, children: [{ text: '18 tháng / 18 months', format: 1 }],
    });
    expect(content.root.children[0].children[0].text).toBe(text);
    expect(warrantyText(text, 1)).toBe('1 tháng / 1 month');
  });
});
