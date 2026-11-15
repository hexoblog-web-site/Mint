/* ============================================================
 * footer.js — zhheo 版页脚交互
 *
 * 1. #footer_mini_logo：中间 50×50 圆头像，点击平滑回顶
 * 2. .random-friends-btn：友链列「换一批」，前端重排该列链接顺序
 * 3. #workboard：AnZhiYu「上班摸鱼」挂牌 + 本站运行时间，每秒刷新，
 *    按本地小时在上班 / 下班两张挂牌之间切换（含切回，修掉原版只切一次的问题）。
 *    所有配置从 #workboard 的 data-* 读取，不把路径写死在 JS 里；DOM 不存在时静默跳过。
 * ============================================================ */
(function () {
  'use strict';

  function initMiniLogo() {
    Array.prototype.forEach.call(document.querySelectorAll('.footer_mini_logo'), function (logo) {
      logo.addEventListener('click', function () {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      });
    });
  }

  function initRandomFriends() {
    Array.prototype.forEach.call(document.querySelectorAll('.random-friends-btn'), function (btn) {
      btn.addEventListener('click', function (e) {
        var group = btn.closest('.footer-group');
        var list = group && group.querySelector('.footer-links');
        if (!list) return;
        e.preventDefault();
        var items = Array.prototype.slice.call(list.querySelectorAll('.footer-item'));
        /* 保留末位「更多」，只打乱前面的友链 */
        var more = items.length > 1 ? items.pop() : null;
        for (var i = items.length - 1; i > 0; i--) {
          var j = Math.floor(Math.random() * (i + 1));
          var tmp = items[i]; items[i] = items[j]; items[j] = tmp;
        }
        items.forEach(function (a) { list.appendChild(a); });
        if (more) list.appendChild(more);
      });
    });
  }

  function initRuntimeBoard() {
    var board = document.getElementById('workboard');
    var tip = document.getElementById('runtimeTextTip');
    if (!board || !tip) return;

    var launch = Date.parse(board.getAttribute('data-launch') || '');
    if (isNaN(launch)) return;
    var start = parseInt(board.getAttribute('data-work-start'), 10);
    var end = parseInt(board.getAttribute('data-work-end'), 10);
    if (isNaN(start)) start = 9;
    if (isNaN(end)) end = 18;

    var img = board.querySelector('.workSituationImg');
    var daysEl = tip.querySelector('.runtime-days');
    var hmsEl = document.getElementById('runtime');
    var pad = function (n) { return (n < 10 ? '0' : '') + n; };

    function tick() {
      var now = new Date();
      var sec = Math.max(0, Math.floor((now.getTime() - launch) / 1000));
      if (daysEl) daysEl.textContent = Math.floor(sec / 86400);
      if (hmsEl) {
        hmsEl.textContent = ' ' + pad(Math.floor((sec % 86400) / 3600)) + ' 小时 ' +
          pad(Math.floor((sec % 3600) / 60)) + ' 分 ' + pad(sec % 60) + ' 秒 ';
      }

      /* 原版只在下班时换图、不回切；这里每秒按当前小时决定，避免跨时段页面留着旧挂牌 */
      var working = now.getHours() >= start && now.getHours() < end;
      if (!img) return;
      var src = working ? board.getAttribute('data-work-img') : board.getAttribute('data-offduty-img');
      var title = working ? (board.getAttribute('data-work-title') || '') : (board.getAttribute('data-offduty-title') || '');
      if (src && img.getAttribute('src') !== src) img.setAttribute('src', src);
      if (img.title !== title) { img.title = title; img.alt = title; }
    }

    tick();
    window.setInterval(tick, 1000);
  }

  function init() {
    initMiniLogo();
    initRandomFriends();
    initRuntimeBoard();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
