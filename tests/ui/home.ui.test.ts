import { afterAll, describe, expect, it } from 'vitest';
import type { Page } from 'playwright';
import { box, closeBrowser, css, openPage } from './helpers';

afterAll(closeBrowser);

const near = (a: number, b: number, tolerance = 2) => expect(Math.abs(a - b)).toBeLessThanOrEqual(tolerance);

async function checkHero(p: Page, width: number, height: number) {
  const hero = await box(p, '.hero');
  near(hero.width, width);
  near(hero.height, width < 768 ? height * 0.7 : Math.max(500, width * 0.4792));
  expect((await css(p, '.hero-veil', ['background-image']))['background-image']).toContain('linear-gradient');
  expect((await css(p, '.hero h1', ['color'])).color).toBe('rgb(255, 255, 255)');
  await expect.poll(() => p.locator('.hero-slide').first().locator('img').evaluate(
    (img: HTMLImageElement) => img.complete && img.naturalWidth > 0,
  )).toBe(true);
  const slides = await p.locator('.hero-slide').count();
  expect(await p.locator('.hero-dot').count()).toBe(slides > 1 ? slides : 0);
  expect(await p.locator('.hero-dot-active').count()).toBe(slides > 1 ? 1 : 0);

  const copy = await box(p, '.hero-copy');
  const action = await box(p, '.hero .actions .btn');
  expect(action.height).toBeGreaterThanOrEqual(width === 390 ? 47 : 48);
  expect(action.y + action.height).toBeLessThanOrEqual(hero.y + hero.height);
  if (width === 390) near(action.width, width - 32);
  if (width < 1024) {
    expect(await p.locator('.hero-picks').isVisible()).toBe(false);
  } else if (await p.locator('.hero-picks').count()) {
    const picks = await box(p, '.hero-picks');
    expect(picks.x).toBeGreaterThanOrEqual(copy.x + copy.width);
    expect(picks.width).toBeLessThanOrEqual(305);
    near(hero.y + hero.height - picks.y - picks.height, 36);
    near((await box(p, '.hero-picks .pick-img')).width, 46);
  }
}

