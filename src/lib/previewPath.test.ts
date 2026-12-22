import { describe, expect, it } from 'vitest';
import { validPreviewPath } from './previewPath';

describe('validPreviewPath', () => {
  it.each(['/', '/san-pham/ghe-go_01', '/cam-hung/mẫu-bàn/', '/gioi-thieu', '/en/products/table'])(
    'cho phép đường dẫn nội bộ %s',
    (path) => expect(validPreviewPath(path)).toBe(true),
  );

  it.each([
    '', 'san-pham/ghe', 'https://example.org', '//example.org', '/\\example.org', '/a//b',
    '/a/../b', '/./b', '/%2Fexample.org', '/%5Cexample.org', '/a/%2e%2e/b',
    '/admin', '/ADMIN/users', '/Api/preview', '/_next/static', '/a?b=1', '/a#b', '/a\nb',
  ])('từ chối đường dẫn không hợp lệ %j', (path) => expect(validPreviewPath(path)).toBe(false));
});
