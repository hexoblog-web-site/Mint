'use strict';

/* score 标签 —— 星级评分
 *   {% score 4.5 %}        满分 5，可带小数
 *   {% score 4.5, 10 %}    自定义满分
 *
 * 半星用「两层星星 + 上层按百分比裁切」实现：
 *   底层是 5 颗空星，上层是 5 颗实星，容器 overflow:hidden、宽度按分数百分比给。
 *   比逐个判断「这颗是半星还是整星」简单，也不会在 4.3 分这种非半颗的值上失真。
 * 读屏只念 aria-label 里那句话，两层星星都是装饰。
 */

const esc = function (s) { return String(s).replace(/[<>&"]/g, ' '); };

module.exports = function registerScore(hexo) {
  hexo.extend.tag.register('score', function (args) {
    const list = (args || []).map(function (s) {
      return String(s == null ? '' : s).replace(/^['"]+|['"]+$/g, '').trim();
    }).filter(Boolean);

    const score = parseFloat(list[0]);
    if (!isFinite(score) || score < 0) return '';

    let max = parseFloat(list[1]);
    if (!isFinite(max) || max <= 0) max = 5;
    if (max > 10) max = 10;
    max = Math.round(max);

    const val = Math.min(score, max);
    const pct = (val / max) * 100;

    const stars = function (cls) {
      let out = '';
      for (let i = 0; i < max; i++) out += '<i class="' + cls + '"></i>';
      return out;
    };

    return '<span class="mint-score" role="img" aria-label="评分 ' + esc(val) + ' / ' + max + '">' +
      '<span class="mint-score__bar">' +
      '<span class="mint-score__base" aria-hidden="true">' + stars('ri-star-line') + '</span>' +
      '<span class="mint-score__fill" aria-hidden="true" style="width:' + pct.toFixed(2) + '%">' +
      stars('ri-star-fill') + '</span>' +
      '</span>' +
      '<span class="mint-score__num" aria-hidden="true">' + esc(val) + '</span>' +
      '</span>';
  }, { ends: false });
};
