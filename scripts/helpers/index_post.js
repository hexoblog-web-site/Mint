/* ============================================================
 * index_post.js — 首页列表卡的两个配置入口（照 Butterfly 5.7 搬过来）
 *
 *   mint_index_layout()          index_layout：1-7 七种版式
 *   mint_index_post_content(post) index_post_content：摘要取值
 *
 * 摘要逻辑与 Butterfly 的 scripts/common/postDesc.js 逐字对齐：
 *   method 1 → 只用 description
 *   method 2 → 有 description 用它，否则截断正文
 *   method 3 → 一律截断正文（默认）
 *   method false → 不显示
 * 截断前先去掉 HTML 标签、把换行压成空格，再由 truncate 统一加省略号 ——
 * 不这么做的话，正文里的 <p>/<br> 会被算进长度，500 字只能出两三百字。
 * ============================================================ */

const { stripHTML, truncate } = require('hexo-util');

/* 七个合法版式，其余值一律回落到 1（封面左），避免写错一个数字整页变形 */
const LAYOUTS = [1, 2, 3, 4, 5, 6, 7];

function toLayout(value) {
  const n = Number(value);
  return LAYOUTS.indexOf(n) > -1 ? n : 1;
}

function toLength(value) {
  const n = Number(value);
  /* Butterfly 默认 500；0 或非数字时给一个能出两行的兜底 */
  return (isFinite(n) && n > 0) ? n : 500;
}

function truncateContent(content, length, encrypt) {
  if (!content || encrypt) return '';
  return truncate(stripHTML(content).replace(/\n/g, ' '), { length: length });
}

function postDesc(data, cfg) {
  if (!data) return '';
  /* 已算过就直接返回（同一篇文章首页出现两次时不重复 stripHTML） */
  if (data.postDesc) return data.postDesc;

  const method = cfg.method;
  if (method === false) return '';

  const length = toLength(cfg.length);
  let result;

  if (method === 1) {
    result = data.description || '';
  } else if (method === 2) {
    result = data.description || truncateContent(data.content, length, data.encrypt);
  } else {
    result = truncateContent(data.content, length, data.encrypt);
  }

  data.postDesc = result;
  return result;
}

function registerIndexPostHelpers(hexo) {
  hexo.extend.helper.register('mint_index_layout', function () {
    return toLayout((this.theme || {}).index_layout);
  });

  hexo.extend.helper.register('mint_index_post_content', function (post) {
    const theme = this.theme || {};
    const raw = theme.index_post_content;
    const cfg = (raw && typeof raw === 'object') ? raw : {};
    return postDesc(post, cfg);
  });
}

module.exports = registerIndexPostHelpers;
