// Markdown hướng dẫn (src/content/wiki.md) → HTML + mục lục. Nội dung do dự án viết (không phải người dùng nhập).
import { Marked, type Tokens } from 'marked';

export type TocItem = { id: string; text: string; depth: 2 | 3 };

/** "B7. Nội dung: trang chủ" → "b7-noi-dung-trang-chu" (không dấu, giống link #… trong file .md). */
export const slugify = (s: string) =>
  s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/đ/g, 'd')
    .replace(/<[^>]+>/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');

/** HTML inline (đã escape) → chữ thường để hiển thị bằng JSX (tiêu đề, mục lục). */
const toText = (html: string) =>
  html
    .replace(/<[^>]+>/g, '')
    .replace(/&#39;|&#x27;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&amp;/g, '&');

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

export function renderWiki(md: string): { html: string; toc: TocItem[]; title: string } {
  const toc: TocItem[] = [];
  let title = '';
  const marked = new Marked({ gfm: true });
  marked.use({
    renderer: {
      heading({ tokens, depth }: Tokens.Heading) {
        const inner = this.parser.parseInline(tokens);
        const text = toText(inner);
        if (depth === 1) {
          title = text;
          return ''; // tiêu đề trang render riêng
        }
        const id = slugify(text);
        if (depth === 2 || depth === 3) toc.push({ id, text, depth });
        return `<h${depth} id="${id}"><a class="wiki-anchor" href="#${id}" aria-hidden="true">#</a>${inner}</h${depth}>`;
      },
      image({ href, text }: Tokens.Image) {
        const src = esc(href ?? '');
        const alt = esc(text ?? '');
        return `<figure class="wiki-fig"><a href="${src}" target="_blank" rel="noopener"><img src="${src}" alt="${alt}" loading="lazy" decoding="async" /></a>${alt ? `<figcaption>${alt}</figcaption>` : ''}</figure>`;
      },
      paragraph({ tokens }: Tokens.Paragraph) {
        // Đoạn chỉ có 1 ảnh → không bọc <p> quanh <figure>.
        if (tokens.length === 1 && tokens[0].type === 'image') return this.parser.parseInline(tokens);
        return `<p>${this.parser.parseInline(tokens)}</p>`;
      },
      table(token: Tokens.Table) {
        const head = token.header.map((c) => `<th>${this.parser.parseInline(c.tokens)}</th>`).join('');
        const rows = token.rows.map((r) => `<tr>${r.map((c) => `<td>${this.parser.parseInline(c.tokens)}</td>`).join('')}</tr>`).join('');
        return `<div class="wiki-table"><table><thead><tr>${head}</tr></thead><tbody>${rows}</tbody></table></div>`;
      },
    },
  });
  const html = marked.parse(md, { async: false }) as string;
  return { html, toc, title };
}
