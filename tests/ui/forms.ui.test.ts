// Ô nhập / select / thanh tìm kiếm kiểu gạch chân theo Figma "Row/Select/Search" (Đạt sửa 17/12/2026).
import { afterAll, describe, expect, it } from 'vitest';
import type { Page } from 'playwright';
import { box, closeBrowser, css, openPage } from './helpers';

afterAll(closeBrowser);

const PROPS = ['border-top-width', 'border-left-width', 'border-right-width', 'border-bottom-width', 'border-bottom-style', 'border-bottom-color', 'background-color', 'border-top-left-radius', 'border-bottom-right-radius', 'padding-left', 'padding-right'];

async function expectUnderline(p: Page, selector: string) {
  const s = await css(p, selector, PROPS);
  expect(s['border-top-width']).toBe('0px');
  expect(s['border-left-width']).toBe('0px');
  expect(s['border-right-width']).toBe('0px');
  expect(s['border-bottom-width']).toBe('1px');
  expect(s['border-bottom-style']).toBe('solid');
  expect(s['border-bottom-color']).toBe('rgb(35, 28, 23)');
  expect(s['background-color']).toBe('rgba(0, 0, 0, 0)');
  expect(s['border-top-left-radius']).toBe('0px');
  expect(s['border-bottom-right-radius']).toBe('0px');
  return s;
}

describe('Ô nhập kiểu gạch chân', () => {
  it('/lien-he: ô nhập trong form đặt lịch (modal) cao 46px, không padding ngang', async () => {
    const p = await openPage('/lien-he');
    await p.locator('.fab-main').click(); // nút nổi "Liên hệ" mở menu, rồi chọn Đặt lịch
    await p.locator('.fab-item').filter({ hasText: /đặt lịch/i }).click();
    await p.waitForSelector('.form-grid input', { state: 'visible' });
    await p.waitForTimeout(600); // chờ hiệu ứng mở modal
    const s = await expectUnderline(p, '.form-grid input');
    expect(s['padding-left']).toBe('0px');
    expect(s['padding-right']).toBe('0px');
    expect(Math.round((await box(p, '.form-grid input')).height)).toBe(46);
    await p.close();
  });
  it('/thanh-toan: ô nhập cao 48px (bỏ qua nếu trang không hiện form khi giỏ trống)', async () => {
    const p = await openPage('/thanh-toan');
    if ((await p.locator('.co-field input:visible').count()) === 0) { await p.close(); return; }
    const s = await expectUnderline(p, '.co-field input');
    expect(s['padding-left']).toBe('0px');
    expect(Math.round((await box(p, '.co-field input')).height)).toBe(48);
    await p.close();
  });
  it('/tim-kiem?q=ghe: thanh tìm kiếm cao 64px (mobile 52px), chữ 20px Medium', async () => {
    const p = await openPage('/tim-kiem?q=ghe');
    await expectUnderline(p, '.sp-bar');
    expect(Math.round((await box(p, '.sp-bar')).height)).toBe(64);
    expect(await css(p, '.sp-bar input', ['font-size', 'font-weight'])).toEqual({ 'font-size': '20px', 'font-weight': '500' });
    await p.close();
    const m = await openPage('/tim-kiem?q=ghe', 390, 844);
    expect(Math.round((await box(m, '.sp-bar')).height)).toBe(52);
    await m.close();
  });
  it('/san-pham: nút chọn "Sắp xếp" cao 44px, chữ 14px Medium, căn hai đầu', async () => {
    const p = await openPage('/san-pham');
    const s = await expectUnderline(p, '.sortm-btn');
    expect(s['padding-left']).toBe('0px');
    expect(Math.round((await box(p, '.sortm-btn')).height)).toBe(44);
    expect(await css(p, '.sortm-btn', ['justify-content', 'font-size', 'font-weight'])).toEqual({ 'justify-content': 'space-between', 'font-size': '14px', 'font-weight': '500' });
    await p.close();
  });
});

describe('Ô nhập trên điện thoại (chống iOS tự phóng to)', () => {
  it('390px: chữ gõ trong ô tìm 404 và ô tìm trên header là 16px', async () => {
    const p = await openPage('/khong-co-trang-nay', 390, 844);
    expect((await css(p, '.notfound-search input', ['font-size']))['font-size']).toBe('16px');
    await p.locator('.header .hsearch .icon-btn').click();
    await p.waitForSelector('.hsearch-form input');
    expect((await css(p, '.hsearch-form input', ['font-size']))['font-size']).toBe('16px');
    await p.close();
  });
});
