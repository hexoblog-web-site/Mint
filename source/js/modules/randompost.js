/* ============================================================
 * randompost.js — 侧栏「随机推荐」
 *
 * 静态站没有服务端随机：sidebar.ejs 把文章池（默认最近 40 篇，含封面）
 * 序列化进 <script type="application/json" class="random-post-pool">，
 * 这里在每次加载（含刷新）时洗牌抽 N 条，渲染成与「最近发布」
 * 完全相同的缩略图条目结构（.aside-list-item > .thumbnail + .content）。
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

  /* 侧栏窄屏是 display:none，这时留 lazy 不占流量；
     可见时改 eager —— 原生 lazy 按「离视口多远」判定，这块卡片正好挂在
     首屏下沿，最后两条常被留在阈值外一直不取，界面上是两个空框，
     要滚动或 hover 触发重算才补上（图片又在 overflow:hidden + 圆角容器里，
     Chromium 的重算更容易漏）。 */
  function isVisible(el) {
    return !!el.offsetParent;
  }

  /* 与「最近发布」一致的缩略图DOM：img / css 渐变 / 生成字三种封面 */
  function makeThumb(it, eager) {
    var a = document.createElement('a');
    a.className = 'thumbnail';
    a.href = it.u;
    a.title = it.t;
    a.tabIndex = -1;
    a.setAttribute('aria-hidden', 'true');

    var cv = it.cv || {};
    if (cv.type === 'img' && cv.value) {
      var img = document.createElement('img');
      img.alt = '';
      img.loading = eager ? 'eager' : 'lazy';   /* 先定 loading，再给 src */
      if (eager) img.setAttribute('fetchpriority', 'low');
      img.decoding = 'async';
      img.src = cv.value;
      if (cv.err) {
        img.onerror = function () { this.onerror = null; this.src = cv.err; };
      } else {
        img.onerror = function () { this.onerror = null; this.style.display = 'none'; };
      }
      a.appendChild(img);
    } else if (cv.type === 'css' && cv.value) {
      var css = document.createElement('span');
      css.className = 'thumbnail-css';
      css.style.background = cv.value;
      css.setAttribute('aria-hidden', 'true');
      a.appendChild(css);
    } else {
      var gen = document.createElement('span');
      gen.className = 'thumbnail-generated';
      gen.style.setProperty('--gen-a', cv.a || '#888');
      gen.style.setProperty('--gen-b', cv.b || '#555');
      gen.textContent = cv.m || (it.t || '').trim().charAt(0);
      a.appendChild(gen);
    }
    return a;
  }

  function render(box, items, eager) {
    var frag = document.createDocumentFragment();

    items.forEach(function (it) {
      var row = document.createElement('div');
      row.className = 'aside-list-item';

      var cont = document.createElement('div');
      cont.className = 'content';

      /* 标题走 tone-N 交替色，与「最近发布」同一套色板 */
      var title = document.createElement('a');
      title.className = 'title tone-' + (it.tone || 1);
      title.href = it.u;
      title.title = it.t;
      title.textContent = it.t;
      cont.appendChild(title);

      var time = document.createElement('time');
      time.dateTime = it.d || '';
      time.title = '发表于 ' + (it.d || '');
      time.textContent = it.d || '';
      cont.appendChild(time);

      row.appendChild(makeThumb(it, eager));
      row.appendChild(cont);
      frag.appendChild(row);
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
      render(box, items, isVisible(box));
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
