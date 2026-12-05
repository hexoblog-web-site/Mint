'use strict';

/* ============================================================
 * {% image %} 带题注的单图 / {% inlineimage %} 行内小图
 *
 *   {% image /images/vue.png, alt=Vue 的 logo, width=50% %}
 *   {% inlineimage /images/vue.png, height=22px %}
 *
 * 和 Markdown 的 ![]() 区别：这个能写宽度、能带题注、能加底色。
 * AnZhiYu 的 image.js 来自 Volantis，参数格式是 `key=value` 逗号分隔，
 * 这里保持同样的写法，避免搬文章时改语法。
 * ============================================================ */

const { escapeHTML } = require('hexo-util');

function attr(s) {
  return String(s == null ? '' : s)
    .replace(/&/g, '&amp;').replace(/"/g, '&quot;')
    .replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

module.exports = function registerImage(hexo) {
  const urlFor = require('hexo-util').url_for.bind(hexo);

  hexo.extend.tag.register('image', function (args) {
    const list = (args || []).join(' ').split(',');
    const src = String(list[0] || '').trim();
    if (!src) return '';

    let alt = '';
    let bg = '';
    let style = '';
    list.slice(1).forEach(function (piece) {
      const kv = String(piece).trim();
      if (kv.indexOf('alt=') === 0) alt = kv.slice(4).trim();
      else if (kv.indexOf('width=') === 0) style += 'width:' + kv.slice(6).trim() + ';';
      else if (kv.indexOf('height=') === 0) style += 'height:' + kv.slice(7).trim() + ';';
      else if (kv.indexOf('bg=') === 0) bg = kv.slice(3).trim();
    });

    return '<figure class="mint-figure">' +
      '<div class="mint-figure__wrap"' + (bg ? ' style="background:' + attr(bg) + '"' : '') + '>' +
      '<img class="mint-figure__img mint-zoomable" src="' + attr(urlFor(src)) + '"' +
      (alt ? ' alt="' + attr(alt) + '"' : ' alt=""') +
      (style ? ' style="' + attr(style) + '"' : '') +
      ' loading="lazy" decoding="async"></div>' +
      (alt ? '<figcaption>' + escapeHTML(alt) + '</figcaption>' : '') +
      '</figure>';
  }, { ends: false });

  hexo.extend.tag.register('inlineimage', function (args) {
    const list = (args || []).join(' ').split(',');
    const src = String(list[0] || '').trim();
    if (!src) return '';
    let style = '';
    list.slice(1).forEach(function (piece) {
      const kv = String(piece).trim();
      if (kv.indexOf('height=') === 0) style += 'height:' + kv.slice(7).trim() + ';';
    });
    return '<img class="mint-inline-img mint-zoomable" src="' + attr(urlFor(src)) + '" alt=""' +
      (style ? ' style="' + attr(style) + '"' : '') + ' loading="lazy" decoding="async">';
  }, { ends: false });
};
