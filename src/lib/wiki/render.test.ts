import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { renderWiki, slugify } from './render';

describe('renderWiki', () => {
  it('heading có id + mục lục, ảnh thành figure, bảng có khung cuộn', () => {
    expect(renderWiki("# Linh's & Co").title).toBe("Linh's & Co");
    const { html, toc, title } = renderWiki('# Tiêu đề\n\n## A. Phần một\n\n### A1. Đặt lịch\n\n![Ảnh thử](/wiki/x.webp)\n\n| a | b |\n|---|---|\n| 1 | 2 |\n');
    expect(title).toBe('Tiêu đề');
    expect(toc).toEqual([
      { id: 'a-phan-mot', text: 'A. Phần một', depth: 2 },
      { id: 'a1-dat-lich', text: 'A1. Đặt lịch', depth: 3 },
    ]);
    expect(html).toContain('<h3 id="a1-dat-lich">');
    expect(html).toContain('<figure class="wiki-fig"><a href="/wiki/x.webp"');
    expect(html).not.toContain('<p><figure');
    expect(html).toContain('<div class="wiki-table"><table>');
  });
  it('slugify bỏ dấu tiếng Việt', () => {
    expect(slugify('B8. Bản nháp, xem trước, phiên bản, thùng rác')).toBe('b8-ban-nhap-xem-truoc-phien-ban-thung-rac');
  });
  it('wiki.md: mọi link #… trỏ tới heading có thật, mọi ảnh có file trong public/', () => {
    const md = fs.readFileSync(path.resolve('src/content/wiki.md'), 'utf8');
    const { toc } = renderWiki(md);
    const ids = new Set(toc.map((t) => t.id));
    const anchors = [...md.matchAll(/\]\(#([^)]+)\)/g)].map((m) => m[1]);
    expect(anchors.filter((a) => !ids.has(a))).toEqual([]);
    const imgs = [...md.matchAll(/!\[[^\]]*\]\((\/wiki\/[^)]+)\)/g)].map((m) => m[1]);
    expect(imgs.length).toBeGreaterThan(20);
    expect(imgs.filter((src) => !fs.existsSync(path.resolve('public' + src)))).toEqual([]);
  });
});
