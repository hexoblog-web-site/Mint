'use strict';

/* ============================================================
 * {% timeline %} 时间线
 *
 * 两种写法都收，AnZhiYu 的老文章和 Mint 的简写可以混着用：
 *
 *   1) AnZhiYu 写法（靠 endtimeline 收边）
 *      {% timeline 版本记录, blue %}
 *      <!-- timeline 2024-03-15 -->
 *      重构了样式层。
 *      <!-- endtimeline -->
 *      {% endtimeline %}
 *
 *   2) 简写（下一条标记就是上一条的终点）
 *      {% timeline %}
 *      <!-- tl 2024-03-15 | 重构样式层 -->
 *      合并成单个 CSS 文件。
 *      {% endtimeline %}
 *
 * 参数：`总标题, 颜色`。总标题会渲染成 headline 那一项（大圆点 + 粗体），
 * 颜色可选 default / blue / green / yellow / orange / red / purple...
 *
 * 视觉照搬 AnZhiYu 的 timeline.styl（68 行）：2px 竖线、6px 圆点带 3px 描边、
 * 内容区是 .5rem 圆角的描边卡片；悬停时圆点描边变主色。
 * ============================================================ */

const makeTagRenderer = require('../common/tag-render');
const { escapeHTML } = require('hexo-util');

const COLORS = ['default', 'blue', 'cyan', 'green', 'yellow', 'orange', 'red', 'purple', 'pink', 'gray'];

/* 先看有没有 endtimeline —— 有就走 AnZhiYu 的成对语法 */
const PAIR = /<!--\s*timeline\s+([\s\S]*?)\s*-->\s*\n?([\s\S]*?)<!--\s*endtimeline\s*-->/g;
/* 没有的话退回简写：tl / time / timeline 后面跟一段标记文字 */
const MARK = /<!--\s*(?:tl|time|timeline)\s+([^>]*?)\s*-->/gi;

module.exports = function registerTimeline(hexo) {
  const renderMd = makeTagRenderer(hexo);

  function item(titleHtml, bodyHtml) {
    return '<div class="timeline-item">' +
      '<div class="timeline-item-title"><div class="item-circle">' + titleHtml + '</div></div>' +
      (bodyHtml ? '<div class="timeline-item-content">' + bodyHtml + '</div>' : '') +
      '</div>';
  }

  hexo.extend.tag.register('timeline', function (args, content) {
    const raw = String(content || '');

    /* 参数：总标题, 颜色 */
    const list = String((args || []).join(' ')).split(/\s*,\s*/)
      .map(function (s) { return String(s).trim(); }).filter(Boolean);
    let headline = '';
    let color = '';
    list.forEach(function (s) {
      if (!color && COLORS.indexOf(s.toLowerCase()) !== -1) { color = s.toLowerCase(); return; }
      headline = headline ? headline + ' ' + s : s;
    });

    let html = '';
    if (headline) {
      const head = renderMd(headline);
      html += '<div class="timeline-item headline">' +
        '<div class="timeline-item-title"><div class="item-circle">' + head + '</div></div></div>';
    }

    const pairs = [];
    let m;
    PAIR.lastIndex = 0;
    while ((m = PAIR.exec(raw)) !== null) {
      pairs.push({ title: m[1].trim(), body: m[2] });
    }

    if (pairs.length) {
      pairs.forEach(function (p) {
        html += item(renderMd(p.title), renderMd(p.body));
      });
    } else {
      /* 简写：标记之间的内容归上一条 */
      const items = [];
      let when = null;
      let title = '';
      let last = 0;
      MARK.lastIndex = 0;
      while ((m = MARK.exec(raw)) !== null) {
        if (when !== null) items.push({ when: when, title: title, body: raw.slice(last, m.index) });
        const parts = m[1].split('|');
        when = parts[0].trim();
        title = (parts[1] || '').trim();
        last = m.index + m[0].length;
      }
      if (when !== null) items.push({ when: when, title: title, body: raw.slice(last) });

      items.forEach(function (it) {
        const head = escapeHTML(it.title ? it.when + ' · ' + it.title : it.when);
        html += item('<p>' + head + '</p>', renderMd(it.body));
      });
    }

    if (!html) return '';
    return '<div class="timeline' + (color ? ' ' + color : '') + '">' + html + '</div>\n';
  }, { ends: true });
};
