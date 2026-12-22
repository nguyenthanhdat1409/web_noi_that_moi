import { beforeEach, describe, expect, it, vi } from 'vitest';
import { GET as exit } from '@/app/(frontend)/api/exit-preview/route';
import { BYPASS_COOKIE, PREVIEW_COOKIE, PREVIEW_HEADER, PREVIEW_PARAM } from './draftPreviewScope';
import { GET } from '@/app/(frontend)/api/preview/route';
import ProductPage, { generateMetadata } from '@/app/(frontend)/[lang]/san-pham/[slug]/page';

const { auth, draftMode, headers, getPayload, getProductPage, enable, disable, jar } = vi.hoisted(() => ({
  auth: vi.fn(),
  draftMode: vi.fn(),
  headers: vi.fn(),
  getPayload: vi.fn(),
  getProductPage: vi.fn(),
  enable: vi.fn(),
  disable: vi.fn(),
  jar: { get: vi.fn(), set: vi.fn(), delete: vi.fn() },
}));

vi.mock('next/headers', () => ({ draftMode, headers, cookies: async () => jar }));
vi.mock('next/navigation', () => ({ redirect: (url: string) => { throw new Error('redirect ' + url); }, notFound: () => { throw new Error('404'); } }));
vi.mock('payload', () => ({ getPayload }));
vi.mock('@payload-config', () => ({ default: {} }));
vi.mock('@/lib/cms', () => ({ getPayloadClient: getPayload, getSiteData: async () => ({ site: {} }) }));
vi.mock('@/lib/catalog', () => ({ getProductPage }));
vi.mock('@/components/i18n/Link', () => ({ default: vi.fn() }));
vi.mock('@/components/ProductCard', () => ({ default: vi.fn() }));
vi.mock('@/components/ProductDetail', () => ({ default: vi.fn() }));
vi.mock('@/components/recent/RecentlyViewed', () => ({ default: vi.fn() }));
vi.mock('@/components/RichText', () => ({ default: vi.fn() }));

const admin = { id: 1, collection: 'users', roles: ['admin'] };
const requestHeaders = new Headers({ cookie: 'preview=test' });
const props = { params: Promise.resolve({ lang: 'vi', slug: 'ghe' }) };

beforeEach(() => {
  vi.resetAllMocks();
  requestHeaders.set(PREVIEW_HEADER, String(Date.now() + 60000));
  draftMode.mockResolvedValue({ isEnabled: true, enable, disable });
  headers.mockResolvedValue(requestHeaders);
  getPayload.mockResolvedValue({ auth });
  auth.mockResolvedValue({ user: null });
  getProductPage.mockResolvedValue(null);
});

describe('Quyền xem nháp', () => {
  it('không đọc headers hoặc xác thực khi tắt preview, giữ ISR', async () => {
    draftMode.mockResolvedValue({ isEnabled: false });
    await generateMetadata(props);
    expect(getProductPage).toHaveBeenCalledWith('ghe', false, 'vi');
    expect(headers).not.toHaveBeenCalled();
    expect(getPayload).not.toHaveBeenCalled();
  });

  it('chặn bật preview khi phiên hết hạn', async () => {
    const response = await GET(new Request('https://example.org/api/preview?path=/san-pham/ghe'));
    expect(response.status).toBe(401);
    expect(enable).not.toHaveBeenCalled();
  });

  it('cookie preview còn nhưng phiên đã hết hạn thì cả metadata và trang chỉ đọc bản công khai', async () => {
    await generateMetadata(props);
    await expect(ProductPage(props)).rejects.toThrow('404');
    expect(getProductPage.mock.calls).toEqual([['ghe', false, 'vi'], ['ghe', false, 'vi']]);
  });

  it('kiểm tra lại khi phiên admin hết hạn giữa hai yêu cầu', async () => {
    auth.mockResolvedValueOnce({ user: admin });
    await generateMetadata(props);
    await generateMetadata(props);
    expect(auth).toHaveBeenCalledWith({ headers: requestHeaders });
    expect(getProductPage.mock.calls).toEqual([['ghe', true, 'vi'], ['ghe', false, 'vi']]);
  });

  it.each([{ ...admin, roles: ['sale'] }, { ...admin, collection: 'customers' }])(
    'không cho tài khoản ngoài nhóm quản trị xem nháp (%j)',
    async (user) => {
      auth.mockResolvedValue({ user });
      await generateMetadata(props);
      expect(getProductPage).toHaveBeenCalledWith('ghe', false, 'vi');
    },
  );

  it('chỉ đọc bản công khai nếu xác thực lỗi', async () => {
    auth.mockRejectedValue(new Error('Session unavailable'));
    await generateMetadata(props);
    expect(getProductPage).toHaveBeenCalledWith('ghe', false, 'vi');
  });
});

describe('Draft scope', () => {
  it('limits both cookies and redirects to the localized preview only', async () => {
    auth.mockResolvedValue({ user: admin });
    jar.get.mockReturnValue({ value: 'test-bypass' });
    await expect(GET(new Request('https://example.org/api/preview?path=/san-pham/ghe&locale=en')))
      .rejects.toThrow(/redirect \/en\/products\/ghe\?lf-preview=\d+$/);
    const options = expect.objectContaining({ httpOnly: true, maxAge: 1800, path: '/', secure: true });
    expect(enable).toHaveBeenCalledOnce();
    expect(jar.set).toHaveBeenCalledWith(BYPASS_COOKIE, 'test-bypass', options);
    expect(jar.set).toHaveBeenCalledWith(PREVIEW_COOKIE, expect.stringMatching(/^\d+:\/en\/products\/ghe$/), options);
  });

  it.each(['', 'expired', String(Date.now() - 1), String(Date.now() + 3600000)])('rejects missing or invalid scope %s', async (value) => {
    requestHeaders.set(PREVIEW_HEADER, value);
    auth.mockResolvedValue({ user: admin });
    await generateMetadata(props);
    expect(getProductPage).toHaveBeenCalledWith('ghe', false, 'vi');
    expect(auth).not.toHaveBeenCalled();
  });

  it.each([
    [`/san-pham/ghe?${PREVIEW_PARAM}=123&page=4`, '/san-pham/ghe?page=4'],
    ['/\\example.net', '/'], ['//example.net', '/'], ['/a/..//example.net', '/'],
  ])('clears both cookies and returns to a public local URL %s', async (path, expected) => {
    await expect(exit(new Request('https://example.org/api/exit-preview?path=' + encodeURIComponent(path))))
      .rejects.toEqual(new Error('redirect ' + expected));
    expect(disable).toHaveBeenCalledOnce();
    expect(jar.delete).toHaveBeenCalledWith(PREVIEW_COOKIE);
  });
});
