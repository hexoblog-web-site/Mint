'use strict';
/* ============================================================
 * diagram.js — {% mermaid %} 与 {% chartjs %} 的前端渲染
 *
 * 两个库都不小（mermaid ≈ 1MB、Chart.js ≈ 200KB），所以：
 *   · 页面里没有对应元素就完全不下载；
 *   · 有元素才动态 import / 插 <script>，且只插一次。
 *
 * 切深浅色时图要跟着换：
 *   mermaid 的配色是渲染时烧进 SVG 的，改 CSS 改不动它 —— 所以正文里
 *   存了一份 data-src，切主题时把节点还原成源码再重画一遍。
 *   Chart.js 用实例 destroy + 重建，配置本来就在 DOM 里。
 * ============================================================ */
(function () {
  var root = document.documentElement;
  var conf = document.querySelector('script[data-mermaid], script[data-chartjs]');
  var mermaidUrl = conf && conf.getAttribute('data-mermaid');
  var chartUrl = conf && conf.getAttribute('data-chartjs');

  function isDark() {
    return root.getAttribute('data-theme') === 'dark';
  }

  /* ---------- mermaid ---------- */
  var mermaidLib = null;
  var mermaidLoading = null;

  /* 加载 mermaid：UMD 走 <script>，ESM（.mjs）才用动态 import。
   * 之前只认 import()，遇到 CDN 的 .mjs 入口时，模块图里还会再拉一堆 chunk，
   * 只要其中一环被墙或 CSP 拦掉，promise 就永远不落定 —— 页面表现是
   * 「mermaid 源码原样躺在框里」，看不出错。UMD 是单文件，一次请求就到。 */
  function loadMermaid() {
    if (mermaidLib) return Promise.resolve(mermaidLib);
    if (mermaidLoading) return mermaidLoading;
    if (!mermaidUrl) return Promise.resolve(null);

    if (/\.mjs(?:\?|$)/.test(mermaidUrl)) {
      mermaidLoading = import(mermaidUrl).then(function (mod) {
        mermaidLib = mod.default || mod;
        return mermaidLib;
      });
      return mermaidLoading;
    }

    mermaidLoading = new Promise(function (resolve, reject) {
      if (window.mermaid) { mermaidLib = window.mermaid; resolve(mermaidLib); return; }
      var s = document.createElement('script');
      s.src = mermaidUrl;
      s.async = true;
      s.onload = function () {
        mermaidLib = window.mermaid || null;
        if (mermaidLib) resolve(mermaidLib);
        else reject(new Error('mermaid 未挂到 window'));
      };
      s.onerror = reject;
      document.head.appendChild(s);
    });
    return mermaidLoading;
  }

  function resetMermaid() {
    var nodes = document.querySelectorAll('pre.mermaid');
    Array.prototype.forEach.call(nodes, function (el) {
      if (!el.getAttribute('data-src')) return;
      if (el.querySelector('svg')) {
        el.textContent = el.getAttribute('data-src');
        el.removeAttribute('data-processed');
      }
    });
    return nodes;
  }

  function renderMermaid() {
    var nodes = resetMermaid();
    if (!nodes.length || !mermaidUrl) return;

    loadMermaid().then(function (mermaid) {
      if (!mermaid) return;
      mermaid.initialize({
        startOnLoad: false,
        theme: isDark() ? 'dark' : 'default',
        securityLevel: 'loose',
        fontFamily: 'inherit'
      });
      return mermaid.run({ nodes: Array.prototype.slice.call(nodes), suppressErrors: true });
    }).catch(function () {
      /* 库加载失败（离线 / CDN 被墙）时保留源码块，至少能读到图的内容 */
    });
  }

  /* ---------- chartjs ---------- */
  var chartLoading = null;

  function loadChart() {
    if (window.Chart) return Promise.resolve(window.Chart);
    if (chartLoading) return chartLoading;
    chartLoading = new Promise(function (resolve, reject) {
      var s = document.createElement('script');
      s.src = chartUrl;
      s.async = true;
      s.onload = function () { resolve(window.Chart); };
      s.onerror = reject;
      document.head.appendChild(s);
    });
    return chartLoading;
  }

  function renderCharts() {
    var wraps = document.querySelectorAll('.mint-chart');
    if (!wraps.length || !chartUrl) return;

    loadChart().then(function (Chart) {
      if (!Chart) return;
      Chart.defaults.color = isDark() ? '#A1A2B8' : '#63636A';
      Chart.defaults.borderColor = isDark() ? 'rgba(255,255,255,.09)' : 'rgba(0,0,0,.07)';
      Chart.defaults.font.family = getComputedStyle(document.body).fontFamily;

      Array.prototype.forEach.call(wraps, function (w) {
        var canvas = w.querySelector('canvas');
        var cfgEl = w.querySelector('.mint-chart-config');
        if (!canvas || !cfgEl) return;

        var cfg;
        try {
          cfg = JSON.parse(cfgEl.textContent);
        } catch (e) {
          return;
        }

        if (canvas.__mintChart) {
          canvas.__mintChart.destroy();
          canvas.__mintChart = null;
        }

        cfg.options = cfg.options || {};
        /* 容器高度由 CSS 给（16:9），让图表撑满它，而不是按宽度算出一个正方形 */
        if (cfg.options.maintainAspectRatio === undefined) cfg.options.maintainAspectRatio = false;
        if (cfg.options.responsive === undefined) cfg.options.responsive = true;

        try {
          canvas.__mintChart = new Chart(canvas, cfg);
        } catch (e) { /* 配置写错时不影响其它图 */ }
      });
    }).catch(function () {});
  }

  /* ---------- 启动 ---------- */
  function boot() {
    renderMermaid();
    renderCharts();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }

  /* 主题切换：重画。监听 documentElement 的 data-theme —— 那是全站唯一的开关 */
  if (window.MutationObserver) {
    new MutationObserver(function () {
      if (!document.querySelector('pre.mermaid, .mint-chart')) return;
      renderMermaid();
      renderCharts();
    }).observe(root, { attributes: true, attributeFilter: ['data-theme'] });
  }
})();
