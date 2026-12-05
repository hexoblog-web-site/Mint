'use strict';

/* ============================================================
 * typora.js —— 把 Typora 的写法接进 Hexo
 *
 * Typora 有几样「编辑器自带、Markdown 标准里没有」的语法，
 * 从 Typora 粘一篇到 Hexo，marked 认不出来，结果是字面文本：
 *
 *   ==高亮==         → 原样输出 ==高亮==（marked 没有 == 语法）
 *   x^2^ / H~2~O     → ^ 原样；~ 更糟，会被当成删除线 H<del>2</del>O
 *   脚注 [^1]        → 被当成引用式链接，链接地址变成注释内容
 *   [TOC]            → 原样输出
 *   ```mermaid       → 变成一个高亮语言为 mermaid 的代码块，不画图
 *
 * 这里在 markdown 渲染前把它们换成等价 HTML：
 *   高亮 → <mark>、上标 → <sup>、下标 → <sub>
 *   脚注 → 行内 <sup> + 文末 <section class="footnotes">
 *   [TOC] → 占位注释，渲染后按 h2/h3 生成目录
 *   ```mermaid → 主题自己的 pre.mermaid（前端 diagram.js 接管）
 *
 * 边界：
 *   - 围栏代码、行内代码整体跳过，`x^2^` 写在代码里不会被改；
 *   - == / ^ / ~ 都要求「紧贴非空白字符」，`a == b`、`1~2 天` 不受影响；
 *   - ~~删除~~ 是 GFM 语法，交给 marked，下标正则用前后断言避开；
 *   - 脚注定义只认单行，多行续写按普通段落处理，不会吞内容。
 * ============================================================ */

const { escapeHTML } = require('hexo-util');

/* 原样保留的片段：围栏代码、行内代码，以及数学公式。
 * 公式必须保护：`e^{-x^2}` 里的两个 ^ 会被上标正则配成一对，
 * 变成 `e <sup>-x</sup>2`，KaTeX 拿到的 TeX 就被污染了。
 * ★ 必须在 math.js 之前跑（本文件注册在前），此时 $ 还没被换成占位符。 */
