/*!
 * sidebar_reveal.js — 侧栏「整层按页面进度上移」
 *
 * 只做一件事：量出「卡片总高比一屏高多少」，把这个数值写进 --aside-shift，
 * 交给 CSS 的滚动驱动动画去用（main.css 的 @keyframes aside-reveal）。
 *
 * 为什么这件事不能全用 CSS：位移量 = 内容高 − 一屏可用高，要拿自身的
 * 百分比去和视口的 dvh 相减，而百分比在 transform 的 min()/max()/clamp()
 * 里是非法的（Chrome 会把整个关键帧判成 transform: none，动画静默失效）。
 * 所以数值在这里量一次，动画仍然跑在合成线程上 —— 滚动过程中这段 JS 一次都不跑。
 *
 * 不支持 animation-timeline 的浏览器直接退出，保持 CSS 里的栏内滚动兜底。
 */
(function () {
  'use strict';

  if (!(window.CSS && CSS.supports && CSS.supports('animation-timeline: scroll()'))) return;

  var panel = document.querySelector('.mint-sidebar.is-follow > .sticky_layout');
  if (!panel) return;

  var inner = null;
  for (var i = 0; i < panel.children.length; i++) {
    if (panel.children[i].classList.contains('aside-inner')) { inner = panel.children[i]; break; }
  }
  if (!inner) return;

  var raf = 0;

  var aside = panel.parentNode;

  function sync() {
    raf = 0;
    /* 窄屏下整栏是 display:none，量出来全是 0 —— 这时算出的位移只会在窗口变宽时
       闪一下，所以直接跳过，等它真的可见再算。 */
    if (!panel.clientHeight) return;
    /* offsetHeight / clientHeight 读的是布局值，不受 transform 影响；
       getBoundingClientRect 会把位移算进去，越量越偏。
       这一层上下内距占的是窗口自己的高度，能用来看卡片的只剩
       clientHeight − paddingTop − paddingBottom —— 少减内距，
       位移走满时最后一张卡的底边就会被窗口切掉一条。 */
    var cs = window.getComputedStyle(panel);
    var pad = (parseFloat(cs.paddingTop) || 0) + (parseFloat(cs.paddingBottom) || 0);
    var shift = inner.offsetHeight - (panel.clientHeight - pad);
    if (shift < 1) shift = 0;
    panel.style.setProperty('--aside-shift', shift + 'px');
    /* 一屏装得下就别挂动画：没有位移可做，留着 overflow:clip 反而会裁掉阴影 */
    panel.classList.toggle('is-reveal', shift > 0);

    /* 位移终点：侧栏 .sticky_layout 的吸顶行程到「侧栏列轨道底边」为止。
       把这个滚动位置换算成 px 写成动画区间终点 —— 长页面里不再等到整页 80%，
       在侧栏轨道即将结束前就把最后一张卡上移到位。 */
    if (aside && aside.getBoundingClientRect) {
      var top = parseFloat(cs.top) || 0;
      var docBottom = aside.getBoundingClientRect().bottom + window.scrollY;
      var end = Math.max(1, Math.round(docBottom - top - panel.clientHeight));
      panel.style.setProperty('--aside-reveal-end', end + 'px');
    }
  }

  function schedule() { if (!raf) raf = requestAnimationFrame(run); }

  /* 悬浮目录的退出区间。
     零高的 sticky 元素在轨道尽头不会自己停下：sticky 按 margin box 计算行程，
     height + 负 margin 相互抵消，仍然是零高，所以它能一路钉到页脚上方
     （实测 bottom: 0 与绝对定位包裹层两种写法都不成立）。
     这里把「轨道底边刚好把目录卡推出去」的那一屏量出来，写成 animation-range
     交给 CSS 淡出 —— 只在尺寸变化时量一次，滚动中不跑脚本。 */
  var tocFloat = document.querySelector('.mint-sidebar > .toc-float');
  var tocCard = tocFloat ? tocFloat.querySelector('#card-toc') : null;

  function clearTocExit() {
    tocFloat.style.removeProperty('--toc-out-start');
    tocFloat.style.removeProperty('--toc-out-end');
  }

  function syncTocExit() {
    if (!tocFloat) return;
    /* 目录卡被隐藏/为空（条目不足）时清掉上一次的区间，避免残留旧值 */
    if (!tocCard || !tocCard.offsetHeight) { clearTocExit(); return; }
    var host = tocFloat.parentNode;
    var cs = window.getComputedStyle(tocFloat);
    var top = parseFloat(cs.top) || 66;
    var cardH = tocCard.offsetHeight;
    var end = host.getBoundingClientRect().bottom + window.scrollY - (top + cardH);
    /* 轨道太短（侧栏卡片精简、目录卡本身就超过整条轨道）时区间会变成负数或
       start > end，直接不挂退场动画，交给 sticky 随轨道自然离场 */
    if (!isFinite(end) || end < cardH) { clearTocExit(); return; }
    end = Math.round(end);
    var start = Math.max(0, end - 160);
    if (start >= end) start = Math.max(0, end - 1);
    tocFloat.style.setProperty('--toc-out-start', start + 'px');
    tocFloat.style.setProperty('--toc-out-end', end + 'px');
  }

  function run() { sync(); syncTocExit(); }

  run();

  window.addEventListener('resize', schedule, { passive: true });
  window.addEventListener('orientationchange', schedule, { passive: true });

  /* 卡片高度是会变的：封面图加载、最近评论/网站信息异步填数、字体回退。
     盯内容层自身的尺寸，变了才重算；滚动过程中不触发。 */
  if ('ResizeObserver' in window) {
    var ro = new ResizeObserver(schedule);
    ro.observe(inner);
    /* 面板自身高度也会变（--aside-top/--aside-gap 动态调整、窗口内距变化），
       漏观察它时位移与退场区间会停在旧值 */
    ro.observe(panel);
    /* 目录卡的高度也会变（标题填充、折叠展开），退出区间得跟着重算 */
    if (tocCard) ro.observe(tocCard);
  } else {
    window.addEventListener('load', schedule);
  }

  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(schedule).catch(function () { /* 字体接口不可用就算了 */ });
  }
})();
