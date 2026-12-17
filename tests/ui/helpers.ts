// Tiện ích cho test giao diện: mở trang bằng Playwright, đọc style đã tính của phần tử.
import { createRequire } from 'node:module';
import type { Browser, Page } from 'playwright';

const require = createRequire(import.meta.url);
// playwright không nằm trong package.json: dùng bản cài sẵn trên máy (global / NODE_PATH) hoặc `npx playwright install chromium`; xem README.
const { chromium } = require('playwright') as typeof import('playwright');

export const BASE = process.env.UI_BASE_URL ?? 'http://localhost:3000';

let browser: Browser | null = null;
export async function openPage(path: string, width = 1440, height = 900): Promise<Page> {
  browser ??= await chromium.launch();
  const page = await browser.newPage({ viewport: { width, height } });
  await page.goto(BASE + path, { waitUntil: 'networkidle', timeout: 120_000 });
  return page;
}
export async function closeBrowser() { await browser?.close(); browser = null; }

/** Style đã tính (getComputedStyle) của phần tử đầu tiên khớp selector. */
export async function css(page: Page, selector: string, props: string[]): Promise<Record<string, string>> {
  return page.$eval(selector, (el, ps) => {
    const s = getComputedStyle(el);
    return Object.fromEntries(ps.map((p) => [p, s.getPropertyValue(p)]));
  }, props);
}
/** Hộp bao (x, y, width, height) của phần tử. */
export async function box(page: Page, selector: string) {
  const b = await page.locator(selector).first().boundingBox();
  if (!b) throw new Error(`Không thấy phần tử hiển thị: ${selector}`);
  return b;
}
