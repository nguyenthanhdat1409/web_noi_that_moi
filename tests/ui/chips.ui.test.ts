// Chip lọc = chữ thường, mục đang chọn gạch chân (Figma "Chip/…", Đạt sửa 17/12/2026).
import { afterAll, describe, expect, it } from 'vitest';
import { closeBrowser, css, openPage } from './helpers';

afterAll(closeBrowser);

const PROPS = ['border-top-width', 'border-bottom-width', 'border-bottom-style', 'border-bottom-color', 'background-color', 'border-top-left-radius', 'padding-top', 'padding-left', 'font-size', 'font-weight', 'color'];

describe('Chip lọc dạng chữ', () => {
  it('/phong-cach/duong-dai: chip chưa chọn không viền, không nền, padding 8px 0, chữ 13px', async () => {
    const p = await openPage('/phong-cach/duong-dai');
    const s = await css(p, '.chips-row .chip[aria-pressed="false"]', PROPS);
    expect(s['border-top-width']).toBe('0px');
    expect(s['border-bottom-color']).toBe('rgba(0, 0, 0, 0)'); // chỉ chừa chỗ, không thấy
    expect(s['background-color']).toBe('rgba(0, 0, 0, 0)');
    expect(s['border-top-left-radius']).toBe('0px');
    expect(s['padding-left']).toBe('0px');
    expect(s['padding-top']).toBe('8px');
    expect(s['font-size']).toBe('13px');
    expect(s['font-weight']).toBe('500');
    expect(s['color']).toBe('rgb(35, 28, 23)');
    await p.close();
  });
  it('/phong-cach/duong-dai: chip đang chọn gạch chân 1px var(--ink), không nền', async () => {
    const p = await openPage('/phong-cach/duong-dai');
    const s = await css(p, '.chips-row .chip[aria-pressed="true"]', PROPS);
    expect(s['border-bottom-width']).toBe('1px');
    expect(s['border-bottom-style']).toBe('solid');
    expect(s['border-bottom-color']).toBe('rgb(35, 28, 23)');
    expect(s['background-color']).toBe('rgba(0, 0, 0, 0)');
    expect(s['color']).toBe('rgb(35, 28, 23)');
    await p.close();
  });
  it('/phong-cach/duong-dai: bấm chip khác (Có sẵn) thì chip đó được gạch chân', async () => {
    const p = await openPage('/phong-cach/duong-dai');
    const chip = p.locator('.chips-row .chip[aria-pressed="false"]').first();
    await chip.click();
    await p.waitForSelector('.chips-row .chip[aria-pressed="true"]');
    const s = await css(p, '.chips-row .chip[aria-pressed="true"]', PROPS);
    expect(s['border-bottom-width']).toBe('1px');
    expect(s['background-color']).toBe('rgba(0, 0, 0, 0)');
    await p.close();
  });
  it('/phong-cach/duong-dai: khoảng cách giữa chip 20px', async () => {
    const p = await openPage('/phong-cach/duong-dai');
    const s = await css(p, '.chips-row', ['column-gap']);
    expect(s['column-gap']).toBe('20px');
    await p.close();
  });
  it('mega menu: lối tắt cách nhau 24px, chữ 13px', async () => {
    const p = await openPage('/');
    const g = await css(p, '.mega-shortcuts', ['column-gap']);
    expect(g['column-gap']).toBe('24px');
    const s = await p.$eval('.mega-shortcuts .mega-item', (el) => { const c = getComputedStyle(el); return { fs: c.fontSize, fw: c.fontWeight }; });
    expect(s.fs).toBe('13px');
    expect(s.fw).toBe('500');
    await p.close();
  });
});

describe('Chọn biến thể sản phẩm giữ dạng nút viền', () => {
  it('/san-pham/ban-an-c852: chip biến thể có viền 1px và bo tròn', async () => {
    const p = await openPage('/san-pham/ban-an-c852');
    const s = await css(p, '.pd-opt .chip', ['border-top-width', 'border-top-left-radius', 'background-color']);
    expect(s['border-top-width']).toBe('1px');
    expect(parseFloat(s['border-top-left-radius'])).toBeGreaterThanOrEqual(10);
    await p.close();
  });
  it('390px: chip lọc cao tối thiểu 40px', async () => {
    const p = await openPage('/phong-cach/duong-dai', 390, 844);
    expect(Math.round((await p.locator('.chips-row .chip').first().boundingBox())!.height)).toBeGreaterThanOrEqual(40);
    await p.close();
  });
});
