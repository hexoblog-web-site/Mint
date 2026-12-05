'use strict';

/* ============================================================
 * {% p %} / {% span %} 带颜色的段落与行内文字
 *
 *   {% p red, 一段红色的话 %}
 *   {% span blue, 蓝色字 %}
 *
 * 颜色名直接变成类名（mint-p red），复用 tag-plugins.css 里那一组颜色类，
 * 不另建色板 —— AnZhiYu 也是这么做的，颜色类名在主题里是全局共用的。
 * ============================================================ */

const { escapeHTML } = require('hexo-util');

function parse(args) {
  const list = (args || []).join(' ').split(',');
  const color = String(list[0] || '').trim();
  const text = list.slice(1).join(',').trim() || color;
  return { color: color, text: text };
}

module.exports = function registerSpan(hexo) {
  hexo.extend.tag.register('p', function (args) {
    const it = parse(args);
    return '<p class="mint-p' + (it.color ? ' ' + it.color : '') + '">' + escapeHTML(it.text) + '</p>';
  }, { ends: false });

  hexo.extend.tag.register('span', function (args) {
    const it = parse(args);
    return '<span class="mint-p' + (it.color ? ' ' + it.color : '') + '">' + escapeHTML(it.text) + '</span>';
  }, { ends: false });
};
