/* ============================================================
 * list.js — 列表卡与分页的两个小增强
 *
 * 1) 相对时间：把 <time datetime="..."> 换成「3天前 / 11/6」这种写法，
 *    原站就是这样显示的（当天、1天前、5天前，超过 30 天回到月/日）。
 *    服务端仍然输出完整的 YYYY-MM-DD，JS 失效时是可读的绝对日期，不是空白。
 * 2) 分页跳转：右下角「»」展开的输入框，回车或点击跳到指定页。
 * ============================================================ */
(function () {
  /* ---------- 1. 相对时间 ---------- */
  var DAY = 86400000;

  function pad(n) { return n < 10 ? '0' + n : '' + n; }

  function relative(date) {
    var now = new Date();
    var diff = now - date;
    if (isNaN(diff) || diff < 0) return null;

    var mins = Math.floor(diff / 60000);
    if (mins < 1) return '刚刚';
    if (mins < 60) return mins + '分钟前';

    var hours = Math.floor(mins / 60);
    if (hours < 24) return hours + '小时前';

    var days = Math.floor(diff / DAY);
    if (days < 30) return days + '天前';

    // 超过 30 天：今年只显示月/日，跨年带上年份
    if (date.getFullYear() === now.getFullYear()) {
      return pad(date.getMonth() + 1) + '/' + pad(date.getDate());
    }
    return date.getFullYear() + '/' + pad(date.getMonth() + 1) + '/' + pad(date.getDate());
  }

  Array.prototype.forEach.call(document.querySelectorAll('#recent-posts time[datetime]'), function (el) {
    var d = new Date(el.getAttribute('datetime'));
    var text = relative(d);
    if (text) el.textContent = text;
  });

  /* ---------- 2. 分页跳转 ---------- */
  var input = document.getElementById('toPageText');
  var button = document.getElementById('toPageButton');
  if (!input || !button) return;

  var total = parseInt(input.getAttribute('data-total') || '0', 10);
  var base = input.getAttribute('data-base') || '/page/';
  var rootPath = input.getAttribute('data-root') || '/';

  function jump() {
    var n = parseInt(String(input.value).replace(/[^0-9]/g, ''), 10);
    if (!n || !total) return;
    n = Math.max(1, Math.min(total, n));
    location.href = n === 1 ? rootPath : base + n + '/';
  }

  input.addEventListener('input', function () {
    input.value = input.value.replace(/[^0-9]/g, '');
  });
  input.addEventListener('keydown', function (e) {
    if (e.key === 'Enter') { e.preventDefault(); jump(); }
  });
  button.addEventListener('click', function () { jump(); });
  button.addEventListener('keydown', function (e) {
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); jump(); }
  });
})();
