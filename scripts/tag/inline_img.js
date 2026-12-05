'use strict';

/* inlineImg 标签 —— 行内小图（徽章、图标、表情）
 *   {% inlineImg 图片地址 [高度] %}
 *
 * 与正文 <img> 的区别：正文图片是块级、居中、带灯箱；
 * 行内图跟着文字走，垂直居中，不放大、不加边框 —— 它是「一个大号的字符」。
 */

const { url_for } = require('hexo-util');

function attr(s) {
  return String(s == null ? '' : s)
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

module.exports = function registerInlineImg(hexo) {
  hexo.extend.tag.register('inlineImg', function (args) {
    const list = (args || []).map(function (s) {
      return String(s == null ? '' : s).replace(/^['"]+|['"]+$/g, '').trim();
    }).filter(Boolean);

    const src = list[0] || '';
    if (!src) return '';

    let height = list[1] || '';
    /* 只接受数字或 px/em/rem：别的单位（含 url、表达式）一律忽略，避免把样式写坏 */
    if (height && !/^\d+(?:\.\d+)?(?:px|em|rem)?$/.test(height)) height = '';
    if (height && !/[a-z]/i.test(height)) height += 'px';

    const style = height ? ' style="height:' + height + '"' : '';
    return '<img class="mint-inline-img" src="' + attr(url_for.call(hexo, src)) + '" alt=""' +
      style + ' loading="lazy" decoding="async">';
  }, { ends: false });
};
