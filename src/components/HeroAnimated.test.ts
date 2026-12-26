import React, { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { expect, it, vi } from 'vitest';
import { HERO_DEFAULT } from '@/data/home';
import Hero from './HeroAnimated';

vi.mock('gsap', () => ({ gsap: { registerPlugin: () => {} } }));
vi.mock('gsap/ScrollTrigger', () => ({ ScrollTrigger: {} }));
vi.mock('./i18n/Link', () => ({ default: 'a' }));
vi.mock('./ImageSlot', () => ({ default: () => null }));

it('shows only the collection CTA over the slides and keeps an accessible heading', () => {
  vi.stubGlobal('React', React);
  try {
    const slides = [1, 2, 3, 4].map(n => ({ src: '/slide-' + n + '.webp', alt: '' }));
    const html = renderToStaticMarkup(createElement(Hero, { data: { ...HERO_DEFAULT, slides } }));
    expect(html).toContain('<h1 class="sr-only">Nội thất gỗ mang hồn Đông Dương</h1>');
    expect(html).not.toMatch(/kicker|hero-picks|class="lead"/);
    expect(html.match(/class="hero-slide"/g)).toHaveLength(4);
    expect(html.match(/<a /g)).toHaveLength(1);
    expect(html).toContain('href="/bo-suu-tap" class="btn btn-primary btn-square">Khám phá bộ sưu tập</a>');
  } finally {
    vi.unstubAllGlobals();
  }
});
