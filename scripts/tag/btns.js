'use strict';

/* ============================================================
 * {% btns %} + {% cell %} 图标按钮组
 *
 *   {% btns grid3 %}
 *   {% cell 文档, https://hexo.io/docs/, ri-book-line %}
 *   {% cell 源码, https://github.com/, /images/Frame-Hexo.svg %}
 *   {% endbtns %}
 *
 * 视觉照搬 AnZhiYu 的 btns.styl：每个格子是一块浅灰方块，图标做成
 * 64×64 的白底圆角块**浮在方块上方**（负 margin-top 拉出去），
 * 悬停时图标放大 1.1 并上浮 8px —— 整块的节奏就在这一下上。
 *
 * 容器修饰词（与 AnZhiYu 一致）：wide / fill / around / center /
 * grid2 / grid3 / grid4 / grid5 / circle / rounded。
 * cell 的第三个参数：`ri-*` 当图标字体，其余当图片地址。
 * 不传第三个参数时给一个本地默认图 —— AnZhiYu 用的是远端 CDN 上的一张
 * default.svg，外网一断就满屏破图，这里换成本地图标。
 * ============================================================ */

const { escapeHTML } = require('hexo-util');

function attr(s) {
  return String(s == null ? '' : s)
    .replace(/&/g, '&amp;').replace(/"/g, '&quot;')
    .replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

module.exports = function registerBtns(hexo) {
  const urlFor = require('hexo-util').url_for.bind(hexo);
  const DEFAULT_ICON = urlFor('/images/favicon.svg');

  hexo.extend.tag.register('btns', function (args, content) {
    const cls = (args || []).map(function (s) { return String(s).trim(); }).filter(Boolean);
    return '<div class="btns' + (cls.length ? ' ' + cls.join(' ') : '') + '">' +
      (content || '') + '</div>';
  }, { ends: true });

  hexo.extend.tag.register('cell', function (args) {
    const list = (args || []).join(' ').split(',');
    const text = String(list[0] || '').trim();
    const url = String(list[1] || '').trim();
    const icon = String(list[2] || '').trim();

    if (!text) return '';

    const href = url ? ' href="' + attr(urlFor(url)) + '"' : '';
    /* 没有链接时用 span：AnZhiYu 给 <a> 加 [href] 判断来区分可点状态，
     * 这里直接换标签，语义更准，样式也能少一层选择器 */
    const tag = url ? 'a' : 'span';

    const lead = /^ri-/.test(icon)
      ? '<i class="' + attr(icon) + '" aria-hidden="true"></i>'
      : '<img src="' + attr(icon ? urlFor(icon) : DEFAULT_ICON) + '" alt="" loading="lazy" decoding="async">';

    return '<' + tag + ' class="button no-text-decoration"' + href +
      ' title="' + attr(text) + '">' + lead + text + '</' + tag + '>';
  }, { ends: false });
};
