'use strict';

/* flink 标签 —— 友链卡片组
 *
 * 语法（YAML，与 Butterfly 一致）：
 *   {% flink %}
 *   - class_name: 友情链接
 *     class_desc: 那些人，那些事
 *     link_list:
 *       - name: 名称
 *         link: https://example.com
 *         avatar: /images/avatar.png
 *         descr: 一句话介绍
 *   {% endflink %}
 *
 * 为什么在正文里再写一遍而不是直接读 _data：
 *   友链页要的是「全站一个来源」，而文章里的 flink 要的是「就地排一块」。
 *   前者归 helpers/flink.js（读 _data/flink.yml），后者归这个标签 ——
 *   同一个卡片样式，两种数据来源，互不干扰。
 */

const yaml = require('js-yaml');
const escapeHTML = require('hexo-util').escapeHTML;
const { url_for } = require('hexo-util');

/* href 要保留 / 与 :，只转义会破坏属性的字符 */
function attr(s) {
  return String(s == null ? '' : s)
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function isExternal(u) {
  return /^(https?:)?\/\//i.test(String(u || ''));
}

module.exports = function registerFlinkTag(hexo) {
  hexo.extend.tag.register('flink', function (args, content) {
    let groups;
    try {
      groups = yaml.load(String(content || ''));
    } catch (e) {
      hexo.log.warn('[mint] flink 标签里的 YAML 解析失败：' + e.message);
      return '';
    }
    if (!Array.isArray(groups)) return '';

    const html = groups.map(function (g) {
      if (!g || !Array.isArray(g.link_list) || !g.link_list.length) return '';
      const items = g.link_list.map(function (it) {
        if (!it || !it.link) return '';
        const name = it.name || it.link;
        const avatar = it.avatar ? url_for.call(hexo, it.avatar) : '';
        const href = isExternal(it.link) ? it.link : url_for.call(hexo, it.link);
        const target = isExternal(it.link) ? ' target="_blank" rel="noopener"' : '';
        const initial = escapeHTML(String(name).trim().charAt(0));
        return '<a class="mint-flink__item" href="' + attr(href) + '"' + target + '>' +
          '<span class="mint-flink__avatar">' +
          (avatar
            ? '<img src="' + attr(avatar) + '" alt="" loading="lazy" decoding="async"' +
              ' onerror="this.style.display=\'none\';this.nextElementSibling.style.display=\'flex\'">' +
              '<b class="mint-flink__initial" style="display:none">' + initial + '</b>'
            : '<b class="mint-flink__initial">' + initial + '</b>') +
          '</span>' +
          '<span class="mint-flink__info">' +
          '<strong>' + escapeHTML(name) + '</strong>' +
          (it.descr ? '<span>' + escapeHTML(it.descr) + '</span>' : '') +
          '</span></a>';
      }).join('');
      if (!items) return '';

      return '<div class="mint-flink__group">' +
        (g.class_name
          ? '<div class="mint-flink__title">' + escapeHTML(g.class_name) +
            (g.class_desc ? '<span>' + escapeHTML(g.class_desc) + '</span>' : '') + '</div>'
          : '') +
        '<div class="mint-flink__grid">' + items + '</div></div>';
    }).join('');

    if (!html) return '';
    return '<div class="mint-flink">' + html + '</div>\n';
  }, { ends: true });
};
