/* ============================================================
 * banner.js — 首页幻灯片（home-center-banner）
 *
 * 行为与原站一致：
 *   · 左右箭头切换 / 点指示点直接跳 / 自动轮播（间隔读 #home-center 的 data-interval）
 *   · 鼠标移入暂停，移出继续；切到后台标签页暂停
 *   · 切换时同步左下角标题与跳转链接（原站也是只换标题，不换整块）
 * ============================================================ */
(function () {
  var root = document.getElementById('home-center');
  if (!root) return;

  var items = Array.prototype.slice.call(root.querySelectorAll('.home-center-banner-item'));
  if (!items.length) return;

  var dots = Array.prototype.slice.call(root.querySelectorAll('.home-center-indicator'));
  var titleLink = root.querySelector('.home-center-title > a');
  var excerptEl = root.querySelector('.home-center-excerpt');
  var tint = document.getElementById('home_top_tint');
  var bannerStage = root.querySelector('.home-center-banner');
  var prevBtn = root.querySelector('.home-center-banner-arrow.prev');
  var nextBtn = root.querySelector('.home-center-banner-arrow.next');

  var interval = parseInt(root.getAttribute('data-interval') || '0', 10) || 0;
  var current = 0;
  var timer = null;
  var hovering = false;

  function go(next) {
    var total = items.length;
    next = ((next % total) + total) % total;
    if (next === current) return;

    items[current].classList.remove('active');
    dots.forEach(function (d) { d.classList.remove('active'); });
    current = next;
    items[current].classList.add('active');
    if (dots[current]) dots[current].classList.add('active');

    // 主题色联动：顶部色带 + 毛玻璃遮罩共用当前张颜色。
    // 遮罩写在 banner 舞台变量上而非每个 item，避免它跟 item 一起淡入淡出而慢半拍。
    var color = items[current].getAttribute('data-color') || '';
    if (color) {
      if (tint) tint.style.backgroundColor = color + '30';
      if (bannerStage) bannerStage.style.setProperty('--home-center-theme', color);
    }

    var title = items[current].getAttribute('data-title') || '';
    var link = items[current].getAttribute('data-link') || '#';
    if (titleLink) {
      titleLink.textContent = title;
      titleLink.setAttribute('title', title);
      titleLink.setAttribute('href', link);
    }
    if (excerptEl) excerptEl.textContent = items[current].getAttribute('data-excerpt') || '';
  }

  function stop() {
    if (timer) { clearInterval(timer); timer = null; }
  }

  function start() {
    stop();
    if (interval > 0 && items.length > 1 && !hovering && !document.hidden) {
      timer = setInterval(function () { go(current + 1); }, interval);
    }
  }

  if (prevBtn) prevBtn.addEventListener('click', function (e) { e.stopPropagation(); go(current - 1); start(); });
  if (nextBtn) nextBtn.addEventListener('click', function (e) { e.stopPropagation(); go(current + 1); start(); });

  dots.forEach(function (dot) {
    dot.addEventListener('click', function (e) {
      e.stopPropagation();
      go(parseInt(dot.getAttribute('data-index'), 10) || 0);
      start();
    });
    dot.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        go(parseInt(dot.getAttribute('data-index'), 10) || 0);
        start();
      }
    });
  });

  // 点整张幻灯片进文章（原站的 onclick 就是干这个的）
  items.forEach(function (item) {
    item.addEventListener('click', function (e) {
      if (e.target.closest('.home-center-banner-arrow, .home-center-indicator')) return;
      var link = item.getAttribute('data-link');
      if (link) location.href = link;
    });
  });

  root.addEventListener('mouseenter', function () { hovering = true; stop(); });
  root.addEventListener('mouseleave', function () { hovering = false; start(); });
  document.addEventListener('visibilitychange', function () {
    if (document.hidden) stop(); else start();
  });

  start();
})();
