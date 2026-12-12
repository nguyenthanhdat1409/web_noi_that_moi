import { describe, expect, it } from 'vitest';
import { compactValue, diff, MAX_VALUE_CHARS, mergeChanges } from './auditLog';

describe('auditLog diff', () => {
  it('không có thay đổi → undefined (không ghi nhật ký)', () => {
    expect(diff({ name: 'A', updatedAt: '1' }, { name: 'A', updatedAt: '2' })).toBeUndefined();
  });

  it('ghi trường đổi, kể cả _status (xuất bản)', () => {
    expect(diff({ name: 'A', _status: 'draft' }, { name: 'B', _status: 'published' })).toEqual({
      name: { from: 'A', to: 'B' },
      _status: { from: 'draft', to: 'published' },
    });
  });

  it('giá trị dài chỉ ghi tóm tắt', () => {
    const long = 'x'.repeat(MAX_VALUE_CHARS + 10);
    expect(compactValue(long)).toMatch(/đã lược/);
    expect(compactValue(Array.from({ length: 80 }, (_, i) => ({ code: `C${i}` })))).toBe('(danh sách 80 mục, đã lược)');
    expect(compactValue(12)).toBe(12);
  });
});

describe('auditLog mergeChanges (autosave)', () => {
  it('giữ from cũ nhất, to mới nhất', () => {
    expect(mergeChanges({ name: { from: 'A', to: 'B' } }, { name: { from: 'B', to: 'C' }, code: { from: 1, to: 2 } })).toEqual({
      name: { from: 'A', to: 'C' },
      code: { from: 1, to: 2 },
    });
  });

  it('trường quay về giá trị ban đầu thì bỏ', () => {
    expect(mergeChanges({ name: { from: 'A', to: 'B' } }, { name: { from: 'B', to: 'A' } })).toBeUndefined();
  });
});
