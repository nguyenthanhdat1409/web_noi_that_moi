// @vitest-environment happy-dom
import type { DetachedWindowAPI } from 'happy-dom';
import React, { createElement as h, act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import RoomHero from './RoomHero';
import ProductCell from './ProductCard';
import ImageSlot from './ImageSlot';

vi.mock('next/link', () => ({ default: 'a' }));
vi.mock('next/image', () => ({
  default: ({ src, alt, onLoad, onError, style }: React.ImgHTMLAttributes<HTMLImageElement>) =>
    h('img', { src, alt, onLoad, onError, style }),
}));
vi.mock('./cart/QuickAdd', () => ({ default: () => null }));

let host: HTMLElement;
let root: Root;
beforeEach(() => {
  vi.stubGlobal('React', React);
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  host = document.createElement('div');
  root = createRoot(host);
});
afterEach(() => {
  act(() => root.unmount());
  vi.unstubAllGlobals();
});

it('retries the original and then shows a brand mark without admin sizing', () => {
  act(() => root.render(h(ImageSlot, { src: '/small', fallback: ['/full'], alt: '', sizes: '100vw' })));
  const fail = () => act(() => { host.querySelector('img')!.dispatchEvent(new Event('error')); });
  fail();
  expect(host.querySelector('img')?.getAttribute('src')).toBe('/full');
  fail();
  expect(host.textContent).toBe('Linh’s');
  expect(host.querySelector('img')).toBeNull();
});

it.each([390, 768, 1366, 1440])('selects the intended cover breakpoint at %i px', width => {
  const { happyDOM } = window as typeof window & { happyDOM: DetachedWindowAPI };
  happyDOM.setViewport({ width, height: 900 });
  act(() => root.render(h(RoomHero, {
    desktop: { src: '/desktop', portrait: true, position: '12% 33%' },
    mobile: { src: '/phone', position: '14% 11%' }, children: 'Living room',
  })));
  const source = host.querySelector('source')!;
  expect(window.matchMedia(source.media).matches).toBe(width === 390);
  expect(source.getAttribute('srcset')).toBe('/phone');
  expect(host.querySelector('img')?.getAttribute('src')).toBe('/desktop');
  expect(host.querySelector('header')?.dataset.split).toBe('true');
  expect(host.querySelector('header')?.style.getPropertyValue('--mobile-focus')).toBe('14% 11%');
});

it('keeps sale pricing and wishlist interactive, requesting the second image only on hover', async () => {
  const request = vi.fn().mockResolvedValue({ ok: true, json: async () => ({
    id: 123, _status: 'published', featuredImage: { url: '/one' }, gallery: [{ url: '/two' }],
  }) });
  vi.stubGlobal('fetch', request);
  act(() => root.render(h(ProductCell, { p: {
    id: '123', name: 'Bed', code: 'B123', material: 'Oak', img: '/one', alt: '', href: '/san-pham/bed',
    status: 'Mới về', price: '100', oldPrice: '200', discount: 50,
  } })));
  expect(host.querySelector('.pcell-meta')?.textContent).toBe('B123 · Oak');
  expect(host.querySelector('s')?.textContent).toBe('200');
  const heart = host.querySelector('button.heart') as HTMLButtonElement;
  act(() => heart.click());
  expect(heart.getAttribute('aria-pressed')).toBe('true');
  expect(request).not.toHaveBeenCalled();
  await act(async () => {
    host.querySelector('article')!.dispatchEvent(new PointerEvent('pointerover', { bubbles: true, pointerType: 'mouse' }));
  });
  expect(request).toHaveBeenCalledTimes(1);
  expect(Array.from(host.querySelectorAll('img'), img => img.getAttribute('src'))).toEqual(['/one', '/two']);
});

it('keeps one photo on hover when the hover photo is turned off (homepage new arrivals)', async () => {
  const request = vi.fn();
  vi.stubGlobal('fetch', request);
  act(() => root.render(h(ProductCell, { noHoverPhoto: true, p: {
    id: '124', name: 'Bed', code: 'B124', material: 'Oak', img: '/one', alt: '', href: '/san-pham/bed', status: 'Mới về',
  } })));
  await act(async () => {
    host.querySelector('article')!.dispatchEvent(new PointerEvent('pointerover', { bubbles: true, pointerType: 'mouse' }));
  });
  expect(request).not.toHaveBeenCalled();
  expect(Array.from(host.querySelectorAll('img'), img => img.getAttribute('src'))).toEqual(['/one']);
});
