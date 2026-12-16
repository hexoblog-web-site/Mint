'use strict';

/* CSS 合并 / 分包：按 _bundle.css 的顺序把分文件拼成几个包。
 *
 * 背景：全站共用一个 style.css 时首页也要下载 post.css / tag-plugins.css /
 * markdown.css / about.css 共约 250KB（gzip ~40KB）。首页根本用不到它们。
 *
 * 分包方案（不改任何选择器，只改「谁下载谁」）：
 *   core    全站共用：变量、导航、卡片、页脚、搜索、响应式……
 *   post    文章页 + page 布局：post / tag-plugins / readmode /
 *           markdown / markdown-extras
 *   about   关于页（az-about 系列 414 条规则）
 *   fclite  友链 / 朋友圈页头
 *   message 留言墙
 *
 * 即刻详情页不单独分包：列表页用首页卡样式（core），
 * 详情页用文章页样式（post）。
 *
 * 顺序约束：core 必须在所有分包之前输出。原来的 _bundle.css 里
 * responsive.css 排在 post.css 前面，拆开后依然保持 core → post 的顺序。
 *
 * 兼容：/css/style.css 仍然输出（等于 core + 所有分包的完整集合），
 * 避免旧缓存 / 外部引用拿到空 CSS；只是页面不再请求它。
 *
 * 产物与版本号在 before_generate 一次算好，缓存在 hexo.__mintCssBundles。
 */

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

/* 页面专属文件：不进 core。顺序与 _bundle.css 保持一致。 */
const PAGE_FILES = {
  post: [
    'layout/post.css',
    'layout/tag-plugins.css',
    'layout/readmode.css',
    'base/markdown.css',
    'layout/markdown-extras.css'
  ],
  about: ['layout/about.css'],
  fclite: ['fclite.css'],
  message: ['layout/message.css']
};

const ALL_PAGE_FILES = new Set(Object.keys(PAGE_FILES).reduce((a, k) => a.concat(PAGE_FILES[k]), []));

/* 把 CSS 里的相对 url() 改写成站点绝对路径。 */
function rewriteUrls(css, cssFileAbs, sourceRoot) {
  return css.replace(/url\(\s*(['"]?)([^'")]+)\1\s*\)/g, (m, q, raw) => {
    const val = raw.trim();
    if (!val || /^(data:|https?:|\/\/|#|\/)/i.test(val)) return m;
    const abs = path.resolve(path.dirname(cssFileAbs), val.split(/[?#]/)[0]);
    const relToSource = path.relative(sourceRoot, abs).replace(/\\/g, '/');
    if (relToSource.startsWith('..')) return m;
    const suffix = val.includes('?') ? val.slice(val.indexOf('?')) : '';
    return `url("/${relToSource}${suffix}")`;
  });
}

function readParts(hexo) {
  const cssRoot = path.join(hexo.theme_dir, 'source', 'css');
  const bundleFile = path.join(cssRoot, '_bundle.css');
  const sourceRoot = path.join(hexo.theme_dir, 'source');
  if (!fs.existsSync(bundleFile)) return null;

  const manifest = fs.readFileSync(bundleFile, 'utf8');
  const imports = [];
  const optional = new Set();
  /* 行尾带 optional 注释的 @import 视为可选资源：文件不在时不报 warn，
     安静跳过（用途：不入仓库的可选字体，见 README §7 卡片标题字体） */
  const re = /@import\s+(?:url\(\s*)?['"]([^'"]+)['"][^;]*;?([^\n]*)/g;
  let m;
  while ((m = re.exec(manifest)) !== null) {
    imports.push(m[1]);
    if (/optional/i.test(m[2])) optional.add(m[1]);
  }
  if (!imports.length) return null;

  const byName = {};
  const missing = [];
  const skipped = [];
  for (const rel of imports) {
    const fileAbs = path.join(cssRoot, rel);
    if (!fs.existsSync(fileAbs)) {
      (optional.has(rel) ? skipped : missing).push(rel);
      continue;
    }
    let css = fs.readFileSync(fileAbs, 'utf8');
    css = rewriteUrls(css, fileAbs, sourceRoot);
    css = css.replace(/@import[^;]+;/g, '');
    byName[rel] = `/* ===== ${rel} ===== */\n${css}`;
  }
  if (missing.length) {
    hexo.log.warn('[mint] CSS 清单里 %d 个文件不存在：%s', missing.length, missing.join(', '));
  }
  if (skipped.length) {
    hexo.log.info('[mint] 可选字体未安装，已跳过：%s（下载与放置方式见 README §7.1）', skipped.join(', '));
  }
  return { imports, byName };
}

function minify(CleanCSS, hexo, name, parts) {
  if (!parts.length) return null;
  const out = new CleanCSS({ level: 1, rebase: false }).minify(parts.join('\n'));
  if (out.errors && out.errors.length) {
    hexo.log.warn('[mint] %s.css 压缩失败：%s', name, out.errors[0]);
    return null;
  }
  const hash = crypto.createHash('md5').update(out.styles).digest('hex').slice(0, 8);
  hexo.log.debug('[mint] %s.css：%d 源文件 → %.0f KB (v=%s)',
    name, parts.length, Buffer.byteLength(out.styles, 'utf8') / 1024, hash);
  return { styles: out.styles, hash };
}

module.exports = function registerCssBundle(hexo) {
  let CleanCSS;
  try {
    CleanCSS = require('clean-css');
  } catch (e) {
    hexo.log.warn('[mint] 未安装 clean-css，CSS 合并跳过');
    return;
  }

  hexo.extend.filter.register('before_generate', () => {
    const src = readParts(hexo);
    if (!src) { hexo.__mintCssBundles = {}; return; }

    const bundles = {};
    const core = src.imports.filter(rel => !ALL_PAGE_FILES.has(rel) && src.byName[rel]);
    bundles.core = minify(CleanCSS, hexo, 'core', core.map(rel => src.byName[rel]));
    Object.keys(PAGE_FILES).forEach(function (name) {
      bundles[name] = minify(CleanCSS, hexo, name,
        PAGE_FILES[name].filter(rel => src.byName[rel]).map(rel => src.byName[rel]));
    });
    /* 兼容包：完整集合，顺序等于原 _bundle.css */
    bundles.all = minify(CleanCSS, hexo, 'style',
      src.imports.filter(rel => src.byName[rel]).map(rel => src.byName[rel]));
    hexo.__mintCssBundles = bundles;
  }, 4);

  /* helper：mint_bundle_v('post')；不传参时返回 core 的 hash（兼容旧调用） */
  hexo.extend.helper.register('mint_bundle_v', function (name) {
    const b = hexo.__mintCssBundles || {};
    const one = b[name || 'core'];
    return (one && one.hash) || '1';
  });

  hexo.extend.generator.register('mint_css_bundle', function () {
    const b = hexo.__mintCssBundles || {};
    const out = [];
    Object.keys(b).forEach(function (name) {
      const one = b[name];
      if (!one || !one.styles) return;
      out.push({
        path: name === 'all' ? 'css/style.css' : 'css/' + name + '.css',
        data: function () { return one.styles; }
      });
    });
    return out;
  });
};
