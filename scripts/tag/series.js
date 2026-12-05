'use strict';

/* series 标签 —— 系列文章目录
 *
 * 语法：
 *   {% series [系列名] %}
 *   标题一, 标题二, 标题三
 *   {% endseries %}
 *
 * 标题按 `,`（中英文都可以）或换行分隔，顺序就是展示顺序。
 * 构建期去全站文章里按标题找链接；当前这篇自动高亮并标注「读到这里」，
 * 找不到的标题退化成纯文本（不编造链接）。
 *
 * 容器用 div + role=list 而不是 ol：
 *   正文排版层会把顶层 ol/ul 渲染成「卡片 + 01/02 编号」，系列目录自有编号与
 *   高亮状态，套进去会变成两层编号。这里绕开语义列表，但保留 role。
 */

const escapeHTML = require('hexo-util').escapeHTML;
const { url_for } = require('hexo-util');

/* href 只转义会破坏属性的字符，保留 / 与 : */
function attr(s) {
  return String(s == null ? '' : s)
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

module.exports = function registerSeries(hexo) {
  hexo.extend.tag.register('series', function (args, content) {
    const titles = String(content || '')
      .split(/[,，\n]/)
      .map(function (s) { return s.trim(); })
      .filter(Boolean);
    if (!titles.length) return '';

    const name = (args || []).map(function (s) {
      return String(s == null ? '' : s).replace(/^['"]+|['"]+$/g, '').trim();
    }).filter(Boolean).join(' ') || '系列文章';

    const curPath = this && this.path ? String(this.path) : '';
    const curTitle = this && this.title ? String(this.title) : '';

    /* 标题 → 文章 的索引：一篇文章只可能有一条 */
    const byTitle = {};
    try {
      hexo.locals.get('posts').forEach(function (p) {
        if (p && p.title && !byTitle[p.title]) byTitle[p.title] = p;
      });
    } catch (e) { /* 极端情况下拿不到 locals，就都退化成纯文本 */ }

    const items = titles.map(function (t, i) {
      const post = byTitle[t];
      /* 当前这篇：path 可能还没算出来（构建顺序），用标题认领，链接取本页 path */
      const isCur = !!(post && curTitle && post.title === curTitle) ||
        !!(post && post.path && curPath && String(post.path) === curPath);

      let href = '';
      if (isCur && curPath) href = url_for.call(hexo, curPath);
      else if (post && post.path) href = url_for.call(hexo, post.path);

      const num = '<span class="mint-series__num">' + (i + 1) + '</span>';
      const inner = num + '<span class="mint-series__title">' + escapeHTML(t) + '</span>' +
        (isCur ? '<span class="mint-series__badge">读到这里</span>' : '');

      return href
        ? '<a class="mint-series__item' + (isCur ? ' is-current' : '') + '" role="listitem"' +
          ' href="' + attr(href) + '">' + inner + '</a>'
        : '<span class="mint-series__item mint-series__item--missing" role="listitem">' + inner + '</span>';
    }).join('');

    return '<div class="mint-series">' +
      '<div class="mint-series__head">' +
      '<i class="ri-play-list-2-line" aria-hidden="true"></i>' +
      '<span class="mint-series__name">' + escapeHTML(name) + '</span>' +
      '<span class="mint-series__count">共 ' + titles.length + ' 篇</span>' +
      '</div>' +
      '<div class="mint-series__list" role="list">' + items + '</div>' +
      '</div>\n';
  }, { ends: true });
};
