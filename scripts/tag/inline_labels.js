'use strict';

/* ============================================================
 * 行内装饰六件套：u / emp / wavy / del / kbd / psw
 *
 *   {% u 下划线 %}  {% emp 强调 %}  {% wavy 波浪线 %}
 *   {% del 删除线 %}  {% kbd Ctrl %}  {% psw 密码 %}
 *
 * AnZhiYu 直接吐 <emp> <wavy> <psw> 这类自定义元素 —— 浏览器认，
 * 但语义上是空的、也过不了校验。这里换成带类名的标准元素，
 * 视觉一致，DOM 合法。
 *
 * 六个注册写成六行而不是循环：`node tools/count-tags.js` 靠静态扫描
 * 注册名来数标签，写成 `register(name, ...)` 的循环它数不到。
 * ============================================================ */

const { escapeHTML } = require('hexo-util');

module.exports = function registerInlineLabels(hexo) {
  const text = function (args) {
    return escapeHTML((args || []).join(' '));
  };

  hexo.extend.tag.register('u', function (args) {
    return '<u>' + text(args) + '</u>';
  }, { ends: false });

  hexo.extend.tag.register('del', function (args) {
    return '<del>' + text(args) + '</del>';
  }, { ends: false });

  hexo.extend.tag.register('kbd', function (args) {
    return '<kbd class="mint-kbd">' + text(args) + '</kbd>';
  }, { ends: false });

  hexo.extend.tag.register('emp', function (args) {
    return '<span class="mint-emp">' + text(args) + '</span>';
  }, { ends: false });

  hexo.extend.tag.register('wavy', function (args) {
    return '<span class="mint-wavy">' + text(args) + '</span>';
  }, { ends: false });

  hexo.extend.tag.register('psw', function (args) {
    return '<span class="mint-psw">' + text(args) + '</span>';
  }, { ends: false });
};
