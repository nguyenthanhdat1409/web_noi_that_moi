// Chip lọc = chữ thường, mục đang chọn gạch chân (Figma "Chip/…", Đạt sửa 17/12/2026).
import { afterAll, describe, expect, it } from 'vitest';
import { closeBrowser, css, openPage } from './helpers';

afterAll(closeBrowser);

describe('Chip lọc dạng chữ', () => {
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
});
