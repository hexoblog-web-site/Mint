/* ============================================================
 * home-card.js — 首页卡片的相对日期（post_meta.page.date_format: relative）
 *
 * Butterfly 的 relative 是给 <time> 加 data-relative 后由前端换文案，
 * 这里照同一思路：只在开启 relative 时接管，date 模式下模板已经输出
 * YYYY-MM-DD，脚本什么都不做。
 *
 * 作用域严格限定 #home-card-list，归档 / 分类 / 文章页不受影响。
 * ============================================================ */
(function () {
  'use strict';

  var root = document.getElementById('home-card-list');
  if (!root) return;

  var nodes = root.querySelectorAll('time[data-relative]');
  if (!nodes.length) return;

  var DAY = 86400000;

  function pad(n) { return n < 10 ? '0' + n : '' + n; }

  function relative(date) {
    var now = new Date();
    var diff = now - date;
    if (isNaN(diff) || diff < 0) return null;
    var days = Math.floor(diff / DAY);
    if (days <= 0) return '今天';
    if (days === 1) return '昨天';
    if (days < 30) return days + '天前';
    if (days < 365) return Math.floor(days / 30) + '个月前';
    if (date.getFullYear() === now.getFullYear()) {
      return pad(date.getMonth() + 1) + '月' + pad(date.getDate()) + '日';
    }
    return date.getFullYear() + '年' + (date.getMonth() + 1) + '月' + date.getDate() + '日';
  }

  Array.prototype.forEach.call(nodes, function (el) {
    var text = relative(new Date(el.getAttribute('datetime')));
    if (text) el.textContent = text;
  });
})();
