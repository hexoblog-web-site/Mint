'use strict';
/* ============================================================
 * readmode.js — 阅读模式开关
 *
 * 状态只有一个：<html> 上的 .mint-readmode。样式全在 readmode.css，
 * 这里只负责切类名、同步按钮外观、记住本次会话的选择。
 *
 * 记忆用 sessionStorage 而不是 localStorage：
 * 阅读模式是「读这一篇时的姿势」，关掉标签页就该回到常态；
 * 用 localStorage 会出现「三天后打开首页，发现导航没了」的困惑。
 *
 * Esc 退出，但灯箱打开时让灯箱先关 —— 否则一次 Esc 同时关两层，
 * 读者会不知道自己在哪一层。
 * ============================================================ */
(function () {
  var btn = document.getElementById('mint-readtoggle');
  if (!btn) return;

  var root = document.documentElement;
  var label = btn.querySelector('.mint-readtoggle__text');
  var icon = btn.querySelector('i');

  function isOn() {
    return root.classList.contains('mint-readmode');
  }

  function sync() {
    var on = isOn();
    btn.setAttribute('aria-pressed', on ? 'true' : 'false');
    btn.title = on ? '退出阅读模式（Esc）' : '阅读模式：只留正文（Esc 退出）';
    if (label) label.textContent = on ? '退出阅读' : '阅读模式';
    if (icon) icon.className = on ? 'ri-fullscreen-exit-line' : 'ri-book-open-line';
  }

  function set(on) {
    root.classList.toggle('mint-readmode', on);
    try {
      if (on) sessionStorage.setItem('mint-readmode', '1');
      else sessionStorage.removeItem('mint-readmode');
    } catch (e) { /* 隐私模式 / 存储被禁用时只是不记忆 */ }
    sync();
  }

  btn.addEventListener('click', function () {
    set(!isOn());
  });

  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Escape' || !isOn()) return;
    /* 上层还有浮层（灯箱 / 打赏订阅弹窗 / 搜索）时，Esc 归它们 */
    if (root.classList.contains('mint-lightbox-open')) return;
    if (root.classList.contains('search-lock')) return;
    if (document.querySelector('.mint-modal:not([hidden])')) return;
    set(false);
  });

  sync();
})();
