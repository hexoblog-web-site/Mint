/* ============================================================
 * home-card.js — 首页方块卡片的时间显示增强
 *
 * 只处理 #home-card-list 内的 <time>，把服务端渲染的 MM-DD 换成
 * 「今天 / 昨天 / N天前 / 月日」这类相对写法（与 list.js 同口径）。
 * 作用域严格限定在 #home-card-list，不碰归档 / 分类 / 页里的 <time>。
 * 浏览 / 点赞 / 评论由 e.js 与 twikoo_count.js 全局填充，本文件不负责。
 * ============================================================ */
(function () {
  'use strict';

  var root = document.getElementById('home-card-list');
  if (!root) return;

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
    if (date.getFullYear() === now.getFullYear()) {
      return pad(date.getMonth() + 1) + '-' + pad(date.getDate());
    }
    return date.getFullYear() + '/' + pad(date.getMonth() + 1) + '/' + pad(date.getDate());
  }

  Array.prototype.forEach.call(root.querySelectorAll('.hc-time[datetime]'), function (el) {
    var d = new Date(el.getAttribute('datetime'));
    var text = relative(d);
    if (text) {
      // 保留日历图标，只替换后面的文字节点
      var icon = el.querySelector('i');
      el.textContent = text;
      if (icon) el.insertBefore(icon, el.firstChild);
    }
  });

  /* 封面点击交给 JS：模板里缩略图 <a> 不再输出 href，避免和标题链接形成
     14 组重复锚文本；读者仍能点封面打开文章，搜索引擎只看到标题那一条真实链接。 */
  Array.prototype.forEach.call(root.querySelectorAll('.hc-thumb > a[data-href]'), function (a) {
    a.addEventListener('click', function (e) {
      var href = a.getAttribute('data-href');
      if (!href) return;
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) {
        window.open(href, '_blank', 'noopener');
        return;
      }
      e.preventDefault();
      window.location.href = href;
    });
  });
})();
