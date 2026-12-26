// @vitest-environment happy-dom
import React, { act, createElement } from 'react';
import { createRoot } from 'react-dom/client';
import { expect, it, vi } from 'vitest';
import { HERO_DEFAULT } from '@/data/home';
import Hero from './HeroAnimated';

vi.mock('gsap', () => ({ gsap: { registerPlugin: vi.fn(), set: vi.fn(), to: vi.fn(), fromTo: vi.fn() } }));
vi.mock('gsap/ScrollTrigger', () => ({ ScrollTrigger: {} }));
vi.mock('./i18n/Link', () => ({ default: 'a' }));
vi.mock('./ImageSlot', () => ({ default: ({ src }: { src: string }) => createElement('img', { src }) }));

it('cycles configured CMS banners and supports manual swipe', () => {
  vi.stubGlobal('React', React);
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  vi.useFakeTimers();
  const host = document.createElement('div');
  const root = createRoot(host);
  try {
    act(() => root.render(createElement(Hero, { data: { ...HERO_DEFAULT, slides: [1, 2, 3, 4].map(n => ({ src: '/slide-' + n + '.webp', alt: '' })) } })));
    const dots = host.querySelectorAll<HTMLButtonElement>('.hero-dot');
    const active = () => [...dots].findIndex(d => d.getAttribute('aria-pressed') === 'true');
    expect(dots.length).toBe(4);
    expect(host.querySelector('.actions a')?.getAttribute('href')).toBe(HERO_DEFAULT.buttons[0].href);
    for (const i of [1, 2, 3, 0]) {
      act(() => vi.advanceTimersByTime(5000));
      expect(active()).toBe(i);
    }
    const slides = host.querySelector('.hero-slides')!;
    act(() => {
      slides.dispatchEvent(Object.assign(new Event('touchstart', { bubbles: true }), { touches: [{ clientX: 200 }] }));
      slides.dispatchEvent(Object.assign(new Event('touchend', { bubbles: true }), { changedTouches: [{ clientX: 40 }] }));
    });
    expect(active()).toBe(1);
    act(() => vi.advanceTimersByTime(5000));
    expect(active()).toBe(1);
  } finally {
    act(() => root.unmount());
    vi.useRealTimers();
    vi.unstubAllGlobals();
  }
});
