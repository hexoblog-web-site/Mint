'use strict';

/* tabs 标签 —— 选项卡
 *
 * 语法（Butterfly 同款，老文章可直接迁移）：
 *   {% tabs 分组名, 默认第几页 %}
 *   <!-- tab 标题一 -->
 *   内容（markdown）
 *   <!-- tab 标题二 -->
 *   内容（markdown）
 *   {% endtabs %}
 *
 *   args[0]  分组名，同一篇文章里多组选项卡互不干扰，可留空
 *   args[1]  默认展开第几页（从 1 开始），省略为 1
 *
 * 为什么 DOM 用 .tabs > ul.nav-tabs > li.tab：
 *   正文排版层（css/base/markdown.css）把顶层 ul/ol 渲染成「卡片 + 01/02 编号 +
 *   圆点 + 竖轴」，只有 ul:not(.nav-tabs) 与 li:not(.tab) 两个排除项能豁免。
 *   沿用这套契约，选项卡才不会被列表样式套成一张带编号的卡片；
 *   顺带也和 Butterfly 迁移过来的历史内容天然兼容。
 *
 * 面板默认 hidden，靠 html.mint-js 判断 —— 没有 JS 时全部展开、隐藏按钮条，
 * 内容不会被藏死（渐进增强，而不是「必须有 JS」）。
 */

const escapeHTML = require('hexo-util').escapeHTML;
const makeTagRenderer = require('../common/tag-render');

const TAB_MARK = /<!--\s*tab\s+([^>]*?)\s*-->/gi;

let uid = 0;

function parseSegments(content) {
  const raw = String(content || '');
  const segs = [];
  let lastTitle = null;
  let lastIndex = 0;
  let m;
  TAB_MARK.lastIndex = 0;
  while ((m = TAB_MARK.exec(raw)) !== null) {
    if (lastTitle !== null) {
      segs.push({ title: lastTitle, body: raw.slice(lastIndex, m.index) });
    }
    lastTitle = m[1].trim();
    lastIndex = m.index + m[0].length;
  }
  if (lastTitle !== null) {
    segs.push({ title: lastTitle, body: raw.slice(lastIndex) });
  }
  return segs;
}

module.exports = function registerTabs(hexo) {
  const renderMd = makeTagRenderer(hexo);

  const tabsTag = function (args, content) {
    const list = (args || []).map(function (s) {
      return String(s == null ? '' : s).replace(/^['"]+|['"]+$/g, '').trim();
    });

    const groupKey = (list[0] || '').replace(/[^\w\u4e00-\u9fa5-]/g, '');
    let active = parseInt(list[1], 10);
    if (!isFinite(active) || active < 1) active = 1;

    let segs = parseSegments(content);

    /* 没写 <!-- tab --> 标记时不静默丢弃内容：整段当作唯一一页 */
    if (!segs.length) {
      const body = String(content || '').trim();
      if (!body) return '';
      segs = [{ title: groupKey || '内容', body: body }];
    }
    if (active > segs.length) active = 1;

    uid += 1;
    const id = 'tabs-' + (groupKey ? groupKey + '-' : '') + uid;

    const nav = segs.map(function (s, i) {
      const on = i === active - 1;
      return '<li class="tab' + (on ? ' active' : '') + '" role="presentation">' +
        '<button class="nav-link" type="button" role="tab"' +
        ' id="' + id + '-tab-' + (i + 1) + '"' +
        ' aria-controls="' + id + '-panel-' + (i + 1) + '"' +
        ' aria-selected="' + (on ? 'true' : 'false') + '"' +
        ' tabindex="' + (on ? '0' : '-1') + '">' +
        escapeHTML(s.title || ('选项 ' + (i + 1))) +
        '</button></li>';
    }).join('');

    const panels = segs.map(function (s, i) {
      const on = i === active - 1;
      return '<div class="tab-item-content' + (on ? ' active' : '') + '" role="tabpanel"' +
        ' id="' + id + '-panel-' + (i + 1) + '"' +
        ' aria-labelledby="' + id + '-tab-' + (i + 1) + '"' +
        (on ? '' : ' hidden') + '>' + renderMd(s.body) + '</div>';
    }).join('\n');

    return '<div class="tabs" id="' + id + '">' +
      '<ul class="nav-tabs" role="tablist" aria-label="选项卡">' + nav + '</ul>' +
      '<div class="tab-contents">' + panels + '</div>' +
      '</div>\n';
  };
  /* subtabs / subsubtabs：AnZhiYu 里是嵌套选项卡的三个名字，共用同一份实现。
     嵌套靠的是「内层标签先展开」，与名字无关，所以三个名字行为完全一致。 */
  hexo.extend.tag.register('tabs', tabsTag, { ends: true });
  hexo.extend.tag.register('subtabs', tabsTag, { ends: true });
  hexo.extend.tag.register('subsubtabs', tabsTag, { ends: true });
};
