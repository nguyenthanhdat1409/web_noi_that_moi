import { NextRequest } from 'next/server';
import { describe, expect, it } from 'vitest';
import { middleware } from './middleware';
import { BYPASS_COOKIE, PREVIEW_COOKIE, PREVIEW_HEADER, PREVIEW_PARAM, previewScope } from './lib/draftPreviewScope';

const deadline = String(Date.now() + 60_000);
function request(path: string, cookie = '', headers = {}) {
  return middleware(new NextRequest('https://example.org' + path, { headers: { cookie, ...headers } }));
}
const scope = (expires = deadline) =>
  `${BYPASS_COOKIE}=test; ${PREVIEW_COOKIE}=${encodeURIComponent(previewScope('/san-pham/ghe', expires))}`;

describe('public routing', () => {
  it('defaults to Vietnamese and does not personalize the cacheable response', () => {
    const result = request('/san-pham/ghe', '', { 'accept-language': 'en-US' });
    expect(result.headers.get('x-middleware-rewrite')).toBe('https://example.org/vi/san-pham/ghe');
    for (const name of ['set-cookie', 'cache-control', 'x-middleware-override-headers']) expect(result.headers.has(name)).toBe(false);
  });

  it.each([['/', '/en'], ['/san-pham/ghe?q=x', '/en/products/ghe?q=x'], ['/gio-hang', '/en/cart'], ['/thanh-toan', '/en/checkout']])(
    'uses the remembered locale on %s without caching the redirect', (from, to) => {
      const result = request(from, 'lf-locale=en');
      expect(result.headers.get('location')).toBe('https://example.org' + to);
      expect(result.status).toBe(307);
      expect(result.headers.get('cache-control')).toContain('private');
      expect(request(from, 'lf-locale=vi').status).toBe(200);
    });

  it('keeps explicit English paths public', () => {
    const result = request('/en/products/ghe', 'lf-locale=en');
    expect(result.headers.get('x-middleware-rewrite')).toBe('https://example.org/en/san-pham/ghe');
    expect(result.headers.has('cache-control')).toBe(false);
  });
});

describe('preview navigation', () => {
  it('matches the page, deadline and cookies before passing the private header', () => {
    const result = request(`/san-pham/ghe?${PREVIEW_PARAM}=${deadline}`, scope() + '; lf-locale=en');
    expect(result.headers.get('x-middleware-request-' + PREVIEW_HEADER)).toBe(deadline);
    expect(result.headers.get('cache-control')).toContain('no-store');
    expect(result.headers.has('set-cookie')).toBe(false);
  });
  it.each([
    ['/san-pham/ghe', scope()],
    [`/san-pham/ban?${PREVIEW_PARAM}=${deadline}`, scope()],
    ['/san-pham/ghe?lf-preview=123', scope('123')],
    ['/gio-hang', BYPASS_COOKIE + '=old'],
  ])('strips preview before rendering %s and expires stale cookies', (path, cookie) => {
    const result = request(path, cookie, { [PREVIEW_HEADER]: deadline });
    expect(result.headers.has('x-middleware-request-' + PREVIEW_HEADER)).toBe(false);
    expect(result.headers.get('x-middleware-request-cookie') || '').not.toContain(BYPASS_COOKIE);
    for (const name of [BYPASS_COOKIE, PREVIEW_COOKIE]) expect(result.cookies.get(name)?.value).toBe('');
  });
  it('does not end preview when Next prefetches another page', () => {
    const result = request('/san-pham/ban', scope(), { 'next-router-prefetch': '1' });
    expect(result.headers.has('set-cookie')).toBe(false);
    expect(result.headers.get('x-middleware-request-cookie') || '').not.toContain(BYPASS_COOKIE);
  });
});
