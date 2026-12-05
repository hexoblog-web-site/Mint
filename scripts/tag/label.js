'use strict';

/* label 标签 —— 行内标签
 *   {% label 文本 [颜色] %}
 *   颜色：default / blue / pink / red / purple / orange / green
 *   省略颜色时为 default（中性灰）。
 *
 * 与正文的胶囊（.post-tag）不同：label 是「段落里的一小块颜色」，
 * 高度跟着行高走，不做成按钮，也不能点。
 */

const escapeHTML = require('hexo-util').escapeHTML;

const COLORS = ['default', 'blue', 'pink', 'red', 'purple', 'orange', 'green'];

/* Butterfly 的中文颜色名也认 */
const ALIAS = {
  默认: 'default', 蓝: 'blue', 蓝色: 'blue', 粉: 'pink', 粉色: 'pink',
  红: 'red', 红色: 'red', 紫: 'purple', 紫色: 'purple',
  橙: 'orange', 橙色: 'orange', 绿: 'green', 绿色: 'green'
};

module.exports = function registerLabel(hexo) {
  hexo.extend.tag.register('label', function (args) {
    const raw = (args || []).map(function (s) {
      return String(s == null ? '' : s).replace(/^['"]+|['"]+$/g, '').trim();
    });
    const text = raw[0] || '';
    if (!text) return '';
    let color = (raw[1] || 'default').toLowerCase();
    color = ALIAS[raw[1]] || color;
    if (COLORS.indexOf(color) === -1) color = 'default';

    return '<span class="mint-label mint-label--' + color + '">' + escapeHTML(text) + '</span>';
  }, { ends: false });
};
