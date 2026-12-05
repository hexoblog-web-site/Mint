'use strict';

/* gallery 标签 —— 图片组
 *
 * 语法：
 *   {% gallery [列数] %}
 *   ![](/images/a.jpg)
 *   ![说明文字](/images/b.jpg)
 *   {% endgallery %}
 *
 *   列数省略时按图片数量自动决定：1–2 张三列、3–4 张两列、更多三列。
 *   小屏一律两列 / 一列，由 CSS 接管。
 *
 * 为什么单独解析而不是让 markdown 自己排：
 *   正文里的图片是流式块，一张一行、居中留白，六张图能占满两屏；
 *   相册需要的是等宽网格。这里把 `![]()` 抽出来重排成 grid，
 *   同时补上 mint-zoomable —— 复用文章页现成的灯箱，不额外引入插件。
 */

const escapeHTML = require('hexo-util').escapeHTML;

/* hexo-util 的 escapeHTML 会把 `/` 转成 &#x2F;（防闭合标签用），
   URL 里满屏实体虽然浏览器认，但读源码很脏；属性值只需要转这几个字符。 */
function attr(s) {
  return String(s == null ? '' : s)
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

const MD_IMG = /!\[([^\]]*)\]\(\s*([^\s)]+)(?:\s+["']([^"']*)["'])?\s*\)/g;
const HTML_IMG = /<img\b[^>]*?\bsrc=["']([^"']+)["'][^>]*>/gi;

function collect(content) {
  const raw = String(content || '');
  const out = [];
  let m;
  MD_IMG.lastIndex = 0;
  while ((m = MD_IMG.exec(raw)) !== null) {
    out.push({ src: m[2], alt: m[1] || '', title: m[3] || '' });
  }
  if (!out.length) {
    HTML_IMG.lastIndex = 0;
    while ((m = HTML_IMG.exec(raw)) !== null) {
      out.push({ src: m[1], alt: '', title: '' });
    }
  }
  return out;
}

function galleryTag(args, content) {
  const items = collect(content);
  if (!items.length) return '';

  let cols = parseInt(String((args || [])[0] || '').trim(), 10);
  if (!isFinite(cols) || cols < 1) {
    cols = items.length <= 2 ? 3 : (items.length <= 4 ? 2 : 3);
  }
  if (cols > 6) cols = 6;

  const html = items.map(function (it) {
    const cap = it.alt || it.title
      ? '<figcaption>' + escapeHTML(it.alt || it.title) + '</figcaption>'
      : '';
    return '<figure class="mint-gallery__item">' +
      '<img class="mint-zoomable" src="' + attr(it.src) + '" alt="' + attr(it.alt) + '"' +
      ' loading="lazy" decoding="async">' + cap + '</figure>';
  }).join('');

  return '<div class="mint-gallery mint-gallery--c' + cols + '">' + html + '</div>\n';
}

module.exports = function registerGallery(hexo) {
  const urlFor = require('hexo-util').url_for.bind(hexo);

  hexo.extend.tag.register('gallery', galleryTag, { ends: true });

  /* {% galleryGroup 名称, 说明, 链接, 封面 %} —— 一张「相册入口」卡。
     AnZhiYu 用它把多个相册串成目录；这里保持四个位置参数不变。 */
  hexo.extend.tag.register('galleryGroup', function (args) {
    const list = (args || []).join(' ').split(',');
    const name = String(list[0] || '').trim();
    const descr = String(list[1] || '').trim();
    const link = String(list[2] || '').trim();
    const img = String(list[3] || '').trim();
    if (!name) return '';

    const inner =
      (img ? '<img src="' + attr(urlFor(img)) + '" alt="" loading="lazy" decoding="async">' : '') +
      '<span class="mint-gallerygroup__text"><strong>' + escapeHTML(name) + '</strong>' +
      (descr ? '<em>' + escapeHTML(descr) + '</em>' : '') + '</span>';

    return link
      ? '<a class="mint-gallerygroup" href="' + attr(urlFor(link)) + '">' + inner + '</a>'
      : '<div class="mint-gallerygroup">' + inner + '</div>';
  }, { ends: false });
};
