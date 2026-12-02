import { describe, expect, it } from 'vitest';
import { pickAssignee } from './pick';

describe('pickAssignee', () => {
  const sales = [
    { id: 3, open: 5, lastAssignedAt: '2026-12-01T10:00:00Z' },
    { id: 4, open: 2, lastAssignedAt: '2026-12-02T09:00:00Z' },
    { id: 5, open: 2, lastAssignedAt: '2026-12-01T08:00:00Z' },
  ];
  it('ưu tiên người đang phụ trách khách cũ (nếu vẫn là nhân viên)', () => {
    expect(pickAssignee({ previous: [null, 3], staffIds: [1, 3, 4, 5], sales })).toBe(3);
    expect(pickAssignee({ previous: [99], staffIds: [1, 3, 4, 5], sales })).toBe(5); // 99 đã nghỉ
  });
  it('không có khách cũ → Sale ít việc nhất, hoà thì người lâu chưa được giao', () => {
    expect(pickAssignee({ staffIds: [3, 4, 5], sales })).toBe(5);
    expect(pickAssignee({ staffIds: [3, 4], sales: sales.slice(0, 2) })).toBe(4);
  });
  it('chưa có Sale → để trống cho Admin', () => {
    expect(pickAssignee({ staffIds: [1], sales: [] })).toBeNull();
  });
});
