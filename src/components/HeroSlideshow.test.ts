// @vitest-environment happy-dom
import React, { act, createElement } from 'react';
import { createRoot } from 'react-dom/client';
import { readFileSync } from 'node:fs';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { HERO_DEFAULT } from '@/data/home';
import Hero from './HeroAnimated';

vi.mock('gsap', () => ({ gsap: { registerPlugin: vi.fn(), set: vi.fn(), to: vi.fn(), fromTo: vi.fn() } }));
vi.mock('gsap/ScrollTrigger', () => ({ ScrollTrigger: {} }));
vi.mock('./i18n/Link', () => ({ default: 'a' }));
vi.mock('./ImageSlot', () => ({ default: ({ src }: { src: string }) => createElement('img', { src: src || undefined }) }));


const custom = [1, 2, 3, 4].map(n => ({ src: '/slide-' + n + '.webp', alt: '' }));
let host: HTMLDivElement;
let root: ReturnType<typeof createRoot>;
let style: HTMLStyleElement;

beforeEach(() => {
  vi.stubGlobal('React', React);
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  vi.useFakeTimers();
  host = document.createElement('div');
  document.body.append(host);
  root = createRoot(host);
  style = document.createElement('style');
  // Vitest skips CSS by default. Apply the global rules and scope this module to the hero.
  style.textContent = readFileSync('src/app/(frontend)/globals.css', 'utf8') + '\n' +
    readFileSync('src/components/HeroAnimated.module.css', 'utf8').replace(/:global\(([^)]+)\)/g, '$1');
  document.head.append(style);
});

afterEach(() => {
  act(() => root.unmount());
  host.remove();
  style.remove();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

function renderHero(slides?: typeof custom, reduced = false) {
  const media = window.matchMedia.bind(window);
  vi.stubGlobal('matchMedia', (query: string) => {
    const result = media(query);
    if (query === '(prefers-reduced-motion: reduce)') {
      Object.defineProperty(result, 'matches', { value: reduced });
    }
    return result;
  });
  const props = slides ? { data: { ...HERO_DEFAULT, slides } } : {};
  act(() => root.render(createElement(Hero, props)));
}

function visible(selector: string) {
  const el = host.querySelector<HTMLElement>('.hero-copy ' + selector)!;
  expect(el, selector).toBeTruthy();
  for (let node: HTMLElement | null = el; node && node !== host; node = node.parentElement) {
    const css = getComputedStyle(node);
    expect(node.hidden || node.getAttribute('aria-hidden') === 'true').toBe(false);
    expect(css.display).not.toBe('none');
    expect(css.visibility).not.toBe('hidden');
    expect(css.opacity).not.toBe('0');
  }
  expect(el.textContent?.trim()).toBeTruthy();
  return el;
}

it('shows the kicker, heading and description', () => {
  renderHero();
  expect(visible('.kicker-full').textContent).toBe(HERO_DEFAULT.kicker);
  const heading = visible('h1');
  const [first, second] = HERO_DEFAULT.heading.split('*');
  expect(heading.textContent).toContain(first.trim());
  expect(heading.textContent).toContain(second);
  expect(visible('.lead-full').textContent).toBe(HERO_DEFAULT.subheading);
});

it('starts the emphasized heading phrase on a new line', () => {
  renderHero();
  const emphasis = visible('h1 :is(i, em)');
  expect(emphasis.textContent).toBe(HERO_DEFAULT.heading.split('*')[1]);
  expect(emphasis.previousElementSibling?.matches('br') ||
    getComputedStyle(emphasis).display === 'block').toBe(true);
});

it('shows only the collection CTA in the hero copy', () => {
  renderHero();
  expect(host.querySelectorAll('.hero-copy a, .hero-copy button')).toHaveLength(1);
  expect(visible('a').getAttribute('href')).toBe('/bo-suu-tap');
});

const advance = (ms: number) => act(() => { vi.advanceTimersByTime(ms); });
const active = () => [...host.querySelectorAll('.hero-dot')].findIndex(
  dot => dot.getAttribute('aria-pressed') === 'true',
);

function images() {
  act(() => { window.dispatchEvent(new Event('load')); });
  advance(3000);
  return [...host.querySelectorAll('.hero-slides img')].map(img => img.getAttribute('src'));
}

it.each([
  { source: 'defaults', slides: undefined },
  { source: 'empty CMS', slides: [] },
  { source: 'blank CMS image', slides: [{ src: '', alt: '' }] },
])('renders four distinct fallback images for $source', ({ slides }) => {
  renderHero(slides);
  expect(host.querySelectorAll('.hero-dot')).toHaveLength(4);
  const sources = images();
  expect(sources).toHaveLength(4);
  expect(new Set(sources.filter(Boolean)).size).toBe(4);
});

it('uses valid CMS images in order without padding with defaults', () => {
  renderHero([{ src: '', alt: '' }, ...custom]);
  expect(images()).toEqual(custom.map(slide => slide.src));
});

function swipeLeft() {
  const slides = host.querySelector('.hero-slides')!;
  act(() => {
    slides.dispatchEvent(Object.assign(new Event('touchstart', { bubbles: true }), { touches: [{ clientX: 200 }] }));
    slides.dispatchEvent(Object.assign(new Event('touchend', { bubbles: true }), { changedTouches: [{ clientX: 40 }] }));
  });
}

it('advances every five seconds and wraps around', () => {
  renderHero(custom);
  expect(active()).toBe(0);
  for (const index of [0, 1, 2]) {
    advance(4999);
    expect(active()).toBe(index);
    advance(1);
    expect(active()).toBe((index + 1) % custom.length);
  }
});

it('continues autoplay five seconds after a swipe', () => {
  renderHero(custom);
  advance(2000);
  swipeLeft();
  expect(active()).toBe(1);
  advance(4999);
  expect(active()).toBe(1);
  advance(1);
  expect(active()).toBe(2);
});

it('allows swiping without autoplay under reduced motion', () => {
  renderHero(custom, true);
  advance(5000);
  expect(active()).toBe(0);
  swipeLeft();
  expect(active()).toBe(1);
  advance(5000);
  expect(active()).toBe(1);
});
