'use strict';

/* ============================================================
 * {% icon %} 图标
 *
 *   {% icon ri-github-fill %}       → Remix Icon 字体
 *   {% icon ri-star-line 1.4 %}     → 指定字号（em）
 *   {% icon #my-symbol %}           → SVG symbol（主题自带的 sprite）
 *
 * AnZhiYu 只支持自己的 iconfont（`<use xlink:href="#id">`）。
 * mint 用的是 Remix Icon 字体，所以这里两种都认：`ri-*` 走字体，
 * `#xxx` 走 sprite —— 老文章里的 iconfont 写法也能继续用。
 * ============================================================ */

const { escapeHTML } = require('hexo-util');

module.exports = function registerIcon(hexo) {
  hexo.extend.tag.register('icon', function (args) {
    const name = String((args || [])[0] || '').trim();
    const size = String((args || [])[1] || '').trim();
    if (!name) return '';

    const style = size ? ' style="font-size:' + Number(size || 1) + 'em;width:' + Number(size || 1) + 'em;height:' + Number(size || 1) + 'em"' : '';

    if (name.charAt(0) === '#') {
      return '<svg class="mint-icon" aria-hidden="true"' + style + '><use xlink:href="' +
        escapeHTML(name) + '"></use></svg>';
    }
    return '<i class="mint-icon ' + escapeHTML(name) + '" aria-hidden="true"' + style + '></i>';
  }, { ends: false });
};
