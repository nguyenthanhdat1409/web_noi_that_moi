import * as React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterAll, expect, it, vi } from 'vitest';
import Link from './Link';
import { LocaleProvider } from './LocaleProvider';

vi.mock('next/navigation', () => ({ useRouter: () => ({}) }));
vi.stubGlobal('React', React);
afterAll(() => vi.unstubAllGlobals());

const html = (href: string, locale: 'vi' | 'en') => {
  const props = { locale, children: React.createElement(Link, { href }, 'x') };
  return renderToStaticMarkup(React.createElement(LocaleProvider, props));
};

it.each(['vi', 'en'] as const)('thương hiệu có website riêng mở thẳng website ở tab mới (%s)', (locale) => {
  expect(html('/thuong-hieu/men-goi-nhung', locale)).toMatch(/target="_blank".*href="https:\/\/mengoinhung\.com\/"/);
  expect(html('/thuong-hieu/black-or-white', locale)).toContain('href="http://blackorwhite.vietazco.com/"');
});

it('link khác giữ nguyên', () => {
  expect(html('/thuong-hieu/thuong-hieu-khac', 'en')).toContain('href="/en/brands/thuong-hieu-khac"');
  expect(html('/thuong-hieu', 'vi')).toBe('<a href="/thuong-hieu">x</a>');
});
