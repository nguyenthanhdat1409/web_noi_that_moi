// Payload richtext-lexical nhúng sẵn một bản sao gần như toàn bộ CSS của Payload UI trong file bundled.css của nó.
// Admin vì vậy tải và phân tích hai file CSS ~310 KB gần giống hệt nhau trên mọi trang.
// Script này tạo bản bundled.css chỉ giữ các luật KHÔNG có trong @payloadcms/next/css (phần riêng của trình soạn thảo
// Lexical); next.config.mjs thay file gốc bằng bản này khi build. Luật trùng giống hệt từng ký tự nên giao diện không đổi.
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);

/** Khoá so sánh của một luật: chuỗi at-rule cha (@layer/@media…) + chính luật đó. */
function keyOf(node) {
  const parts = [node.toString()];
  for (let p = node.parent; p && p.type !== 'root'; p = p.parent) parts.unshift(`@${p.name} ${p.params}`);
  return parts.join('|');
}

/**
 * Trả về đường dẫn file CSS đã lọc (tạo lại nếu thiếu hoặc bản gốc đổi), hoặc null nếu không tạo được
 * (khi đó build dùng file gốc như trước – chỉ mất phần tối ưu, không hỏng gì).
 */
export function dedupeLexicalCss(cacheDir) {
  try {
    const postcss = require(require.resolve('postcss', { paths: [path.dirname(require.resolve('next/package.json'))] }));
    const baseFile = require.resolve('@payloadcms/next/css');
    const lexicalDir = path.dirname(require.resolve('@payloadcms/richtext-lexical/client'));
    const lexicalFile = path.join(lexicalDir, 'bundled.css');
    const out = path.join(cacheDir, 'lexical-bundled.deduped.css');
    const stamp = `/* from ${fs.statSync(lexicalFile).size}:${fs.statSync(baseFile).size} */\n`;
    if (fs.existsSync(out) && fs.readFileSync(out, 'utf8').startsWith(stamp)) return out;

    const seen = new Set();
    postcss.parse(fs.readFileSync(baseFile, 'utf8')).walk((n) => {
      if (n.type === 'rule' || n.type === 'atrule' && !n.nodes) seen.add(keyOf(n));
      else if (n.type === 'atrule' && (n.name === 'font-face' || n.name === 'keyframes')) seen.add(keyOf(n));
    });

    const root = postcss.parse(fs.readFileSync(lexicalFile, 'utf8'));
    let removed = 0;
    root.walk((n) => {
      const isLeaf = n.type === 'rule' || (n.type === 'atrule' && (!n.nodes || n.name === 'font-face' || n.name === 'keyframes'));
      if (isLeaf && seen.has(keyOf(n))) {
        n.remove();
        removed += 1;
      }
    });
    // Bỏ các khối {} rỗng sau khi lọc (@layer/@media…); khai báo thứ tự "@layer x;" không có khối nên được giữ.
    for (let again = true; again; ) {
      again = false;
      root.walk((n) => {
        if (n.type === 'atrule' && n.nodes && n.nodes.length === 0) {
          n.remove();
          again = true;
        }
      });
    }

    fs.mkdirSync(cacheDir, { recursive: true });
    fs.writeFileSync(out, stamp + root.toString());
    console.log(`[dedupe-lexical-css] bỏ ${removed} luật CSS trùng với Payload UI → ${path.relative(process.cwd(), out)}`);
    return out;
  } catch (err) {
    console.warn('[dedupe-lexical-css] bỏ qua, dùng CSS gốc:', err?.message || err);
    return null;
  }
}
