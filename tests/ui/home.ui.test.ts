// Trang chủ theo Figma Hi-fi "01 Trang chủ" (Đạt, 17/12/2026): desktop 1440 (node 5:2), điện thoại 390 (node 5:333).
import { afterAll, describe, expect, it } from 'vitest';
import type { Page } from 'playwright';
import { box, closeBrowser, css, openPage } from './helpers';

afterAll(closeBrowser);

const WHITE = 'rgb(255, 255, 255)';
const near = (a: number, b: number, tol = 4) => expect(Math.abs(a - b)).toBeLessThanOrEqual(tol);

async function sectionByHeading(p: Page, text: string) {
  const sel = `main section:has(h2:text-is("${text}"))`;
  await p.locator(sel).first().scrollIntoViewIfNeeded();
  return sel;
}

describe('Hero – máy tính 1440', () => {
  it('cao 680px, lớp phủ tối từ trái sang, chữ trắng', async () => {
    const p = await openPage('/');
    near((await box(p, '.hero')).height, 680, 1);
    const v = await css(p, '.hero-veil', ['background-image']);
    expect(v['background-image']).toContain('rgba(31, 23, 18, 0.62)');
    expect(v['background-image']).toContain('to right');
    expect((await css(p, '.hero .display', ['color'])).color).toBe(WHITE);
    expect((await css(p, '.hero .kicker', ['color'])).color).toBe(WHITE);
    expect((await css(p, '.hero .lead', ['color'])).color).toBe(WHITE);
    await p.close();
  });
  it('khối chữ căn giữa theo chiều dọc, chấm slide ở trái dưới dạng vạch 24×3 / 8×3', async () => {
    const p = await openPage('/');
    const hero = await box(p, '.hero');
    const copy = await box(p, '.hero-copy');
    near(copy.y + copy.height / 2, hero.y + hero.height / 2, 8);
    const dot = await box(p, '.hero-dot-active');
    near(dot.width, 24, 1);
    near(dot.height, 3, 1);
    const other = await box(p, '.hero-dot:not(.hero-dot-active)');
    near(other.width, 8, 1);
    near(dot.x, copy.x, 2);
    near(hero.y + hero.height - (dot.y + dot.height), 37, 6);
    await p.close();
  });
  it('thẻ "Sản phẩm nổi bật": hộp trắng bo 12px rộng 340, góc dưới phải, mỗi món 1 hàng ảnh 56px', async () => {
    const p = await openPage('/');
    const s = await css(p, '.hero-picks', ['background-color', 'border-top-left-radius']);
    expect(s['background-color']).toBe(WHITE);
    expect(s['border-top-left-radius']).toBe('12px');
    const hero = await box(p, '.hero');
    const picks = await box(p, '.hero-picks');
    near(picks.width, 340, 2);
    near(hero.y + hero.height - (picks.y + picks.height), 56, 6);
    const inner = await box(p, '.hero-in');
    const pad = parseFloat((await css(p, '.hero-in', ['padding-right']))['padding-right']);
    near(picks.x + picks.width, inner.x + inner.width - pad, 2);
    const img = await box(p, '.hero-picks .pick-img');
    near(img.width, 56, 1);
    near(img.height, 56, 1);
    const rows = await p.$$eval('.hero-picks .pick', (els) => els.map((e) => e.getBoundingClientRect().top));
    expect(rows.length).toBeGreaterThan(1);
    expect(rows[1]).toBeGreaterThan(rows[0] + 50);
    expect((await css(p, '.hero-picks .kicker', ['color'])).color).toBe('rgb(181, 83, 47)');
    await p.close();
  });
});

describe('Hero – điện thoại 390', () => {
  it('cao 600px, chữ trắng đè lên ảnh, lớp phủ tối từ trên xuống', async () => {
    const p = await openPage('/', 390, 844);
    near((await box(p, '.hero')).height, 600, 1);
    near((await box(p, '.hero-slides')).height, 600, 1);
    const v = await css(p, '.hero-veil', ['display', 'background-image']);
    expect(v.display).not.toBe('none');
    expect(v['background-image']).toContain('rgba(31, 23, 18, 0.62)');
    expect((await css(p, '.hero .display', ['color'])).color).toBe(WHITE);
    const hero = await box(p, '.hero');
    const copy = await box(p, '.hero-copy');
    near(hero.y + hero.height - (copy.y + copy.height), 40, 6);
    const btn = await box(p, '.hero .actions .btn');
    near(btn.width, 358, 2);
    const dot = await box(p, '.hero-dot-active');
    near(dot.width, 24, 1);
    expect(dot.y).toBeGreaterThan(copy.y + copy.height);
    near(dot.x, 16, 1);
    await p.close();
  });
});

describe('Chọn theo phòng – máy tính', () => {
  it('ô nhỏ: tên 22px, không hiện "Xem …"; ô lớn: luôn hiện "Xem …"', async () => {
    const p = await openPage('/');
    await p.locator('.room-grid').scrollIntoViewIfNeeded();
    expect((await css(p, '.room-tile:nth-child(3) .room-tile-name', ['font-size']))['font-size']).toBe('22px');
    expect((await css(p, '.room-tile:nth-child(3) .room-tile-cta', ['display'])).display).toBe('none');
    expect((await css(p, '.room-tile:nth-child(1) .room-tile-cta', ['opacity'])).opacity).toBe('1');
    expect((await css(p, '.room-tile:nth-child(1) .room-tile-name', ['font-size']))['font-size']).toBe('34px');
    await p.close();
  });
});

