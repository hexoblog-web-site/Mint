'use strict';

/* ============================================================
 * {% hideInline %} / {% hideBlock %} / {% hideToggle %} 三种折叠
 *
 *   {% hideInline 答案, 点我看答案 %}
 *   {% hideBlock 点开 %}
 *   正文
 *   {% endhideBlock %}
 *   {% hideToggle 目录 %}
 *   正文
 *   {% endhideToggle %}
 *
 * 参数（与 AnZhiYu 一致）：`显示文字, 背景色, 文字色`，
 * 颜色可省，写了就以内联 style 覆盖 —— 和原版一样直接写进 style 属性。
 *
 * 一处有意的改动：AnZhiYu 用 `<button>` + `<div>` 再靠前端脚本切 `.open`
 * 类，脚本一挂整块就点不开。这里换成 `<details>` + `<summary>`，类名保持
 * 不变（hide-inline / hide-block / hide-button / hide-content / toggle /
 * toggle-button / toggle-content），展开状态交给浏览器，零脚本。
 *
 * 第二处改动：AnZhiYu 展开后会把提示词整块 display:none，换成 details 之后
 * 这等于把唯一的开关藏起来 —— 点开就再也收不回去，只能刷新。现在 summary
 * 始终在场，展开后文案由「点开…」切成「收起」（见下面的 label()）。
 * 主题另外保留了 `hide` 这个名字，等价于 hideToggle。
 * ============================================================ */

const makeTagRenderer = require('../common/tag-render');
const { escapeHTML } = require('hexo-util');

function styleAttr(bg, color) {
  let s = '';
  if (bg) s += 'background-color:' + bg + ';';
  if (color) s += 'color:' + color + ';';
  return s ? ' style="' + escapeHTML(s) + '"' : '';
}

/* 提示词里放两份文案：关闭时是「点开…」，展开后换成「收起」。
 *
 * 为什么不让 summary 在展开后消失（AnZhiYu 的做法）：它是 <details> 唯一的
 * 开关，藏起来之后整块就再也点不回去了 —— 只能刷新页面。这里始终留着它，
 * 只换文案与配色，点一下就是收起。 */
function label(display) {
  return '<span class="hide-button__open">' + escapeHTML(display) + '</span>' +
    '<span class="hide-button__close">' +
    '<i class="ri-arrow-up-s-line" aria-hidden="true"></i>收起</span>';
}

module.exports = function registerHide(hexo) {
  const renderMd = makeTagRenderer(hexo);

  /* 行内版：内容包在同一個 details 里，展开时接在提示词后面 */
  hexo.extend.tag.register('hideInline', function (args) {
    const list = String((args || []).join(' ')).split(',');
    const content = String(list[0] || '').trim();
    const display = String(list[1] || 'Click').trim();
    const bg = String(list[2] || '').trim();
    const color = String(list[3] || '').trim();
    if (!content) return '';

    return '<details class="hide-inline">' +
      '<summary class="hide-button"' + styleAttr(bg, color) + '>' +
      label(display) + '</summary>' +
      '<span class="hide-content">' + escapeHTML(content) + '</span>' +
      '</details>';
  }, { ends: false });

  /* 块级版：display, bg, color；正文走 Markdown */
  hexo.extend.tag.register('hideBlock', function (args, content) {
    const list = String((args || []).join(' ')).split(',');
    const display = String(list[0] || 'Click').trim();
    const bg = String(list[1] || '').trim();
    const color = String(list[2] || '').trim();
    const body = renderMd(content);

    return '<details class="hide-block">' +
      '<summary class="hide-button"' + styleAttr(bg, color) + '>' +
      label(display) + '</summary>' +
      '<div class="hide-content">' + (body || '') + '</div>' +
      '</details>\n';
  }, { ends: true });

  /* 切换版：有边框的整块折叠，AnZhiYu 用 bg 同时当边框色 */
  const toggle = function (args, content) {
    const list = String((args || []).join(' ')).split(',');
    const display = String(list[0] || 'Click').trim();
    const bg = String(list[1] || '').trim();
    const color = String(list[2] || '').trim();
    const body = renderMd(content);

    return '<details class="toggle"' +
      (bg ? ' style="border:1px solid ' + escapeHTML(bg) + '"' : '') + '>' +
      '<summary class="toggle-button"' + styleAttr(bg, color) + '>' +
      label(display) + '</summary>' +
      '<div class="toggle-content">' + (body || '') + '</div>' +
      '</details>\n';
  };

  hexo.extend.tag.register('hideToggle', toggle, { ends: true });
  /* `hide` 是 Mint 早期的名字，保留为同一实现的别名，老文章不必改 */
  hexo.extend.tag.register('hide', toggle, { ends: true });
};
