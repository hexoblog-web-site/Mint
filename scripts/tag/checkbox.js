'use strict';

/* ============================================================
 * {% checkbox %} / {% radio %} 清单项
 *
 *   写法与 AnZhiYu 完全一致（第一个逗号前是修饰词，之后是正文）：
 *   {% checkbox 待办事项 %}
 *   {% checkbox checked, 已完成 %}
 *   {% checkbox blue checked, 强调色 + 勾上 %}
 *   {% checkbox minus, 减号图标 %}       minus / plus / times 换图标
 *   {% radio 选项 A %}                  radio 只多一个圆点动画
 *
 * 两处有意的差别：
 *   1. 外层用 <label> 而不是 <div>。AnZhiYu 给 input 加了
 *      pointer-events:none，结构又是 div，结果点文字勾不动，只有
 *      16px 的小方块能点；label 让整行都能点，且不用写 JS。
 *   2. 正文走一遍 Markdown（AnZhiYu 也这么做），所以行内代码、粗体可用。
 *   老文章里手写的 <div class="checkbox"> 外观照样生效，只多点不到文字。
 * ============================================================ */

const makeTagRenderer = require('../common/tag-render');

const COLORS = ['red', 'green', 'yellow', 'cyan', 'blue',
  'orange', 'pink', 'purple', 'gray'];
const ICONS = ['minus', 'plus', 'times'];

module.exports = function registerCheckbox(hexo) {
  const renderMd = makeTagRenderer(hexo);

  function build(kind) {
    return function (args) {
      const raw = String((args || []).join(' ')).split(',');
      const mods = [];
      let checked = false;
      let color = '';
      let icon = '';
      const text = [];

      /* 第一个逗号前是修饰词，可以叠写（"blue checked"）；之后整段都算正文，
       * 这样正文里出现 "red" 不会被当成颜色吃掉 */
      if (raw.length > 1) {
        String(raw[0] || '').trim().split(/\s+/).forEach(function (w) {
          const low = w.toLowerCase();
          if (!low) return;
          if (low === 'checked') { checked = true; return; }
          if (!color && COLORS.indexOf(low) !== -1) { color = low; mods.push(low); return; }
          if (!icon && ICONS.indexOf(low) !== -1) { icon = low; mods.push(low); return; }
          mods.push(low); /* 不认识的词原样当 class，和 AnZhiYu 的行为一致 */
        });
        text.push(raw.slice(1).join(','));
      } else {
        text.push(raw[0] || '');
      }

      const body = renderMd(text.join(','));
      if (!body) return '';

      return '<label class="checkbox' + (mods.length ? ' ' + mods.join(' ') : '') + '">' +
        '<input type="' + kind + '"' + (checked ? ' checked="checked"' : '') + '>' +
        body +
        '</label>\n';
    };
  }

  hexo.extend.tag.register('checkbox', build('checkbox'), { ends: false });
  hexo.extend.tag.register('radio', build('radio'), { ends: false });
};
