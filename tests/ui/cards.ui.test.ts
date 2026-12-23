// Thẻ sản phẩm, hộp trạng thái trống, footer theo Figma (Đạt sửa 17/12/2026).
import { afterAll, describe, expect, it } from 'vitest';
import { box, closeBrowser, css, openPage } from './helpers';

afterAll(closeBrowser);

describe('Thẻ sản phẩm', () => {
  it('/san-pham: ảnh thẻ không bo góc', async () => {
    const p = await openPage('/san-pham');
    const s = await css(p, '.pcell-img', ['border-top-left-radius', 'border-bottom-right-radius']);
    expect(s['border-top-left-radius']).toBe('0px');
    expect(s['border-bottom-right-radius']).toBe('0px');
    await p.close();
  });
  it('/san-pham: nút yêu thích 44px, không nền, không viền, icon 20px', async () => {
    const p = await openPage('/san-pham');
    const s = await css(p, '.pcell-top .heart', ['background-color', 'box-shadow', 'border-top-width']);
    expect(s['background-color']).toBe('rgba(0, 0, 0, 0)');
    expect(s['box-shadow']).toBe('none');
    const b = await box(p, '.pcell-top .heart');
    expect(Math.round(b.width)).toBe(44);
    expect(Math.round(b.height)).toBe(44);
    const i = await box(p, '.pcell-top .heart svg');
    expect(Math.round(i.width)).toBe(20);
    await p.close();
  });
  it('trang chủ: mọi ảnh thẻ sản phẩm không bo góc (390px)', async () => {
    const p = await openPage('/', 390, 800);
    const radii = await p.$$eval('.pcell-img', (els) => els.map((e) => getComputedStyle(e).borderTopLeftRadius));
    expect(radii.length).toBeGreaterThan(0);
    for (const r of radii) expect(r).toBe('0px');
    await p.close();
  });
});

describe('Hộp trạng thái trống', () => {
  it('/gio-hang: giỏ trống không nền, không viền, không bo góc', async () => {
    const p = await openPage('/gio-hang');
    const s = await css(p, '.cart-empty', ['background-color', 'border-top-width', 'border-top-left-radius']);
    expect(s['background-color']).toBe('rgba(0, 0, 0, 0)');
    expect(s['border-top-width']).toBe('0px');
    expect(s['border-top-left-radius']).toBe('0px');
    await p.close();
  });
  it('/yeu-thich: yêu thích trống không nền, không viền, không bo góc', async () => {
    const p = await openPage('/yeu-thich');
    const s = await css(p, '.pb-empty', ['background-color', 'border-top-width', 'border-top-left-radius']);
    expect(s['background-color']).toBe('rgba(0, 0, 0, 0)');
    expect(s['border-top-width']).toBe('0px');
    expect(s['border-top-left-radius']).toBe('0px');
    await p.close();
  });
  it('/tim-kiem?q=zzzz: không có kết quả không nền, không viền, không bo góc', async () => {
    const p = await openPage('/tim-kiem?q=zzzz');
    const s = await css(p, '.pb-empty, .pb-state', ['background-color', 'border-top-width', 'border-top-left-radius']);
    expect(s['background-color']).toBe('rgba(0, 0, 0, 0)');
    expect(s['border-top-width']).toBe('0px');
    expect(s['border-top-left-radius']).toBe('0px');
    await p.close();
  });
});

describe('Footer', () => {
  it('/ 1440: dòng pháp lý một dòng', async () => {
    const p = await openPage('/');
    const b = await box(p, '.footer-legal-in > span:first-child');
    expect(b.height).toBeLessThan(30);
    await p.close();
  });
});
