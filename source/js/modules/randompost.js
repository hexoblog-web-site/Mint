/* ============================================================
 * randompost.js — 侧栏「随机推荐」
 *
 * 静态站没有服务端随机：sidebar.ejs 只把文章池（默认最近 40 篇）
 * 序列化进 <script type="application/json" class="random-post-pool">，
 * 这里在每次加载（含刷新）时洗牌抽 N 条，渲染成与「今日热门」
 * 完全相同的条目结构（.hot-post-link > .post-rank + .post-title-container）。
 *
 * 点右上角「换一批」可以就地再抽一次，会排除与当前这批完全相同的组合。
 * 文本一律走 textContent，不拼 innerHTML —— 标题里带 < > & 也不会破版。
 * ============================================================ */
(function () {
  'use strict';

  var CARD_ID = 'card-randompost';
  var POOL_SEL = '.random-post-pool';

  /* Fisher–Yates 洗牌后取前 n 条 */
  function pick(pool, n) {
    var arr = pool.slice();
    for (var i = arr.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var t = arr[i];
      arr[i] = arr[j];
      arr[j] = t;
    }
    return arr.slice(0, Math.min(n, arr.length));
  }

  function same(a, b) {
    if (!a || !b || a.length !== b.length) return false;
    for (var i = 0; i < a.length; i++) {
      if (a[i].u !== b[i].u) return false;
    }
    return true;
  }

  function render(box, items) {
    var frag = document.createDocumentFragment();

    items.forEach(function (it, i) {
      var a = document.createElement('a');
      a.className = 'hot-post-link';
      a.href = it.u;
      a.title = it.t;

      var rank = document.createElement('span');
      rank.className = 'post-rank';
      rank.setAttribute('data-rank', String(i + 1));
      rank.textContent = String(i + 1);

      var cont = document.createElement('div');
      cont.className = 'post-title-container';

      /* 对齐 Butterfly 的 a.title(href title=title)：标题元素自带 title，
         单行截断后 hover 由浏览器原生提示完整标题 */
      var title = document.createElement('span');
      title.className = 'post-title';
      title.title = it.t;
      title.textContent = it.t;

      cont.appendChild(title);
      a.appendChild(rank);
      a.appendChild(cont);
      frag.appendChild(a);
    });

    box.textContent = '';
    box.appendChild(frag);
  }

  function init() {
    var box = document.getElementById(CARD_ID);
    if (!box) return;

    var poolEl = box.parentNode.querySelector(POOL_SEL);
    if (!poolEl) return;

    var pool;
    try {
      pool = JSON.parse(poolEl.textContent);
    } catch (e) {
      return;
    }
    if (!Array.isArray(pool) || !pool.length) return;

    var count = Math.max(1, parseInt(box.getAttribute('data-count'), 10) || 5);
    var current = null;

    function next() {
      var items = pick(pool, count);
      /* 池子小的时候有概率抽到同一批，最多重试 3 次 */
      for (var k = 0; k < 3 && same(items, current); k++) {
        items = pick(pool, count);
      }
      current = items;
      render(box, items);
    }

    next();

    var btn = box.parentNode.querySelector('#random-post-refresh');
    if (btn) {
      btn.addEventListener('click', function (e) {
        e.preventDefault();
        next();
        btn.classList.remove('is-spin');
        void btn.offsetWidth;          /* 强制回流，让动画能重复触发 */
        btn.classList.add('is-spin');
      });
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
