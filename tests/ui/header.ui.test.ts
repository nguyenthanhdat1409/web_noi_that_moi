// Header + top bar theo Figma "Header/Desktop / Hi-fi" và "Header/Mobile / Hi-fi" (Đạt sửa 17/12/2026).
import { afterAll, describe, expect, it } from 'vitest';
import { box, closeBrowser, css, openPage } from './helpers';

afterAll(closeBrowser);

describe('Top bar', () => {
  it('nền nâu gỗ #2E241D, chữ kem #F1E6D6, cao 36px', async () => {
    const p = await openPage('/');
    expect(await css(p, '.topbar', ['background-color', 'color'])).toEqual({ 'background-color': 'rgb(46, 36, 29)', color: 'rgb(241, 230, 214)' });
    expect(Math.round((await box(p, '.topbar')).height)).toBe(36);
    await p.close();
  });
  it('máy tính: số điện thoại + nút ngôn ngữ nằm trong top bar, bên phải', async () => {
    const p = await openPage('/');
    const bar = await box(p, '.topbar');
    const phone = await box(p, '.topbar a[href^="tel:"]');
    expect(phone.x).toBeGreaterThan(bar.width / 2);
    expect(await p.locator('.topbar .locale-choice [aria-current]').innerText()).toBe('VI');
    const en = p.locator('.topbar .locale-choice a');
    expect(await en.innerText()).toBe('EN');
    await en.click();
    await p.waitForURL('**/en');
    expect(await p.locator('.topbar .locale-choice [aria-current]').innerText()).toBe('EN');
    expect((await p.context().cookies()).find(c => c.name === 'lf-locale')?.value).toBe('en');
    await p.close();
  });
});

describe('Header máy tính (1440px)', () => {
  it('logo căn giữa ở hàng trên, menu căn giữa ở hàng dưới', async () => {
    const p = await openPage('/');
    const logo = await box(p, '.header .logo');
    const nav = await box(p, '.header nav.nav');
    expect(Math.abs(logo.x + logo.width / 2 - 720)).toBeLessThan(4);
    expect(Math.abs(nav.x + nav.width / 2 - 720)).toBeLessThan(4);
    expect(nav.y).toBeGreaterThan(logo.y + logo.height - 1);
    await p.close();
  });
  it('chỉ mục có menu con hiện mũi tên xổ', async () => {
    const p = await openPage('/');
    expect(await p.locator('.header button.nav-link svg:visible').count()).toBe(await p.locator('.header button.nav-link').count());
    expect(await p.locator('.header a.nav-link svg').count()).toBe(0);
    await p.close();
  });
  it('mega menu nền kem var(--bg)', async () => {
    const p = await openPage('/');
    expect((await css(p, '.mega', ['background-color']))['background-color']).toBe('rgb(251, 248, 243)');
    await p.close();
  });
});

describe('Header điện thoại (390px)', () => {
  it('menu + tìm kiếm bên trái, logo giữa, giỏ hàng bên phải', async () => {
    const p = await openPage('/', 390, 844);
    const menu = await box(p, '.header button.nav-narrow');
    const logo = await box(p, '.header .logo');
    const cart = await box(p, '.header .cart-btn:not(.wish-btn)');
    expect(menu.x).toBeLessThan(60);
    expect(Math.abs(logo.x + logo.width / 2 - 195)).toBeLessThan(12);
    expect(cart.x).toBeGreaterThan(300);
    // Lề ngang 16px theo Figma: tính theo icon (svg), không theo nút 44px.
    const menuIcon = await box(p, '.header button.nav-narrow svg');
    const cartIcon = await box(p, '.header .cart-btn:not(.wish-btn) svg');
    expect(menuIcon.x).toBeGreaterThanOrEqual(10);
    expect(menuIcon.x).toBeLessThanOrEqual(22);
    const right = 390 - (cartIcon.x + cartIcon.width);
    expect(right).toBeGreaterThanOrEqual(10);
    expect(right).toBeLessThanOrEqual(22);
    await p.close();
  });
});

describe('Header 390px: nút không chồng nhau', () => {
  it('khoảng cách giữa các icon liền kề >= 4px (nút 44px chồng tối đa 20px)', async () => {
    const p = await openPage('/', 390, 844);
    const sel = ['.header button.nav-narrow', '.header .hsearch .icon-btn', '.header .wish-btn', '.header .cart-btn:not(.wish-btn)'];
    const bs = [];
    for (const s of sel) bs.push(await box(p, s));
    for (let i = 1; i < bs.length; i++) expect(bs[i].x - (bs[i - 1].x + bs[i - 1].width)).toBeGreaterThanOrEqual(-12);
    await p.close();
  });
  it('.sp-clear 40x40', async () => {
    const p = await openPage('/tim-kiem?q=ghe', 390, 844);
    const b = await box(p, '.sp-clear');
    expect(Math.round(b.width)).toBe(40);
    expect(Math.round(b.height)).toBe(40);
    await p.close();
  });
});
