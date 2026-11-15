/* ============================================================
 * essay.js — 即刻横条的竖向轮播（1:1 对齐 blog.anheyu.com）
 * 原站节奏：每 5s 上移一条（单条 30px，transition 1s）；
 *   末尾补一条首条副本 → 滑到副本后无过渡归零，做无缝回环；
 *   鼠标悬停暂停，移开继续。
 * ============================================================ */
(function () {
  var carousel = document.querySelector('.essayCarousel');
  if (!carousel) return;

  var items = [].slice.call(carousel.querySelectorAll('.essayItem'));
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
  carousel.appendChild(ghost);

  function next() {
    index += 1;
    carousel.style.transition = 'transform 1s';
    carousel.style.transform = 'translateY(' + (-index * step) + 'px)';

    if (index === count) {
      window.setTimeout(function () {
        if (index !== count) return;
        carousel.style.transition = 'none';
        carousel.style.transform = 'translateY(0)';
        void carousel.offsetHeight; /* 强制回流，否则 none 不生效 */
        index = 0;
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
