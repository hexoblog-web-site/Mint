/* ============================================================
 * memos.js — 微语页（/memos/）的三件小事
 *
 *   1) 相对时间：把 <time> 里的 2024-07-11 换成「1 年前」，悬停看原文
 *   2) 点赞：localStorage 记在本地（没有后端），刷新不丢
 *   3) 灯箱：点图看大图，同一条说说的图可左右翻，Esc / 箭头键可用
 *   另有：图片 404 时把碎图格子收掉，不留灰块
 *
 * 翻页不在这里：/memos/ 走真路由静态分页（/memos/page/N/），由
 * scripts/generators/memos_pager.js 生成，翻页即跳转。
 * ============================================================ */
(function () {
  'use strict';

  var page = document.getElementById('memos-page');
  if (!page) return;

  /* ---------- 1. 相对时间 ---------- */
  function relative(iso) {
    if (!iso) return '';
    var t = new Date(iso + 'T00:00:00');
    if (isNaN(t.getTime())) return '';
    var diff = Date.now() - t.getTime();
    if (diff < 0) return '刚刚';
    var min = 60000, hour = 60 * min, day = 24 * hour, month = 30 * day, year = 365 * day;
    if (diff < hour) return Math.max(1, Math.floor(diff / min)) + ' 分钟前';
    if (diff < day) return Math.floor(diff / hour) + ' 小时前';
    /* 不足两天不要说「0 天前 / 1 天前」：昨天就说昨天，更符合口语 */
    if (diff < 2 * day) return '昨天';
    if (diff < month) return Math.floor(diff / day) + ' 天前';
    if (diff < year) return Math.floor(diff / month) + ' 个月前';
    return Math.floor(diff / year) + ' 年前';
  }

  Array.prototype.forEach.call(page.querySelectorAll('.memos-ago'), function (el) {
    var iso = el.getAttribute('datetime');
    var txt = relative(iso);
    if (!txt) return;
    el.setAttribute('title', el.textContent.trim());
    el.textContent = txt;
  });

  /* ---------- 2. 点赞 ---------- */
  var LIKE_KEY = 'mint-memos-likes';

  function readLikes() {
    try { return JSON.parse(localStorage.getItem(LIKE_KEY) || '{}') || {}; }
    catch (e) { return {}; }
  }
  function writeLikes(o) {
    try { localStorage.setItem(LIKE_KEY, JSON.stringify(o)); }
    catch (e) { /* 隐私模式写不进去，忽略 */ }
  }

  var likes = readLikes();
  Array.prototype.forEach.call(page.querySelectorAll('.memos-like'), function (btn) {
    var key = btn.getAttribute('data-key');
    var icon = btn.querySelector('i');

    function paint(on) {
      btn.setAttribute('aria-pressed', on ? 'true' : 'false');
      if (icon) {
        icon.classList.toggle('ri-heart-3-fill', !!on);
        icon.classList.toggle('ri-heart-3-line', !on);
      }
    }

    paint(!!likes[key]);

    btn.addEventListener('click', function () {
      likes = readLikes();
      var on = btn.getAttribute('aria-pressed') === 'true';
      if (on) delete likes[key];
      else likes[key] = 1;
      writeLikes(likes);
      paint(!on);
    });
  });

  /* ---------- 3. 灯箱 ---------- */
  var lb = document.createElement('div');
  lb.className = 'memos-lightbox';
  lb.setAttribute('role', 'dialog');
  lb.setAttribute('aria-label', '查看大图');
  lb.innerHTML =
    '<button type="button" class="memos-lb-btn memos-lb-close" aria-label="关闭"><i class="ri-close-line"></i></button>' +
    '<button type="button" class="memos-lb-btn memos-lb-prev" aria-label="上一张"><i class="ri-arrow-left-s-line"></i></button>' +
    '<img alt="">' +
    '<button type="button" class="memos-lb-btn memos-lb-next" aria-label="下一张"><i class="ri-arrow-right-s-line"></i></button>' +
    '<span class="memos-lb-count"></span>';
  document.body.appendChild(lb);

  var lbImg = lb.querySelector('img');
  var lbCount = lb.querySelector('.memos-lb-count');
  var lbPrev = lb.querySelector('.memos-lb-prev');
  var lbNext = lb.querySelector('.memos-lb-next');
  var shots = [];
  var cur = 0;

  function paintLb() {
    if (!shots.length) return;
    var a = shots[cur];
    var img = a.querySelector('img');
    lbImg.src = a.getAttribute('href');
    lbImg.alt = img ? (img.getAttribute('alt') || '') : '';
    lbCount.textContent = (cur + 1) + ' / ' + shots.length;
    var single = shots.length < 2;
    lbPrev.style.display = single ? 'none' : '';
    lbNext.style.display = single ? 'none' : '';
    lbCount.style.display = single ? 'none' : '';
  }

  function openLb(gallery, index) {
    shots = [].slice.call(gallery.querySelectorAll('.memos-shot'));
    if (!shots.length) return;
    cur = Math.min(index, shots.length - 1);
    paintLb();
    lb.classList.add('is-open');
    document.documentElement.style.overflow = 'hidden';
  }

  function closeLb() {
    lb.classList.remove('is-open');
    document.documentElement.style.overflow = '';
    lbImg.removeAttribute('src');
  }

  function go(step) {
    if (shots.length < 2) return;
    cur = (cur + step + shots.length) % shots.length;
    paintLb();
  }

  page.addEventListener('click', function (e) {
    var shot = e.target.closest ? e.target.closest('.memos-shot') : null;
    if (!shot) return;
    e.preventDefault();
    var gallery = shot.closest('.memos-gallery');
    if (!gallery) return;
    openLb(gallery, parseInt(shot.getAttribute('data-index'), 10) || 0);
  });

  lb.querySelector('.memos-lb-close').addEventListener('click', closeLb);
  lbPrev.addEventListener('click', function () { go(-1); });
  lbNext.addEventListener('click', function () { go(1); });
  lb.addEventListener('click', function (e) { if (e.target === lb) closeLb(); });

  document.addEventListener('keydown', function (e) {
    if (!lb.classList.contains('is-open')) return;
    if (e.key === 'Escape') closeLb();
    else if (e.key === 'ArrowLeft') go(-1);
    else if (e.key === 'ArrowRight') go(1);
  });

  /* ---------- 5. 碎图收尾 ---------- */
  Array.prototype.forEach.call(page.querySelectorAll('.memos-shot img'), function (img) {
    function kill() {
      var shot = img.closest('.memos-shot');
      if (shot) shot.classList.add('is-broken');
      var g = img.closest('.memos-gallery');
      if (!g) return;
      /* 整组都挂掉时，图片网格和「N 张图」胶囊一起收起来，别留空壳 */
      var alive = [].slice.call(g.querySelectorAll('.memos-shot')).some(function (s) {
        return !s.classList.contains('is-broken');
      });
      if (!alive) {
        g.style.display = 'none';
        var item = g.closest('.memos-item');
        var pill = item && item.querySelector('.memos-pill--img');
        if (pill) pill.style.display = 'none';
      }
    }
    img.addEventListener('error', kill);
    if (img.complete && img.naturalWidth === 0) kill();
  });
})();
