'use strict';

/* 共享纯函数层：被 helpers / filters / generators 复用。
 * Hexo 递归加载 scripts 下所有 .js，本文件只导出、不注册任何扩展，
 * 与 Butterfly scripts/common/default_config.js 的定位一致。 */

const IMG_EXT_RE = /\.(png|jpe?g|gif|svg|webp|avif)(\?.*)?$/i;
const REMOTE_IMG_RE = /^(?:https?:)?\/\//i;
const DATA_IMG_RE = /^data:image\//i;

function isImageValue(v) {
  return typeof v === 'string' &&
    (REMOTE_IMG_RE.test(v) || DATA_IMG_RE.test(v) || IMG_EXT_RE.test(v));
}

function defaultCoverPicker(defaultCover) {
  if (defaultCover === false || defaultCover === undefined || defaultCover === null || defaultCover === '') {
    return () => false;
  }
  if (!Array.isArray(defaultCover)) return () => defaultCover;
  if (!defaultCover.length) return () => false;
  if (defaultCover.length === 1) return () => defaultCover[0];
  const maxHistory = Math.min(3, defaultCover.length - 1);
  const history = [];
  return () => {
    let index, guard = 0;
    do {
      index = Math.floor(Math.random() * defaultCover.length);
      guard++;
    } while (history.includes(index) && guard < 20);
    history.push(index);
    if (history.length > maxHistory) history.shift();
    return defaultCover[index];
  };
}

function stripHtml(input) {
  if (!input) return '';
  return String(input)
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/\s+/g, ' ')
    .trim();
}

/* markdown 原文 → 可读纯文本。
 * 不能拿渲染后的 HTML 去 stripHtml：KaTeX 会同时输出 MathML 与
 * <annotation>，剥完标签会剩「ttf(t)f(t)」这类重复串；代码块、
 * 表格也会被当成正文混进来。所以从 _content 的 markdown 下手，
 * 按语法逐层剥掉非正文元素。 */
function markdownToPlain(raw) {
  if (!raw) return '';
  let s = String(raw);
  s = s.replace(/^---[\s\S]*?\n---\s*\n/, ' ');        // 残留的 front-matter
  s = s.replace(/```[\s\S]*?```/g, ' ');
  s = s.replace(/~~~[\s\S]*?~~~/g, ' ');
  // 行内代码保留内容：Manim 教程里 Manim、Text 这类词常写成反引号代码，
  // 整段删掉会让摘要读成「几何图形是中最重要的一类模块」，语义断裂
  s = s.replace(/`([^`\n]+)`/g, '$1');
  s = s.replace(/\$\$[\s\S]*?\$\$/g, ' ');
  s = s.replace(/\$[^$\n]{1,160}\$/g, ' ');
  s = s.replace(/!\[[^\]]*\]\([^)]*\)/g, ' ');
  s = s.replace(/\[([^\]]*)\]\([^)]*\)/g, '$1');
  s = s.replace(/\{%[\s\S]*?%\}/g, ' ');
  s = s.replace(/<!--[\s\S]*?-->/g, ' ');
  s = s.replace(/<(script|style)[\s\S]*?<\/\1>/gi, ' ');   // 脚本/样式整段丢弃，别混进摘要
  s = s.replace(/<\/?[a-zA-Z][^>]*>/g, ' ');
  s = s.replace(/^\s{0,3}#{1,6}\s+/gm, '');
  s = s.replace(/^\s{0,3}>\s?/gm, '');
  s = s.replace(/^\s{0,3}([-*+]|\d+\.)\s+/gm, '');
  s = s.replace(/^\s*\|.*\|\s*$/gm, ' ');              // 表格整行
  s = s.replace(/^\s*:?-{3,}:?\s*$/gm, ' ');           // 表格分隔线
  s = s.replace(/^\s*[-*_]{3,}\s*$/gm, ' ');           // 分隔线
  s = s.replace(/[*_~]{1,3}/g, '');
  s = s.replace(/&nbsp;/gi, ' ');
  s = s.replace(/\s+/g, ' ').trim();
  // 原文换行被压成空格后，中文之间会多出空格（「困境？ “代码」），
  // 只在两侧都是中日韩字符/全角标点/弯引号时吃掉它
  const CJK = '[\\u3400-\\u9fff\\u3000-\\u303f\\uff01-\\uff60\\u2018-\\u201f]';
  s = s.replace(new RegExp('(' + CJK + ')\\s+(?=' + CJK + ')', 'g'), '$1');
  return s;
}

/* 取前 limit 个字符，尽量停在句末 —— 半句话读起来像被截断。 */
function firstSentences(text, limit) {
  const max = Number(limit) || 130;
  const s = String(text || '').trim();
  if (s.length <= max) return s;
  const head = s.slice(0, max);
  const cut = Math.max(
    head.lastIndexOf('。'), head.lastIndexOf('！'), head.lastIndexOf('？'),
    head.lastIndexOf('；'), head.lastIndexOf('. ')
  );
  if (cut >= max * 0.5) return head.slice(0, cut + 1);
  return head.replace(/[，、,;；:：]$/, '') + '…';
}

function countWords(input) {
  const plain = stripHtml(input);
  const cjk = (plain.match(/[\u3400-\u9fff\u3040-\u30ff]/g) || []).length;
  const latin = (plain
    .replace(/[\u3400-\u9fff\u3040-\u30ff]/g, ' ')
    .match(/[A-Za-z0-9_'-]+/g) || []).length;
  return cjk + latin;
}

function themeConfig(hexo) {
  return (hexo.theme && hexo.theme.config) || hexo.config.theme_config || {};
}

module.exports = {
  IMG_EXT_RE, REMOTE_IMG_RE, DATA_IMG_RE,
  isImageValue, defaultCoverPicker, stripHtml, countWords, themeConfig,
  markdownToPlain, firstSentences,
};