const CODE_SPLIT = /(```[\s\S]*?```|~~~[\s\S]*?~~~|\$\$[\s\S]*?\$\$|`[^`\n]*`|\$(?!\$)[^$\n]+?\$)/g;

/* mermaid 围栏：语言名允许空格与大小写 */
const MERMAID_FENCE = /^[ \t]*```+[ \t]*mermaid[ \t]*\r?\n([\s\S]*?)^[ \t]*```+[ \t]*$/gim;

/* 脚注定义：只认单行 */
const FN_DEF = /^\[\^([^\]\s]+)\]:[ \t]*(.*)$/;

function markdownInline(text) {
  /* 脚注内容是小段文字，用 marked 走一遍能认出行内代码与强调。
   * 拿不到 marked 就退回纯文本转义，不吞内容。 */
  try {
    const marked = require('marked');
    const fn = marked.marked || marked;
    const html = fn(text).trim();
    return html.replace(/^<p>/, '').replace(/<\/p>$/, '');
  } catch (e) {
    return escapeHTML(text);
  }
}

function buildFootnotes(ids, defs) {
  const items = ids
    .filter(function (id) { return defs.has(id); })
    .map(function (id) {
      return '<li id="fn-' + escapeHTML(id) + '">' +
        '<span class="footnote-text">' + markdownInline(defs.get(id)) + '</span>' +
        ' <a href="#fnref-' + escapeHTML(id) + '" class="footnote-backref" aria-label="回到正文">&#8617;</a>' +
        '</li>';
    });

  if (!items.length) return '';

  return '\n<section class="footnotes">\n' +
    '<ol class="no-flow">\n' + items.join('\n') + '\n</ol>\n' +
    '</section>\n';
}

module.exports = function registerTypora(hexo) {
  const enabled = function () {
    const cfg = (hexo.theme.config && hexo.theme.config.markdown) || {};
    return cfg.typora !== false;
  };

  /* ---------- 阶段一：markdown 原文 → 等价 HTML ---------- */
  hexo.extend.filter.register('before_post_render', function (data) {
    if (!enabled() || !data || typeof data.content !== 'string') return data;

    let content = data.content;

    /* 1) mermaid 围栏 → 主题的 pre.mermaid（前端画图）。
     *    必须在分段之前处理，否则会被当成普通代码块高亮。 */
    content = content.replace(MERMAID_FENCE, function (all, body) {
      const code = String(body).replace(/\s+$/, '');
      const safe = escapeHTML(code);
      return '<div class="mint-diagram">' +
        '<pre class="mermaid" data-src="' + safe + '">' + safe + '</pre>' +
        '</div>';
    });

    /* 2) 先把脚注定义整行抽走，正文里只剩引用 */
    const defs = new Map();
    content = content.split('\n').filter(function (line) {
      const m = line.match(FN_DEF);
      if (!m) return true;
      if (!defs.has(m[1])) defs.set(m[1], m[2].trim());
      return false;
    }).join('\n');

    /* 3) 分段：代码段原样保留，其余段落做行内替换 */
    const order = [];
    const numbered = new Map();

    content = content.split(CODE_SPLIT).map(function (seg, i) {
      if (i % 2 === 1) return seg;   /* 代码段 */

      return seg
        .replace(/\[TOC\]/gi, '<!--MINTPOSTTOC-->')
        /* 脚注引用必须排在上下标之前：`[^1]` 与 `[^2]` 的两个 ^ 会被上标正则
         * 当成一对括起来，把中间整句吞进 <sup>（第一次就是这么翻车的）。
         * 编号按首次出现顺序。 */
        .replace(/\[\^([^\]\s]+)\]/g, function (all, id) {
          if (!numbered.has(id)) {
            order.push(id);
            numbered.set(id, order.length);
          }
          const n = numbered.get(id);
          return '<sup class="footnote-ref" id="fnref-' + escapeHTML(id) + '">' +
            '<a href="#fn-' + escapeHTML(id) + '">' + n + '</a></sup>';
        })
        /* 高亮：开闭都必须贴紧非空白、且内容里不再有 = */
        .replace(/==(?=\S)([^=\n]+?)(?<=\S)==/g, '<mark>$1</mark>')
        /* 上标：内容不许含空格与方括号，否则会跨过脚注引用继续吃字符 */
        .replace(/\^(?=\S)([^\s^\[\]]+?)(?<=\S)\^/g, '<sup>$1</sup>')
        /* 下标：前后断言避开 ~~删除线~~ */
        .replace(/(?<!~)~(?=\S)([^\s~\[\]]+?)(?<=\S)~(?!~)/g, '<sub>$1</sub>');
    }).join('');

    /* 4) 脚注区挂在正文末尾 */
    if (order.length) content += buildFootnotes(order, defs);

    data.content = content;
    return data;
  }, 9);

  /* ---------- 阶段二：渲染后的 HTML → 补目录 ---------- */
  hexo.extend.filter.register('after_post_render', function (data) {
    if (!enabled() || !data || typeof data.content !== 'string') return data;
    if (data.content.indexOf('<!--MINTPOSTTOC-->') === -1) return data;

    const heads = [];
    const RE = /<h([23])\b[^>]*\bid="([^"]+)"[^>]*>([\s\S]*?)<\/h\1>/g;
    let m;
    while ((m = RE.exec(data.content))) {
      /* 标题里的 headerlink 是空 <a>，去掉标签后剩下的就是标题文字 */
      const text = m[3].replace(/<a\b[^>]*class="headerlink"[^>]*>[\s\S]*?<\/a>/g, '')
        .replace(/<[^>]+>/g, '')
        .trim();
      if (text) heads.push({ level: Number(m[1]), id: m[2], text: text });
    }

    if (!heads.length) {
      data.content = data.content.replace('<!--MINTPOSTTOC-->', '');
      return data;
    }

    const items = heads.map(function (h) {
      const cls = h.level === 3 ? ' class="lv3"' : '';
      return '<li' + cls + '><a href="#' + h.id + '">' + escapeHTML(h.text) + '</a></li>';
    }).join('');

    const toc = '<nav class="typora-toc">' +
      '<p class="typora-toc__title">目录</p>' +
      '<ul class="no-flow">' + items + '</ul>' +
      '</nav>';

    data.content = data.content.replace('<!--MINTPOSTTOC-->', toc);
    return data;
  });
};
