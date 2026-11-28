/* ============================================================
 * message.js — 留言页（仅 /message/ 加载）
 *
 * 只做两件事，都是渐进增强：
 *   1. 留言墙：从 Twikoo 拉最新 N 条，渲染成便签；拉不到就整段保持隐藏
 *   2. Hero 计数：拉本页留言条数填进胶囊；拿不到就收起这个胶囊
 *
 * Twikoo SDK 由 comments.js 负责加载（含多源回退），这里只等它就绪，
 * 不重复插入 <script>。所有节点都用 createElement/textContent 生成，
 * 评论内容只取纯文本，不做 innerHTML，天然免疫注入。
 * ============================================================ */
(function () {
  'use strict';

  var root = document.querySelector('.msg-page');
  if (!root) return;

  var envId = String(root.getAttribute('data-twikoo-env') || '').trim().replace(/\/+$/, '');
  if (!envId) return;

  var wallCount = Number(root.getAttribute('data-wall-count')) || 6;
  var wall = document.getElementById('msg-wall');
  var wallList = document.getElementById('msg-wall-list');
  var countEl = document.getElementById('msg-count');
  var pad = function (n) { return (n < 10 ? '0' : '') + n; };

  /* ---------- 工具 ---------- */

  /* 评论正文是富文本，这里只取纯文本：DOMParser 不会执行脚本，也不会发图片请求 */
  function plainText(html) {
    var raw = String(html == null ? '' : html);
    var text = '';
    try {
      var doc = new DOMParser().parseFromString(raw, 'text/html');
      text = (doc.body && doc.body.textContent) || '';
    } catch (e) {
      text = raw.replace(/<[^>]*>/g, ' ');
    }
    text = text.replace(/\s+/g, ' ').trim();
    if (!text && /<img\b/i.test(raw)) text = '[图片]';
    return text || '……';
  }

  function relTime(ts) {
    var t = Number(ts) || 0;
    if (!t) return '';
    var diff = Date.now() - t;
    if (diff < 0) diff = 0;
    var min = Math.floor(diff / 60000);
    if (min < 1) return '刚刚';
    if (min < 60) return min + ' 分钟前';
    var hour = Math.floor(min / 60);
    if (hour < 24) return hour + ' 小时前';
    var day = Math.floor(hour / 24);
    if (day < 8) return day + ' 天前';
    var d = new Date(t);
    return d.getFullYear() === new Date().getFullYear()
      ? (d.getMonth() + 1) + ' 月 ' + d.getDate() + ' 日'
      : d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  }

  /* 协议相对地址（//cdn…）在 https 下本身可用，file: 预览时会挂，补个协议更稳 */
  function fixUrl(u) {
    var s = String(u || '').trim();
    if (!s) return '';
    if (/^\/\//.test(s)) return 'https:' + s;
    return s;
  }

  /* 这条留言是否就留在本页（是的话不必给「查看原文」） */
  function isSamePage(u) {
    var s = String(u || '');
    var here = location.pathname.replace(/index\.html$/, '');
    var there = s.split('#')[0].replace(location.origin, '').replace(/index\.html$/, '');
    return there === here || /^\/message\/?$/.test(there);
  }

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }

  /* ---------- 留言墙 ---------- */
  function renderWall(list) {
    if (!wall || !wallList) return;
    var items = Array.isArray(list) ? list.slice(0, wallCount) : [];
    if (!items.length) return;

    wallList.textContent = '';
    items.forEach(function (it, i) {
      if (!it) return;
      var item = el('div', 'msg-note');

      var head = el('div', 'msg-note-head');
      var avatar = fixUrl(it.avatar);
      if (avatar) {
        var img = document.createElement('img');
        img.className = 'msg-note-avatar';
        img.src = avatar;
        img.alt = '';
        img.loading = 'lazy';
        img.decoding = 'async';
        /* 头像挂了就换回首字母块，不留破图 */
        img.addEventListener('error', function () {
          var fallback = el('span', 'msg-note-avatar msg-note-avatar--text',
            String(it.nick || '?').trim().slice(0, 1).toUpperCase() || '?');
          if (img.parentNode) img.parentNode.replaceChild(fallback, img);
        });
        head.appendChild(img);
      } else {
        head.appendChild(el('span', 'msg-note-avatar msg-note-avatar--text',
          String(it.nick || '?').trim().slice(0, 1).toUpperCase() || '?'));
      }

      head.appendChild(el('span', 'msg-note-nick', it.nick || '匿名'));
      head.appendChild(el('span', 'msg-note-time', relTime(it.created)));
      item.appendChild(head);

      item.appendChild(el('p', 'msg-note-text', plainText(it.comment)));

      if (it.url && !isSamePage(it.url)) {
        var foot = el('div', 'msg-note-foot');
        var link = el('a', 'msg-note-link');
        link.href = String(it.url) + (it.id ? '#' + it.id : '');
        link.appendChild(document.createTextNode('查看原文'));
        var ico = el('i', 'ri-arrow-right-line');
        ico.setAttribute('aria-hidden', 'true');
        link.appendChild(ico);
        foot.appendChild(link);
        item.appendChild(foot);
      }

      /* 入场：逐张错开，结束后不保留 transform，免得压住 hover 的摆正 */
      item.style.animationDelay = Math.min(i, 8) * 45 + 'ms';
      wallList.appendChild(item);
    });

    wall.hidden = false;

    /* 墙上真有东西了，hero 的「看看别人说了什么」才有落点 */
    var peek = document.getElementById('msg-peek');
    if (peek) peek.hidden = false;
  }

  /* ---------- Hero 计数 ---------- */
  function renderCount(list) {
    if (!countEl) return;
    var n = Array.isArray(list) && list.length ? Number(list[0].count) : NaN;
    if (!isFinite(n) || n < 0) {
      var stat = countEl.closest('.msg-stat');
      if (stat) stat.hidden = true;
      return;
    }
    countEl.textContent = n > 999 ? (n / 1000).toFixed(1).replace(/\.0$/, '') + 'k' : String(n);
  }

  /* ---------- 空态文案 ---------- */
  /* Twikoo 没留言时只印一句「没有评论」，放留言页上太干；
     换成邀请口吻，样式由 message.css 的 .tk-comments-no 负责。
     它渲染晚于 SDK 就绪，所以轮询几次，找到就停。 */
  function polishEmpty() {
    var box = document.getElementById('twikoo');
    if (!box) return false;
    var no = box.querySelector('.tk-comments-no');
    if (!no) return false;
    var target = no.querySelector('span') || no;
    if (target && target.textContent.trim() === '没有评论') {
      target.textContent = '还没人开口 —— 你可以是第一个';
    }
    return true;
  }

  /* ---------- 等 Twikoo 就绪后开跑 ---------- */
  var started = false;
  var tries = 0;

  function boot() {
    if (started) return;
    var tk = window.twikoo;
    if (!tk || typeof tk.getRecentComments !== 'function') return;
    started = true;
    clearInterval(timer);

    /* 空态可能比 SDK 更晚出现，单独排几次检查 */
    var emptyTries = 0;
    var emptyTimer = setInterval(function () {
      if (polishEmpty() || ++emptyTries > 12) clearInterval(emptyTimer);
    }, 400);

    var opt = { envId: envId, region: '', count: wallCount, pageSize: wallCount, includeReply: false };

    try {
      var p = tk.getRecentComments(opt);
      if (p && typeof p.then === 'function') p.then(renderWall).catch(function () {});
    } catch (e) { /* 拉不到就保持隐藏 */ }

    try {
      if (typeof tk.getCommentsCount === 'function') {
        var here = location.pathname.replace(/index\.html$/, '');
        var q = tk.getCommentsCount({ envId: envId, region: '', urls: [here] });
        if (q && typeof q.then === 'function') q.then(renderCount).catch(function () {});
      }
    } catch (e) { /* 计数失败只影响一个胶囊 */ }
  }

  /* comments.js 在 defer 队列里加载 SDK，通常 1s 内可用；给到 8s 兜底 */
  var timer = setInterval(function () {
    boot();
    if (++tries > 40) clearInterval(timer);
  }, 200);
  boot();
})();