describe('Sản phẩm mới – điện thoại', () => {
  it('dưới carousel: "n / tổng" bên trái + 2 nút tròn 40px ‹ › bên phải', async () => {
    const p = await openPage('/', 390, 844);
    await p.locator('.new-rail-nav').scrollIntoViewIfNeeded();
    const pos = await box(p, '.new-rail-nav .new-rail-pos');
    const prev = await box(p, '.new-rail-nav button[data-dir="prev"]');
    const next = await box(p, '.new-rail-nav button[data-dir="next"]');
    near(prev.width, 40, 1);
    near(prev.height, 40, 1);
    near(pos.x, 16, 2);
    near(next.x + next.width, 374, 2);
    expect((await css(p, '.new-rail-nav button[data-dir="next"]', ['border-top-left-radius', 'background-color'])))
      .toEqual({ 'border-top-left-radius': '20px', 'background-color': WHITE });
    // Figma điện thoại: chỉ 1 nút "Xem tất cả hàng mới" dưới carousel, không lặp link ở đầu khối.
    expect(await p.locator('main section:has(.new-rail-nav) .section-head .link-more').isVisible()).toBe(false);
    await p.close();
  });
});

describe('Ghé showroom', () => {
  it('máy tính: nền #F3ECE1, 2 cột (chữ trái, ảnh phải 656×400 bo 14px), có trạng thái mở cửa, nút đặt lịch + chỉ đường', async () => {
    const p = await openPage('/');
    const sec = await sectionByHeading(p, 'Ghé showroom 67 Xuân Thuỷ');
    expect((await css(p, sec, ['background-color']))['background-color']).toBe('rgb(243, 236, 225)');
    // Figma: 560 | 64 | 656 trong khung 1280; khung nội dung của site hẹp hơn (--wrap 1280 gồm lề 32px) → giữ tỉ lệ cột và tỉ lệ ảnh.
    const img = await box(p, `${sec} .home-showroom-img`);
    const inner = await box(p, `${sec} .home-showroom-in`);
    const pad = parseFloat((await css(p, `${sec} .home-showroom-in`, ['padding-left']))['padding-left']);
    near(img.width, ((inner.width - 2 * pad - 64) * 656) / 1216, 3);
    near(img.height / img.width, 400 / 656, 0.01);
    expect((await css(p, `${sec} .home-showroom-img`, ['border-top-left-radius']))['border-top-left-radius']).toBe('14px');
    const h2 = await box(p, `${sec} h2`);
    expect(h2.x).toBeLessThan(img.x);
    expect(await p.locator(`${sec} .status`).count()).toBe(1);
    expect(await p.locator(`${sec} .btn-primary`).count()).toBe(1);
    const dir = p.locator(`${sec} a.btn-ghost`);
    expect(await dir.getAttribute('href')).toMatch(/google\.[a-z.]+\/maps/);
    await p.close();
  });
  it('điện thoại: ảnh ở trên, 2 nút rộng hết khung', async () => {
    const p = await openPage('/', 390, 844);
    const sec = await sectionByHeading(p, 'Ghé showroom 67 Xuân Thuỷ');
    const img = await box(p, `${sec} .home-showroom-img`);
    const h2 = await box(p, `${sec} h2`);
    expect(img.y).toBeLessThan(h2.y);
    near(img.width, 358, 2);
    near((await box(p, `${sec} .btn-primary`)).width, 358, 2);
    near((await box(p, `${sec} a.btn-ghost`)).width, 358, 2);
    await p.close();
  });
});

describe('Hỏi đáp', () => {
  it('máy tính: khối "Câu hỏi thường gặp" rộng 880, câu đầu mở sẵn, câu hỏi 17px', async () => {
    const p = await openPage('/');
    const sec = await sectionByHeading(p, 'Câu hỏi thường gặp');
    const items = p.locator(`${sec} details`);
    expect(await items.count()).toBeGreaterThanOrEqual(4);
    expect(await items.first().getAttribute('open')).not.toBeNull();
    expect(await items.nth(1).getAttribute('open')).toBeNull();
    near((await box(p, `${sec} .home-faq-list`)).width, 880, 2);
    expect((await css(p, `${sec} summary`, ['font-size']))['font-size']).toBe('17px');
    expect((await css(p, `${sec} details`, ['border-top-color']))['border-top-color']).toBe('rgb(231, 222, 208)');
    await p.close();
  });
  it('điện thoại: câu hỏi 15px', async () => {
    const p = await openPage('/', 390, 844);
    const sec = await sectionByHeading(p, 'Câu hỏi thường gặp');
    expect((await css(p, `${sec} summary`, ['font-size']))['font-size']).toBe('15px');
    await p.close();
  });
});

describe('Đã xem gần đây – trang chủ', () => {
  const seed = async (w: number) => {
    const p = await openPage('/', w, 900);
    await p.evaluate(() => localStorage.setItem('lf-recent-v1', JSON.stringify(['1', '2', '3', '4', '5', '7'])));
    await p.reload({ waitUntil: 'networkidle' });
    await p.locator('.recent').scrollIntoViewIfNeeded();
    await p.waitForSelector('.recent .pcell');
    return p;
  };
  it('máy tính: chỉ 4 thẻ, 1 hàng', async () => {
    const p = await seed(1440);
    const tops = await p.$$eval('.recent .pcell', (els) => els.map((e) => Math.round(e.getBoundingClientRect().top)));
    expect(tops.length).toBe(4);
    expect(new Set(tops).size).toBe(1);
    await p.close();
  });
  it('điện thoại: lưới 2 cột (không cuộn ngang)', async () => {
    const p = await seed(390);
    const a = await box(p, '.recent .pcell:nth-child(1)');
    const b = await box(p, '.recent .pcell:nth-child(2)');
    near(a.y, b.y, 1);
    near(a.width, 173, 3);
    await p.close();
  });
});
