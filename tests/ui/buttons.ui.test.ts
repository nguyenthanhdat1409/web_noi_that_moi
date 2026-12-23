// Nút phụ = link chữ gạch chân theo Figma "Button/…" (Đạt sửa 17/12/2026).
import { afterAll, describe, expect, it } from 'vitest';
import type { Page } from 'playwright';
import { closeBrowser, css, openPage } from './helpers';

afterAll(closeBrowser);

const PROPS = ['border-top-width', 'border-top-style', 'background-color', 'border-top-left-radius', 'text-transform', 'text-decoration-line', 'font-size', 'font-weight', 'letter-spacing', 'color', 'padding-top', 'padding-left'];

async function expectTextLink(p: Page, selector: string, color = 'rgb(35, 28, 23)') {
  const s = await css(p, selector, PROPS);
  expect(s['border-top-width'] === '0px' || s['border-top-style'] === 'none').toBe(true);
  expect(s['background-color']).toBe('rgba(0, 0, 0, 0)');
  expect(s['border-top-left-radius']).toBe('0px');
  expect(s['text-transform']).toBe('uppercase');
  expect(s['text-decoration-line']).toBe('underline');
  expect(s['font-size']).toBe('13px');
  expect(s['font-weight']).toBe('500');
  expect(parseFloat(s['letter-spacing'])).toBeCloseTo(2.34, 1);
  expect(s['color']).toBe(color);
  expect(s['padding-top']).toBe('14px');
  expect(s['padding-left']).toBe('16px');
}

describe('Nút phụ dạng link gạch chân', () => {
  it('/lien-he: "Chat Zalo"', async () => {
    const p = await openPage('/lien-he');
    await expectTextLink(p, 'a.btn-ghost[href*="zalo"]');
    await p.close();
  });
  it('/cam-hung: nút phụ "Xem tất cả sản phẩm"', async () => {
    const p = await openPage('/cam-hung');
    await expectTextLink(p, 'main .btn-ghost');
    await p.close();
  });
  it('/san-pham: nút phụ đầu tiên (Xem thêm / Xoá lọc) nếu có', async () => {
    const p = await openPage('/san-pham');
    const n = await p.locator('main .btn-ghost:visible').count();
    if (n > 0) await expectTextLink(p, 'main .btn-ghost:visible');
    await p.close();
  });
  it('/ve-chung-toi: nút phụ trong nội dung', async () => {
    const p = await openPage('/ve-chung-toi');
    // Nút trên nền tối (btn-outline-light) giữ chữ trắng để đọc được.
    await expectTextLink(p, 'main .btn-ghost, main .btn-outline-light', 'rgb(255, 255, 255)');
    await p.close();
  });
  it('footer điện thoại (390px): "Chỉ đường" gạch chân, "Gọi" cạnh nhau cách 24px', async () => {
    const p = await openPage('/', 390, 844);
    const s = await css(p, '.footer-btns a:nth-child(2)', ['text-decoration-line', 'text-transform', 'font-size', 'letter-spacing', 'border-top-width', 'background-color']);
    expect(s['text-decoration-line']).toBe('underline');
    expect(s['text-transform']).toBe('uppercase');
    expect(s['font-size']).toBe('13px');
    expect(parseFloat(s['letter-spacing'])).toBeCloseTo(2.34, 1);
    expect(s['border-top-width']).toBe('0px');
    expect(s['background-color']).toBe('rgba(0, 0, 0, 0)');
    const g = await css(p, '.footer-btns', ['column-gap']);
    expect(g['column-gap']).toBe('24px');
    const call = await css(p, '.footer-btns a:nth-child(1)', ['text-decoration-line', 'background-color']);
    expect(call['text-decoration-line']).toBe('underline');
    expect(call['background-color']).toBe('rgba(0, 0, 0, 0)');
    await p.close();
  });
});

describe('Nút "Mua ngay"', () => {
  it('/san-pham/ban-an-c852: giữ dạng nút viền 1px', async () => {
    const p = await openPage('/san-pham/ban-an-c852');
    await p.locator('.pd-opt .chip').first().click();
    const s = await css(p, '.btn-buy-now', ['border-top-width', 'text-decoration-line']);
    expect(s['border-top-width']).toBe('1px');
    expect(s['text-decoration-line']).toBe('none');
    await p.close();
  });
  it('/ve-chung-toi 390px: nút phụ giữ 13px, giãn chữ .18em', async () => {
    const p = await openPage('/ve-chung-toi', 390, 844);
    const s = await css(p, '.vct-showroom-actions .btn-ghost, .vct-showroom-actions .btn-outline-light', ['font-size', 'letter-spacing']);
    expect(s['font-size']).toBe('13px');
    expect(s['letter-spacing']).toBe('2.34px');
    await p.close();
  });
});
