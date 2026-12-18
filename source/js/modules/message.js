/* ============================================================
 * message.js — 留言页（仅 /message/ 加载）
 *
 * 只做两件事，都是渐进增强：
 *   1. 热门话题标签：点一下把「# 话题」填进 Twikoo 输入框并定位过去
 *   2. Hero 计数：拉本页留言条数填进胶囊；拿不到就收起这个胶囊
 *
 * Twikoo SDK 由 comments.js 负责加载（含多源回退），这里只等它就绪，
 * 不重复插入 <script>。
 * ============================================================ */
(function () {
  'use strict';

  var root = document.querySelector('.msg-page');
  if (!root) return;

  /* ---------- 热门话题：点标签填进评论输入框 ---------- */
  (function bindTopics() {
    var chips = root.querySelectorAll('.msg-topic');
    if (!chips.length) return;

    function insertTopic(topic) {
      if (!topic) return;
      var compose = document.getElementById('msg-compose');
      if (compose && typeof compose.scrollIntoView === 'function') {
        compose.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }

      var tries = 0;
      (function inject() {
        /* Twikoo 的输入框是 Element UI 的 textarea，可能比页面晚一步挂上 */
        var box = root.querySelector('#twikoo textarea.el-textarea__inner') ||
                  root.querySelector('#twikoo textarea');
        if (!box) {
          if (++tries <= 20) setTimeout(inject, 300);
          return;
        }

        var val = String(box.value || '');
        if (val.indexOf(topic) < 0) {
          var next = val.replace(/\s+$/, '');
          next = next ? next + ' ' + topic + ' ' : topic + ' ';
          /* 用原生 setter 赋值再派发 input，Vue（Element UI）才认这次改动 */
          var setter = Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value').set;
          setter.call(box, next);
          box.dispatchEvent(new Event('input', { bubbles: true }));
        }
        try { box.focus({ preventScroll: true }); } catch (e) { box.focus(); }
      })();
    }

    Array.prototype.forEach.call(chips, function (chip) {
      chip.addEventListener('click', function () {
        insertTopic(String(chip.getAttribute('data-topic') || '').trim());
      });
    });
  })();

  var envId = String(root.getAttribute('data-twikoo-env') || '').trim().replace(/\/+$/, '');
  if (!envId) return;

  var countEl = document.getElementById('msg-count');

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
    if (!tk || typeof tk.getCommentsCount !== 'function') return;
    started = true;
    clearInterval(timer);

    /* 空态可能比 SDK 更晚出现，单独排几次检查 */
    var emptyTries = 0;
    var emptyTimer = setInterval(function () {
      if (polishEmpty() || ++emptyTries > 12) clearInterval(emptyTimer);
    }, 400);

    try {
      var here = location.pathname.replace(/index\.html$/, '');
      var q = tk.getCommentsCount({ envId: envId, region: '', urls: [here] });
      if (q && typeof q.then === 'function') q.then(renderCount).catch(function () {});
    } catch (e) { /* 计数失败只影响一个胶囊 */ }
  }

  /* comments.js 在 defer 队列里加载 SDK，通常 1s 内可用；给到 8s 兜底 */
  var timer = setInterval(function () {
    boot();
    if (++tries > 40) clearInterval(timer);
  }, 200);
  boot();
})();
