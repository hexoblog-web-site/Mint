'use strict';

/* ============================================================
 * tag-render.js — 标签正文的 Markdown 渲染
 *
 * 为什么必须有这一层：
 *   Hexo 的渲染顺序是「先 Markdown，后 Nunjucks」——`post.render()` 里
 *   markdown 渲染完才走 onRenderEnd 去展开 {% tag %}；而带 end 的块级标签
 *   在进 markdown 之前就被 PostRenderEscape 整块存成占位符了。
 *   结果是：**标签正文从来没经过 Markdown 渲染器**。
 *
 *   所以 {% note %} 里写 `- 列表` 出来还是 `- 列表`，写 ```代码``` 也
 *   只有 Hexo 的 highlight 过滤器碰巧认得出。要让它像正文一样排版，
 *   只能由标签自己调一次渲染器 —— 这就是本文件存在的理由。
 *
 * 只渲染一次的判断：正文若已以块级标签开头，说明它是被内层标签展开后的
 * HTML（标签从内到外展开），再走一遍 Markdown 只会套出多余的 <p>。
 * ============================================================ */

const BLOCK_START = /^\s*<(?:div|figure|table|pre|ul|ol|dl|blockquote|section|article|p|h[1-6])\b/i;

module.exports = function makeTagRenderer(hexo) {
  return function renderTagMarkdown(content) {
    const src = String(content == null ? '' : content).trim();
    if (!src) return '';
    if (BLOCK_START.test(src)) return src;
    try {
      return hexo.render.renderSync({ text: src, engine: 'markdown' });
    } catch (e) {
      /* 渲染器不可用（极少见）时退回原文，不能让整站构建失败 */
      return src;
    }
  };
};