async function checkRooms(p: Page, width: number) {
  const tiles = p.locator('.room-grid a.room-tile');
  expect(await tiles.count()).toBe(5);
  const rooms = await tiles.evaluateAll((nodes) => nodes.map((node) => {
    const { x, y, width, height } = node.getBoundingClientRect();
    return { x, y, width, height, href: node.getAttribute('href'), name: node.querySelector('.room-tile-name')?.textContent };
  }));
  expect(new Set(rooms.map(r => r.href)).size).toBe(5);
  for (const [i, room] of rooms.entries()) {
    expect(room.href).toMatch(/^\//);
    expect(room.name).toMatch(/\S/);
    near(room.height, room.width * 0.75);
    expect(await tiles.nth(i).locator('.room-tile-note').isVisible()).toBe(true);
    if (width === 390) {
      near(room.width, width - 32);
      if (i) expect(room.y).toBeGreaterThan(rooms[i - 1].y + rooms[i - 1].height);
    } else {
      const first = rooms[i < 2 ? 0 : 2];
      near(room.y, first.y);
      near(room.width, first.width);
      if (i === 2) expect(room.y).toBeGreaterThan(rooms[0].y + rooms[0].height);
      else if (i) expect(room.x).toBeGreaterThan(rooms[i - 1].x + rooms[i - 1].width);
    }
  }
}

async function checkArrivals(p: Page, width: number) {
  const section = 'main section:has(.new-head-more)';
  const grid = section + ' .pgrid';
  const cards = p.locator(grid + ' > .pcell');
  const total = await cards.count();
  expect(total).toBeGreaterThan(0);
  const rail = width < 1024 && total >= 4;
  expect(await p.locator(section + ' .new-head-more').isVisible()).toBe(width >= 1024);
  expect(await p.locator(section + ' .new-more a').isVisible()).toBe(width < 1024);
  expect(await p.locator(section + ' .new-rail-nav').isVisible()).toBe(rail);
  if (total < 4) {
    expect(await p.locator(section + ' :is(.new-rail, .new-rail-pos, .new-rail-btn)').count()).toBe(0);
  }
  const visible = p.locator(grid + ' > .pcell:visible');
  expect(await visible.count()).toBe(width >= 1024 ? Math.min(4, total) : total);
  const bounds = await box(p, grid);
  expect(bounds.x).toBeGreaterThanOrEqual(-1);
  expect(bounds.x + bounds.width).toBeLessThanOrEqual(width + 1);
  const first = await box(p, grid + ' .pcell');
  const horizontal = total === 1 && width >= 560;
  const photo = await box(p, grid + ' .pcell-img');
  near(photo.height, photo.width * (horizontal ? 0.75 : 1.25));
  if (horizontal) expect((await box(p, grid + ' .pcell-name')).x).toBeGreaterThan(photo.x + photo.width);
  if (!rail && (width >= 768 || total === 1)) {
    const row = await visible.evaluateAll(nodes => nodes.map(node => {
      const { y, right, width, height } = node.getBoundingClientRect();
      return { y, right, width, height };
    }));
    near(first.x, bounds.x);
    near(row[row.length - 1].right, bounds.x + bounds.width);
    for (const card of row) {
      near(card.y, first.y);
      near(card.width, first.width);
      near(card.height, first.height);
    }
  }
  if (rail) {
    const track = p.locator(grid);
    const nav = p.locator(section + ' .new-rail-nav');
    await expect.poll(() => nav.locator('.new-rail-pos').innerText()).toBe(`1 / ${total}`);
    expect(await nav.locator('[data-dir="prev"]').isDisabled()).toBe(true);
    await nav.locator('[data-dir="next"]').click();
    await expect.poll(() => track.evaluate(el => el.scrollLeft)).toBeGreaterThan(first.width / 2);
  }
  for (const card of await visible.all()) {
    expect(await card.locator('.pcell-name a').innerText()).toMatch(/\S/);
    expect(await card.locator('.price, .price-contact').isVisible()).toBe(true);
    const frame = card.locator('.pcell-img');
    await frame.scrollIntoViewIfNeeded();
    await expect.poll(() => frame.evaluate(el => {
      const img = el.querySelector<HTMLImageElement>(':scope > img');
      return img ? img.complete && img.naturalWidth > 0 && ['cover', 'contain'].includes(getComputedStyle(img).objectFit)
        : el.textContent?.includes('Linh’s');
    }), { timeout: 10000 }).toBe(true);
  }
}

async function checkShowroom(p: Page, width: number) {
  expect(await p.locator('.home-faq, #home-faq-h, .home-faq-list').count()).toBe(0);
  const schemas = await p.locator('script[type="application/ld+json"]').allTextContents();
  expect(schemas.join('')).not.toContain('FAQPage');
  const showroom = await box(p, '.home-showroom');
  const footer = await box(p, 'footer.footer');
  near(footer.y, showroom.y + showroom.height);
  const photo = await box(p, '.home-showroom-img');
  near(photo.height, photo.width * 9 / 16);
  const heading = await box(p, '.home-showroom h2');
  if (width < 1024) expect(photo.y + photo.height).toBeLessThan(heading.y);
  else expect(photo.x).toBeGreaterThan(heading.x + heading.width);
  expect(await p.locator('.home-showroom-status').isVisible()).toBe(true);
  expect(await p.locator('.home-showroom a.btn-ghost').getAttribute('href')).toMatch(/google\.[a-z.]+\/maps|maps\.app\.goo\.gl/);
  for (const button of ['.btn-primary', '.btn-ghost']) {
    const action = await box(p, '.home-showroom ' + button);
    expect(action.height).toBeGreaterThanOrEqual(48);
    if (width === 390) near(action.width, width - 32);
  }
}

describe('Trang chủ', () => {
  it.each([[390, 844], [768, 1024], [1366, 768], [1440, 900]])('bố cục %i × %i', async (width, height) => {
    const p = await openPage('/', width, height);
    try {
      expect(await p.locator('.recent').count()).toBe(0);
      await checkHero(p, width, height);
      await checkRooms(p, width);
      await checkArrivals(p, width);
      await checkShowroom(p, width);
      expect(await p.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    } finally {
      await p.close();
    }
  });

  it.each([390, 1440])('/en – mặc định ẩn FAQ ở %i px', async width => {
    const p = await openPage('/en', width, 900);
    try {
      expect(await p.locator('html').getAttribute('lang')).toMatch(/^en/);
      await checkShowroom(p, width);
    } finally {
      await p.close();
    }
  });

  it.each([390, 1440])('đã xem gần đây – giới hạn 4 thẻ ở %i px', async width => {
    const p = await openPage('/', width, 900);
    try {
      const ids = ['101', '102', '103', '104', '105'];
      await p.route('**/api/catalog?ids=*', route => {
        const requested = new URL(route.request().url()).searchParams.get('ids')!.split(',');
        return route.fulfill({ json: { items: requested.map(id => ({
          id, name: 'Ghế ' + id, href: '/san-pham/ghe-' + id, img: '/images/hero.webp', alt: 'Ghế',
        })) } });
      });
      await p.evaluate(ids => localStorage.setItem('lf-recent-v1', JSON.stringify(ids)), ids);
      await p.reload({ waitUntil: 'networkidle' });
      const cards = p.locator('.recent-home .pcell');
      await cards.first().waitFor();
      expect(await cards.locator('.card-title').allTextContents()).toEqual(ids.slice(0, 4).map(id => 'Ghế ' + id));
      const tops = await cards.evaluateAll(nodes => nodes.map(node => Math.round(node.getBoundingClientRect().top)));
      expect(new Set(tops).size).toBe(width === 390 ? 2 : 1);
      expect(await p.locator('.recent-rail').evaluate(el => el.scrollWidth <= el.clientWidth)).toBe(true);
    } finally {
      await p.close();
    }
  });
});
