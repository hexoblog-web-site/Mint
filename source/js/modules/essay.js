/* ============================================================
 * essay.js — 即刻横条的竖向轮播
 * 原站节奏：每 5s 上移一条（单条 30px，transition 1s）；
 *   末尾补一条首条副本 → 滑到副本后无过渡归零，做无缝回环；
 *   鼠标悬停暂停，移开继续。
 * 条里每一条标题本身就是链接（直达那一条），右侧箭头的 href 跟着
 * 当前显示的那一条走 —— 点标题、点箭头都能进文章，落点一致。
 * ============================================================ */
(function () {
  var carousel = document.querySelector('.essayCarousel');
  if (!carousel) return;

  var items = [].slice.call(carousel.querySelectorAll('.essayItem'));
  if (!items.length) return;

  var moreBtn = document.querySelector('.essayMoreBtn');

  /* 右箭头对齐「当前这一条」：轮播到哪，href 就指哪 */
  function syncMore(at) {
    if (!moreBtn) return;
    var el = items[at] || items[0];
    if (!el) return;
    var href = el.getAttribute('href');
    if (href) {
      moreBtn.setAttribute('href', href);
      var hint = el.getAttribute('title');
      if (hint) moreBtn.setAttribute('title', hint);
    }
  }

  syncMore(0);

  if (items.length < 2) return; /* 只有一条就静止，不做无意义的位移 */

  var interval = parseInt(carousel.getAttribute('data-interval'), 10);
  if (!interval || interval < 1000) interval = 5000;

  var step = items[0].offsetHeight || 30;
  var count = items.length;
  var index = 0;
  var timer = null;

  /* 复制首条垫在末尾：滑到它时画面等同于第一条，再做瞬时归零就看不出来 */
  var ghost = items[0].cloneNode(true);
  ghost.setAttribute('aria-hidden', 'true');
  ghost.setAttribute('tabindex', '-1');
  carousel.appendChild(ghost);

  function next() {
    index += 1;
    carousel.style.transition = 'transform 1s';
    carousel.style.transform = 'translateY(' + (-index * step) + 'px)';
    syncMore(index % count);

    if (index === count) {
      window.setTimeout(function () {
        if (index !== count) return;
        carousel.style.transition = 'none';
        carousel.style.transform = 'translateY(0)';
        void carousel.offsetHeight; /* 强制回流，否则 none 不生效 */
        index = 0;
        syncMore(0);
      }, 1000);
    }
  }

  function start() {
    stop();
    timer = window.setInterval(next, interval);
  }
  function stop() {
    if (timer) {
      window.clearInterval(timer);
      timer = null;
    }
  }

  var hoverArea = carousel.closest('.essayCarouselWrapper') || carousel;

  window.addEventListener('pageshow', function (e) {
    if (e.persisted) start(); /* 从 bfcache 回来时重启 */
  });
  document.addEventListener('visibilitychange', function () {
    if (document.hidden) stop();
    else start();
  });
  ['mouseenter', 'focusin'].forEach(function (ev) {
    hoverArea.addEventListener(ev, stop);
  });
  ['mouseleave', 'focusout'].forEach(function (ev) {
    hoverArea.addEventListener(ev, start);
  });

  start();
})();
