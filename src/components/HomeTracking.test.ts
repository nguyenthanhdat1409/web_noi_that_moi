import React, { createElement as h } from 'react';
import { renderToStaticMarkup as render } from 'react-dom/server';
import { expect, it, vi } from 'vitest';
import { Hero, NewArrivals, RoomsGrid } from './HomeSections';
import HomeShowroom from './home/HomeShowroom';
import { HERO_DEFAULT } from '@/data/home';
vi.mock('gsap', () => ({ gsap: { registerPlugin: () => {} } }));
vi.mock('gsap/ScrollTrigger', () => ({ ScrollTrigger: {} }));
vi.mock('./i18n/Link', () => ({ default: 'a' }));
vi.mock('./OpenStatus', () => ({ default: () => null }));
vi.mock('./NewArrivalsRail', () => ({ default: () => null }));
vi.mock('./AnimatedSection', () => ({ RevealSection: 'div', RevealHeading: 'h2' }));
vi.mock('./ImageSlot', () => ({ default: ({ fit }: { fit: string }) => h('img', { 'data-fit': fit }) }));
vi.stubGlobal('React', React);

it('renders the original hero copy and collection action', () => {
  const html = render(h(Hero, { data: HERO_DEFAULT }));
  expect(html).toContain('Khám phá bộ sưu tập');
  expect(html).toContain('kicker-full');
  expect(html).toContain('lead-full');
  expect(html).toContain('<h1');
  expect(html.match(/class="hero-dot[ "]/g)).toHaveLength(4);
});
it('shows a single new arrivals heading', () => {
  const data = { heading: 'Sản phẩm mới', items: [], viewAll: { label: 'Xem', href: '/san-pham' } };
  const html = render(h(NewArrivals, { data }));
  expect(html).toContain('Sản phẩm mới');
  expect(html).not.toContain('Hàng mới về');
});
it('keeps room links accessible without captions', () => {
  const data = { heading: 'Chọn theo phòng', kicker: 'Theo phòng', viewAll: null, rooms: [{ title: 'Phòng ăn', href: '/phong-an', img: '', note: 'test' }] };
  const html = render(h(RoomsGrid, { data }));
  expect(html).toContain('>Phòng<');
  expect(html).toContain('aria-label="Phòng ăn"');
  expect(html).toContain('href="/phong-an"');
  expect(html).not.toMatch(/room-tile-text|Chọn theo phòng/);
});
it('fills the showroom frame and keeps directions without booking', () => {
  const data = { site: { directions: '/map' } } as React.ComponentProps<typeof HomeShowroom>['data'];
  const html = render(h(HomeShowroom, { data, img: '/test.jpg', locale: 'vi' }));
  expect(html).toContain('fit="cover"');
  expect(html).toContain('Showroom - Linh');
  expect(html).toContain('href="/map"');
  expect(html).not.toMatch(/Đặt lịch|Ghé showroom/);
});
