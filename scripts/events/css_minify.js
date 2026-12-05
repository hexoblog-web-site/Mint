'use strict';

/* 构建期 CSS 压缩
 *
 * 源码保持可读（source/css 下仍是带注释的分文件），只在 after_generate
 * 阶段把 public/css 下产出的 .css 压缩一遍，减少传输体积。
 * 已压缩过的 vendor/katex.min.css 跳过（再压收益极小）。
 *
 * 用 clean-css level 1（只做安全的重写：去空白/注释/末尾分号），
 * 不开 level 2 的激进合并，避免改变选择器优先级或 calc 行为。
 */
const fs = require('fs');
const path = require('path');

function walk(dir, out) {
  let entries;
  try { entries = fs.readdirSync(dir, { withFileTypes: true }); } catch (e) { return; }
  for (const ent of entries) {
    const full = path.join(dir, ent.name);
    if (ent.isDirectory()) walk(full, out);
    else if (ent.isFile() && ent.name.endsWith('.css')) out.push(full);
  }
}

module.exports = function registerCssMinify(hexo) {
  let CleanCSS;
  try {
    CleanCSS = require('clean-css');
  } catch (e) {
    hexo.log.warn('[mint] 未安装 clean-css，跳过 CSS 压缩');
    return;
  }

  const cleaner = new CleanCSS({ level: 1, rebase: false });

  // 注意：必须用 generateAfter 事件（文件已写入 public 之后），
  // 不能用 after_generate filter —— 后者在写盘前触发，那时 public 里还是旧文件。
  hexo.on('generateAfter', () => {
    const cssRoot = path.join(hexo.public_dir, 'css');
    if (!fs.existsSync(cssRoot)) return;

    const files = [];
    walk(cssRoot, files);

    let saved = 0;
    let count = 0;
    for (const file of files) {
      // 已经是 .min.css 的跳过；分包产物（core/post/about/fclite/memos/message/style）
      // 在 css_bundle.js 里已压缩过，别二次处理。
      if (file.endsWith('.min.css') ||
          /^(?:core|post|about|fclite|memos|message|style)\.css$/.test(path.basename(file))) continue;
      let src;
      try { src = fs.readFileSync(file, 'utf8'); } catch (e) { continue; }

      const out = cleaner.minify(src);
      if (out.errors && out.errors.length) {
        hexo.log.warn('[mint] CSS 压缩失败 %s: %s', path.basename(file), out.errors[0]);
        continue;
      }
      const before = Buffer.byteLength(src, 'utf8');
      const after = Buffer.byteLength(out.styles, 'utf8');
      if (after < before) {
        fs.writeFileSync(file, out.styles, 'utf8');
        saved += before - after;
        count++;
      }
    }

    if (count) {
      hexo.log.debug('[mint] CSS 压缩：%d 个文件，省 %.0f KB', count, saved / 1024);
    }
  });
};
