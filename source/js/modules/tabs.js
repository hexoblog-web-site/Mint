'use strict';
/* ============================================================
 * tabs.js — {% tabs %} 选项卡交互
 *
 * DOM 契约沿用 Butterfly：.tabs > ul.nav-tabs > li.tab > button，
 * 面板是 .tab-item-content。改的只有 aria 与 hidden 两个状态，
 * 没有内联样式，也没有动画钩子 —— 样式全部在 css/layout/tag-plugins.css。
 *
 * 事件委托到 document：一篇文章里有多少组选项卡都只挂一个监听，
 * 内容异步插进来也不需要重新绑定。
 * ============================================================ */
(function () {
  function buttonsOf(box) {
    return Array.prototype.slice.call(box.querySelectorAll('.nav-tabs .tab > button'));
  }

  function activate(box, btn) {
    if (!box || !btn) return;
    var buttons = buttonsOf(box);
    var index = buttons.indexOf(btn);
    if (index < 0) return;

    buttons.forEach(function (b, i) {
      var on = i === index;
      b.setAttribute('aria-selected', on ? 'true' : 'false');
      b.tabIndex = on ? 0 : -1;
      if (b.parentNode) b.parentNode.classList.toggle('active', on);

      var panel = document.getElementById(b.getAttribute('aria-controls'));
      if (panel) {
        panel.classList.toggle('active', on);
        if (on) panel.removeAttribute('hidden');
        else panel.setAttribute('hidden', '');
      }
    });
  }

  document.addEventListener('click', function (e) {
    var btn = e.target.closest ? e.target.closest('.nav-tabs .tab > button') : null;
    if (!btn) return;
    activate(btn.closest('.tabs'), btn);
  });

  /* 左右方向键 / Home / End：WAI-ARIA tabs 的标准键盘行为 */
  document.addEventListener('keydown', function (e) {
    var btn = e.target.closest ? e.target.closest('.nav-tabs .tab > button') : null;
    if (!btn) return;
    var box = btn.closest('.tabs');
    if (!box) return;

    var buttons = buttonsOf(box);
    var i = buttons.indexOf(btn);
    var next = -1;

    if (e.key === 'ArrowRight') next = (i + 1) % buttons.length;
    else if (e.key === 'ArrowLeft') next = (i - 1 + buttons.length) % buttons.length;
    else if (e.key === 'Home') next = 0;
    else if (e.key === 'End') next = buttons.length - 1;
    else return;

    e.preventDefault();
    buttons[next].focus();
    activate(box, buttons[next]);
  });
})();
