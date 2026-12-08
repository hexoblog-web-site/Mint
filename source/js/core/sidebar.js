/* ============================================================
 * sidebar.js — 侧栏跟随：「轨道 / 跟随层」两段式
 *
 * 结构：aside.mint-sidebar（轨道） > div.sidebar-inner（跟随层） > 卡片
 *
 * 为什么不在 aside 上直接 sticky：
 *   sticky 只能在父容器里移动，可移动距离 = 父高 − 元素高。aside 自身就是
 *   sticky 元素、父级是 grid 容器时，这个距离恒为 0，只能靠负 top 硬拽；
 *   拽出父边界的部分永远不会进入视口 ——「在 sidebar.widgets 里加了卡，
 *   页面上却找不到」就是这么来的。
 *
 * 现在的分工让这段距离从布局里自然长出来：
 *   aside 作为 grid / flex item 被交叉轴拉伸成整行高（= 主内容高），
 *   内层 .sidebar-inner 才是 sticky 元素，行程 = 轨道高 − 卡片总高。
 *   不额外 padding、不加内部滚动条，文档长度也一点不变。
 *
 * 两段跟随（写进 data-follow-state，样式映射见 main.css）：
 *   stick   卡片总高 ≤ 视口可用高      顶部吸住，常规跟随
 *   tip     行程 ≥ 卡片总高 − 可用高    先随滚动走到「底部对齐」，再随轨道释放；
 *           长侧栏 + 长正文时整栏可以一路跟随
 *
 * 两者都不成立（卡片比一屏还高，正文又不够长）时写 static：不吸顶，整栏随
 * 文档走。此时「跟随」在物理上做不到 —— 卡片总高超过视口，吸顶就必须配
 * max-height + 栏内滚动，底部卡片才进得来；栏内滚动条要么多一条条，要么
 * 藏起来让人以为后面的卡没了。取舍是：内容必须一次看全，所以宁可少一层跟随。
 *
 * 想让首页侧栏也跟随，只有一个办法：把总高压到一屏内（约 视口高 − 86px），
 * 例如收起岁月日历、减少最近文章条数。
 *
 * 职责边界：JS 只测量与算数，结果写 data 属性与 --follow-top；CSS 只做
 * 状态到样式的映射。--follow-top 靠自定义属性向下继承，模板里没有像素值。
 * 全程不监听 scroll —— 位移由浏览器原生 sticky 完成，JS 只在「高度可能变了」
 * 时重算一次（字号变化、图片撑开、评论异步渲染、折叠展开、窗口缩放）。
 * ============================================================ */
(function () {
  'use strict';

  var sidebar = document.querySelector('.mint-sidebar[data-follow]');
  if (!sidebar || sidebar.getAttribute('data-follow') === 'off') return;

  /* 文章页是另一套策略：整栏不跟随，只有目录卡自己吸顶（见 post.css），
     这里直接不接管，免得两边各写一套状态。 */
  if (sidebar.closest('.post-layout')) return;

  var inner = sidebar.querySelector('.sidebar-inner');
  if (!inner) return;

  var TOP = Number(sidebar.getAttribute('data-follow-top')) || 66;
  var GAP = Number(sidebar.getAttribute('data-follow-bottom')) || 20;
  var wide = window.matchMedia('(min-width: 1201px)');   // 与 CSS 里 sticky 的断点同源

  var frame = 0;
  var state = '';
  // 首屏图片未就位时卡片总高偏小，这一步会误判成「一屏装得下」，
  // 等图片撑开又跳回 static —— 侧栏会先吸顶再掉下来。load 之前一律按
  // 普通流处理（最坏情况只是暂时不跟随），load 之后再开始判定。
  var ready = document.readyState === 'complete';

  function apply(next, top) {
    if (next !== state) {
      state = next;
      sidebar.setAttribute('data-follow-state', next);
    }
    if (top === null || top === undefined) sidebar.style.removeProperty('--follow-top');
    else sidebar.style.setProperty('--follow-top', top + 'px');
  }

  function measure() {
    frame = 0;

    // 资源未就位：先按普通流，避免吸顶后掉下来的跳变
    if (!ready) { apply('static', null); return; }

    // 窄屏侧栏排在正文下方，不做竖栏跟随
    if (!wide.matches) { apply('off', null); return; }

    var vh = window.innerHeight;
    var room = vh - TOP - GAP;                          // 视口可用高
    /* 用 scrollHeight 而不是 getBoundingClientRect().height：后者受任何
       外部限高影响，而 scrollHeight 永远是内容的真实高度。 */
    var railH = inner.scrollHeight || inner.getBoundingClientRect().height;
    var trackH = sidebar.getBoundingClientRect().height; // 轨道高（拉伸后）
    var lift = railH - room;                            // 要看到底部需上移的量

    if (lift <= 0) {
      // 一屏装得下：顶部吸住（lift ≤ 0 已保证底部不会越界）
      apply('stick', TOP);
      return;
    }
    if (trackH - railH >= lift) {
      // 轨道留出了足够行程：底部对齐后随轨道释放
      apply('tip', TOP - lift);
      return;
    }
    /* 行程不够：卡片比一屏高、正文又不够长（首页双列卡后列表变矮，常常
       就是这个分支）。此时不能吸顶 —— 卡片总高超过视口，吸顶就必须配
       max-height + 栏内滚动，否则底部卡片永远落在视口外；而栏内滚动条要么
       看得见（多一条条），要么藏起来（用户以为「后面的卡都没了」）。
       两者都试过，结论是侧栏内容必须一次看全：这里退回普通流，让整栏随
       文档走，每张卡都能滚进视口。 */
    apply('static', null);
  }

  function schedule() {
    if (frame) return;
    frame = window.requestAnimationFrame(measure);
  }

  measure();
  window.addEventListener('resize', schedule, { passive: true });
  window.addEventListener('load', function () { ready = true; schedule(); });
  if (wide.addEventListener) wide.addEventListener('change', schedule);

  if (typeof ResizeObserver !== 'undefined') {
    var ro = new ResizeObserver(schedule);
    ro.observe(inner);    // 卡片增删 / 评论异步渲染 / 图片撑开
    ro.observe(sidebar);  // 主内容变长 → 轨道变高 → 可用行程变化
  }
})();
