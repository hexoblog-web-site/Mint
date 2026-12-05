'use strict';

/* btn 标签 —— 按钮
 *
 * 语法：
 *   {% btn 'url', 文本, 图标, 样式 %}
 *   样式：outline（描边）/ center（居中）/ larger（大号）/ block（整行），可叠加
 *
 * Butterfly 里叫 btn，这里同时注册 button 作为别名，老文章用哪个都能跑。
 *
 * 参数按逗号切分（和 link 标签同一套习惯）：链接里有空格时必须用引号包住，
 * 文字里含逗号则没法表达 —— 这是 Butterfly 的既有约定，保持一致比「更聪明」重要。
 *
 * 图标优先认 Remix（ri-xxx）；教程里常见的 Font Awesome 写法（fas fa-download）
 * 做一层映射 —— 本站不加载 FA，直接把类名丢进 DOM 只会得到一个空图标。
 */

const { url_for } = require('hexo-util');

const FA_MAP = {
  'fa-home': 'ri-home-4-line',
  'fa-download': 'ri-download-line',
  'fa-link': 'ri-link',
  'fa-external-link': 'ri-external-link-line',
  'fa-arrow-right': 'ri-arrow-right-line',
  'fa-arrow-left': 'ri-arrow-left-line',
  'fa-heart': 'ri-heart-3-line',
  'fa-star': 'ri-star-line',
  'fa-code': 'ri-code-line',
  'fa-github': 'ri-github-line',
  'fa-book': 'ri-book-2-line',
  'fa-search': 'ri-search-line',
  'fa-play': 'ri-play-line',
  'fa-archive': 'ri-archive-line'
};

function clean(s) {
  return String(s == null ? '' : s).replace(/^['"]+|['"]+$/g, '').trim();
}

function attr(s) {
  return String(s == null ? '' : s)
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function escText(s) {
  return String(s == null ? '' : s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function resolveIcon(raw) {
  if (!raw) return '';
  const name = clean(raw);
  if (/^ri-[a-z0-9-]+$/i.test(name)) return name;
  const m = name.match(/fa-[a-z0-9-]+/i);
  if (m && FA_MAP[m[0]]) return FA_MAP[m[0]];
  return '';
}

module.exports = function registerBtn(hexo) {
  const build = function (args) {
    /* 先把 Hexo 切好的参数拼回一行，再按逗号分段 —— 与 link 标签同一套解析 */
    const list = clean(args.join(' ')).split(',').map(clean).filter(Boolean);
    if (!list.length) return '';

    const href = list[0] || '#';
    const text = list[1] || href;
    const icon = resolveIcon(list[2]);
    const styles = (list[3] || '').toLowerCase();

    const cls = ['mint-btn'];
    if (/outline/.test(styles)) cls.push('mint-btn--outline');
    if (/center/.test(styles)) cls.push('mint-btn--center');
    if (/larger|large/.test(styles)) cls.push('mint-btn--larger');
    if (/block/.test(styles)) cls.push('mint-btn--block');

    const isOut = /^(https?:)?\/\//i.test(href);
    const target = isOut ? ' target="_blank" rel="noopener external nofollow noreferrer"' : '';

    return '<a class="' + cls.join(' ') + '" href="' + attr(url_for.call(hexo, href)) + '"' + target + '>' +
      (icon ? '<i class="' + icon + '" aria-hidden="true"></i>' : '') +
      '<span>' + escText(text) + '</span></a>';
  };

  hexo.extend.tag.register('btn', build, { ends: false });
  hexo.extend.tag.register('button', build, { ends: false });
};
