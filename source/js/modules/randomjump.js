/* ============================================================
 * randomjump.js — 「随便逛逛」随机打开一篇文章
 *
 * 静态站没有服务端随机：post.ejs 把全部文章路径序列化进
 * <script type="application/json" class="random-jump-pool">，
 * 这里在点击时抽一条，排除当前页，避免「点了回到原地」。
 *
 * 池子内联在 HTML 里而不是点击时 fetch：省一次请求、零等待，
 * 也不受缓存策略影响。没有 JS 时链接仍指向归档页（post.ejs 的 href）。
 *
 * 修饰键 / 中键点击不拦截，保留「新标签页打开」的原生行为。
 * ============================================================ */
(function () {
  'use strict';

  var LINK_SEL = '[data-random-jump]';
  var POOL_SEL = '.random-jump-pool';

  function init() {
    var link = document.querySelector(LINK_SEL);
    var poolEl = document.querySelector(POOL_SEL);
    if (!link || !poolEl) return;

    var pool;
    try {
      pool = JSON.parse(poolEl.textContent);
    } catch (e) {
      return;
    }
    if (!Array.isArray(pool) || pool.length < 2) return;

    var current = link.getAttribute('data-random-current') || '';

    link.addEventListener('click', function (e) {
      /* 新标签页 / 新窗口 / 下载等原生行为一律放行 */
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;

      var cand = pool.filter(function (u) { return u !== current; });
      if (!cand.length) cand = pool;

      e.preventDefault();
      window.location.href = cand[Math.floor(Math.random() * cand.length)];
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
