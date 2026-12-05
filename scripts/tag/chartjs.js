'use strict';

/* chartjs 标签 —— 图表
 *
 *   {% chartjs %}
 *   {
 *     "type": "bar",
 *     "data": { "labels": ["一月","二月"], "datasets": [{ "label": "访问量", "data": [120, 180] }] }
 *   }
 *   {% endchartjs %}
 *
 * 正文里写的是 Chart.js 的原生配置对象（不改写、不封装 DSL）：
 *   官网文档能直接抄，抄完就能用，不用再学一套主题私有语法。
 *
 * 配置存进 <script type="application/json"> 而不是塞进 data-* 属性：
 *   JSON 里的引号一旦进属性就得全转成 &quot;，源码几乎没法读，也容易转义出错。
 *   < 统一转成 \u003c，防止配置里出现 </script> 提前截断。
 */

const { escapeHTML } = require('hexo-util');

module.exports = function registerChartjs(hexo) {
  hexo.extend.tag.register('chartjs', function (args, content) {
    const raw = String(content || '').trim();
    if (!raw) return '';

    let json;
    try {
      json = JSON.parse(raw);
    } catch (e) {
      hexo.log.warn('[mint] chartjs 配置不是合法 JSON：' + e.message);
      return '<div class="mint-chart mint-chart--error">图表配置解析失败，请检查 JSON。</div>';
    }

    const type = json && typeof json.type === 'string' ? json.type : 'chart';
    const safe = JSON.stringify(json).replace(/</g, '\\u003c');

    return '<div class="mint-chart">' +
      '<div class="mint-chart__canvas">' +
      '<canvas role="img" aria-label="' + escapeHTML(type) + ' 图表"></canvas>' +
      '</div>' +
      '<script type="application/json" class="mint-chart-config">' + safe + '</script>' +
      '</div>\n';
  }, { ends: true });
};
