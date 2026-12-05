'use strict';

/* 公式 · 构建期渲染（两阶段）
 *
 * 为什么不在 after_post_render 里直接替换：
 *   hexo-renderer-marked 会先对 markdown 做一遍转义，公式原文会被改坏：
 *     y=kx+b        →  y&#x3D;kx+b      （= 变成 HTML 实体）
 *     \left\{       →  \left{           （反斜杠被吃掉）
 *     \\            →  空格 / <br>      （换行丢失）
 *   这些都是不可逆的，事后无法还原，所以必须在 markdown 渲染之前就把公式抽走。
 *
 * 两阶段：
 *   before_post_render  在 markdown 原文里把 $$...$$ / $...$ 换成占位符，
 *                       公式原文存进内存表；代码块与行内代码原样跳过。
 *   after_post_render   把 HTML 里的占位符换成本地 katex 渲染出的静态 HTML。
 *
 * 安全边界：
 *   - 代码块 / 行内代码里的 $ 一律不当公式；
 *   - 行内公式要求 $ 后不是空白、$ 前不是空白，避免价格被误判；
 *   - 渲染失败保留原样的占位符再回退成原文，绝不吞掉作者写的内容。
 */

const katex = require('katex');

const DISPLAY_RE = /\$\$([\s\S]+?)\$\$/g;
const INLINE_RE = /\$(?![\s$])([^\n$]{1,300}?)(?<![\s\\])\$/g;
/* 代码块 / 行内代码：整体跳过，里面出现 $ 也不处理 */
const CODE_SPLIT = /(```[\s\S]*?```|~~~[\s\S]*?~~~|`[^`\n]*`)/g;

const DISPLAY_TOKEN = /<p>\s*MINTMATHDISPLAY(\d+)END\s*<\/p>|MINTMATHDISPLAY(\d+)END/g;
const INLINE_TOKEN = /MINTMATHINLINE(\d+)END/g;

/* source → [{ tex, display }]，构建期临时表，渲染完即失效 */
const PENDING = new Map();

function render(tex, displayMode) {
  return katex.renderToString(tex, {
    displayMode,
    throwOnError: true,
    strict: false,
    trust: false,
    output: 'html',
    macros: { '\\RR': '\\mathbb{R}', '\\NN': '\\mathbb{N}', '\\ZZ': '\\mathbb{Z}' }
  });
}

function registerMathFilter(hexo) {
  hexo.extend.filter.register('before_post_render', data => {
    if (!data || typeof data.content !== 'string') return data;
    if (data.math === false) return data;          // front-matter 显式关闭：math: false
    if (!data.content.includes('$')) return data;  // 快速短路

    const tokens = [];
    const parts = data.content.split(CODE_SPLIT);

    const rebuilt = parts.map((part, idx) => {
      if (idx % 2 === 1) return part;   // 奇数位是代码片段，原样保留

      // 独立公式优先，避免 $$ 被行内规则先吃掉
      let seg = part.replace(DISPLAY_RE, (whole, tex) => {
        const body = tex.trim();
        if (!body) return whole;
        tokens.push({ tex: body, display: true });
        return `MINTMATHDISPLAY${tokens.length - 1}END`;
      });

      seg = seg.replace(INLINE_RE, (whole, tex) => {
        const body = tex.trim();
        if (!body) return whole;
        tokens.push({ tex: body, display: false });
        return `MINTMATHINLINE${tokens.length - 1}END`;
      });

      return seg;
    }).join('');

    if (!tokens.length) return data;

    data.content = rebuilt;
    PENDING.set(data.source || data.path || '', tokens);
    return data;
  });

  hexo.extend.filter.register('after_post_render', data => {
    if (!data || typeof data.content !== 'string') return data;
    const key = data.source || data.path || '';
    const tokens = PENDING.get(key);
    if (!tokens || !tokens.length) return data;
    PENDING.delete(key);

    const tokenOf = m => tokens[m];

    let html = data.content;

    // 独立公式：先处理被 <p> 包住的情况，避免留下空段落
    html = html.replace(DISPLAY_TOKEN, (whole, a, b) => {
      const t = tokenOf(Number(a !== undefined ? a : b));
      if (!t) return whole;
      try { return render(t.tex, true); } catch (e) { return t.tex; }
    });

    html = html.replace(INLINE_TOKEN, (whole, i) => {
      const t = tokenOf(Number(i));
      if (!t) return whole;
      try { return render(t.tex, false); } catch (e) { return t.tex; }
    });

    data.content = html;
    return data;
  });
}

module.exports = registerMathFilter;
