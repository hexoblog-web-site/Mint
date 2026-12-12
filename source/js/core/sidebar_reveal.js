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

  function sync() {
    raf = 0;
    /* 窄屏下整栏是 display:none，量出来全是 0 —— 这时算出的位移只会在窗口变宽时
       闪一下，所以直接跳过，等它真的可见再算。 */
    if (!panel.clientHeight) return;
    /* offsetHeight / clientHeight 读的是布局值，不受 transform 影响；
       getBoundingClientRect 会把位移算进去，越量越偏。
       这一层顶部有 8px 内距（留给第一张卡的阴影），内距占的是窗口自己的高度，
       能用来看卡片的只剩 clientHeight − paddingTop —— 少减这 8px，
       位移走满时最后一张卡的底边就会被窗口切掉一条。 */
    var pad = parseFloat(window.getComputedStyle(panel).paddingTop) || 0;
    var shift = inner.offsetHeight - (panel.clientHeight - pad);
    if (shift < 1) shift = 0;
    panel.style.setProperty('--aside-shift', shift + 'px');
    /* 一屏装得下就别挂动画：没有位移可做，留着 overflow:hidden 反而会裁掉阴影 */
    panel.classList.toggle('is-reveal', shift > 0);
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

  function syncTocExit() {
    if (!tocCard || !tocCard.offsetHeight) return;
    var aside = tocFloat.parentNode;
    var top = parseFloat(window.getComputedStyle(tocFloat).top) || 66;
    var end = aside.getBoundingClientRect().bottom + window.scrollY - (top + tocCard.offsetHeight);
    if (!isFinite(end)) return;
    tocFloat.style.setProperty('--toc-out-start', Math.max(0, Math.round(end - 160)) + 'px');
    tocFloat.style.setProperty('--toc-out-end', Math.round(end) + 'px');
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
    /* 目录卡的高度也会变（标题填充、折叠展开），退出区间得跟着重算 */
    if (tocCard) ro.observe(tocCard);
  } else {
    window.addEventListener('load', schedule);
  }

  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(schedule).catch(function () { /* 字体接口不可用就算了 */ });
  }
})();
