'use strict';

/* ============================================================
 * {% folding %} 折叠块
 *
 *   {% folding 标题 %}
 *   {% folding blue, 标题 %}
 *   {% folding open, 默认展开 %}
 *   {% folding purple open, 紫色且默认展开 %}
 *
 * DOM 与 AnZhiYu 完全一致：`<details class="folding-tag" 颜色属性>` +
 * `<summary>` + `<div class="content">`。颜色写成**裸属性**（`blue` 而不是
 * `class="blue"`），因为它的样式表就是用 `details.folding-tag[blue]`
 * 选择器取的 —— 老文章贴过来不用改一个字。
 *
 * `open` 同样是属性：写进 details 标签本身，浏览器原生展开，不靠脚本。
 * ============================================================ */

const makeTagRenderer = require('../common/tag-render');
const { escapeHTML } = require('hexo-util');

const COLORS = ['purple', 'blue', 'cyan', 'green', 'yellow', 'orange', 'red'];

module.exports = function registerFolding(hexo) {
  const renderMd = makeTagRenderer(hexo);

  hexo.extend.tag.register('folding', function (args, content) {
    const raw = String((args || []).join(' ')).split(',');
    const props = [];
    let title = '';
    let open = false;

    if (raw.length > 1) {
      /* 第一个逗号前是属性区，可以叠写（"purple open"） */
      String(raw[0] || '').trim().split(/\s+/).forEach(function (w) {
        const low = w.toLowerCase();
        if (!low) return;
        /* open 单独记，别混进颜色属性里 —— 否则会输出 open open 两个同名属性 */
        if (low === 'open') { open = true; return; }
        if (COLORS.indexOf(low) !== -1) props.push(low);
      });
      title = raw.slice(1).join(',').trim();
    } else {
      title = String(raw[0] || '').trim();
    }

    const body = renderMd(content);

    return '<details class="folding-tag"' +
      (props.length ? ' ' + props.join(' ') : '') +
      (open ? ' open' : '') + '>' +
      '<summary>' + (title ? escapeHTML(title) : '展开') + '</summary>' +
      '<div class="content">' + (body || '') + '</div>' +
      '</details>\n';
  }, { ends: true });
};
