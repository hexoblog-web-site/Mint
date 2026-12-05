'use strict';

/* ============================================================
 * {% intCard %} 介绍卡
 *
 *   {% intCard link, img, tip, cardTitle, logo, title, subTitle %}
 *   七个位置参数：链接 / 背景图 / 角标 / 大标题 / 头像 / 昵称 / 签名
 *
 * 视觉照搬 AnZhiYu 的 Introduction-card.styl（116 行）：
 * 卡片宽 60%（1200 以下 80%，768 以下拉满）、高 520px、圆角 15px；
 * 竖向按 80/20 分区 —— 上面是铺满的背景图，角标与大标题压在左下角；
 * 下面是一条细带，左头像右「前往」胶囊。按下时整卡缩到 0.97。
 *
 * 参数切分同时认逗号和空格：AnZhiYu 用空格（`{% intCard a b c d e f g %}`），
 * 逗号写法更易读，两种都收。
 * ============================================================ */

const { escapeHTML } = require('hexo-util');

function attr(s) {
  return String(s == null ? '' : s)
    .replace(/&/g, '&amp;').replace(/"/g, '&quot;')
    .replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

module.exports = function registerIntCard(hexo) {
  const urlFor = require('hexo-util').url_for.bind(hexo);

  hexo.extend.tag.register('intCard', function (args) {
    const joined = String((args || []).join(' '));
    /* 有逗号就按逗号切（允许逗号后带空格），没有就按空格切 —— AnZhiYu 的写法 */
    const list = (joined.indexOf(',') !== -1 ? joined.split(/\s*,\s*/) : joined.split(/\s+/))
      .map(function (s) { return String(s).trim(); });

    const link = list[0] || '';
    const img = list[1] || '';
    const tip = list[2] || '';
    const cardTitle = list[3] || '';
    const logo = list[4] || '';
    const title = list[5] || '';
    const subTitle = list[6] || '';

    const hasBottom = !!(logo || title || subTitle);

    const bottom = hasBottom
      ? '<div class="introduction-card-bottom">' +
          '<div class="left">' +
            (logo ? '<img src="' + attr(urlFor(logo)) + '" class="no-lightbox" alt="" loading="lazy" decoding="async">' : '') +
            '<div class="info">' +
              (title ? '<div class="title">' + escapeHTML(title) + '</div>' : '') +
              (subTitle ? '<div class="subTitle">' + escapeHTML(subTitle) + '</div>' : '') +
            '</div>' +
          '</div>' +
          '<div class="right"><a href="' + attr(urlFor(link)) + '" class="no-text-decoration no-lightbox">前往</a></div>' +
        '</div>'
      : '';

    const style = hasBottom ? '' : ' style="height:100%;border-radius:15px"';
    const topStyle = hasBottom ? '' : ' style="height:100%;border-radius:15px"';

    /* 背景图走 <img> 而不是 background-image：AnZhiYu 也这么做，
     * 好处是能拿到原生的 lazy / decoding 与 object-fit */
    const cover = img
      ? '<img src="' + attr(urlFor(img)) + '" alt="" loading="lazy" decoding="async">'
      : '';

    return '<div class="introduction-card">' +
      '<div class="introduction-card-top"' + topStyle + '>' +
        '<div class="int-card-info">' +
          (tip ? '<div class="int-tip">' + escapeHTML(tip) + '</div>' : '') +
          (cardTitle ? '<div class="int-cardTitle">' + escapeHTML(cardTitle) + '</div>' : '') +
        '</div>' +
        cover +
      '</div>' + bottom +
      '</div>\n';
  }, { ends: false });
};
