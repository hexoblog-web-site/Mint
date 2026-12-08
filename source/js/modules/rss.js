(function () {
  'use strict';

  /* ============================================================
   * rss.js — 订阅页（/rss/）的复制按钮
   *
   * 只做一件事：点「复制」把 feed 绝对地址写进剪贴板，按钮短暂变成
   * 「已复制」再复原。优先用 navigator.clipboard（需要 https 或 localhost），
   * 不可用时回退到隐藏 textarea + execCommand，兼容 http 调试环境。
   * ============================================================ */

  function fallbackCopy(text) {
    var ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.top = '-1000px';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    var ok = false;
    try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
    document.body.removeChild(ta);
    return ok;
  }

  function copyText(text) {
    if (navigator.clipboard && window.isSecureContext !== false) {
      return navigator.clipboard.writeText(text).then(function () { return true; }, function () {
        return fallbackCopy(text);
      });
    }
    return Promise.resolve(fallbackCopy(text));
  }

  function flash(btn) {
    var label = btn.querySelector('span');
    var icon = btn.querySelector('i');
    if (btn.classList.contains('is-done')) return;
    var oldLabel = label ? label.textContent : '';
    var oldIcon = icon ? icon.className : '';
    /* 反馈文案跟内容走：模板从 _data/rss.yml 的 feed.copied 写进 data 属性 */
    var doneText = btn.getAttribute('data-rss-copy-done') || '已复制';
    btn.classList.add('is-done');
    if (label) label.textContent = doneText;
    if (icon) icon.className = 'ri-check-line';
    setTimeout(function () {
      btn.classList.remove('is-done');
      if (label) label.textContent = oldLabel;
      if (icon) icon.className = oldIcon;
    }, 1600);
  }

  function init() {
    var buttons = document.querySelectorAll('[data-rss-copy]');
    if (!buttons.length) return;
    Array.prototype.forEach.call(buttons, function (btn) {
      if (btn.dataset.rssBound === '1') return;
      btn.dataset.rssBound = '1';
      btn.addEventListener('click', function () {
        var text = btn.getAttribute('data-rss-copy') || '';
        if (!text) return;
        copyText(text).then(function (ok) { if (ok) flash(btn); });
      });
    });
  }

  init();
  document.addEventListener('pjax:complete', function () {
    setTimeout(init, 0);
  });
})();
