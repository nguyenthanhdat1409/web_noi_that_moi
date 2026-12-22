import type { Where } from 'payload';

// Trạng thái hiển thị là 'mock' khi provider = mock, kể cả các log trước khi có enum này.
// Giữ nguyên các nhóm AND/OR của bộ lọc admin và không thay đổi truy vấn gốc.
export function emailLogWhere(where: Where): Where {
  const result = { ...where };
  if (Array.isArray(where.and)) result.and = where.and.map(emailLogWhere);
  if (Array.isArray(where.or)) result.or = where.or.map(emailLogWhere);

  const status = where.status;
  if (!status || Array.isArray(status)) return result;
  const comparisons = Object.entries(status);
  if (!comparisons.length || comparisons.some(([op]) => !['equals', 'not_equals', 'in', 'not_in'].includes(op))) {
    return result;
  }

  const includesMock = comparisons.every(([op, value]) => {
    const values = Array.isArray(value) ? value : String(value).split(',');
    const matches = values.includes('mock');
    return op === 'not_equals' || op === 'not_in' ? !matches : matches;
  });
  delete result.status;
  const byStatus: Where = { and: [{ provider: { not_equals: 'mock' } }, { status }] };
  const filter: Where = includesMock ? { or: [{ provider: { equals: 'mock' } }, byStatus] } : byStatus;
  return Object.keys(result).length ? { and: [result, filter] } : filter;
}
