/* ============================================================
 * sidebar.js — 侧栏「整体跟随滚动」
 *
 * 侧栏有 10 张卡（约 1900px），比视口高得多：
 *   - 直接 `position: sticky; top: 66px` 会让顶部吸死，底部卡片永远看不到；
 *   - `max-height + overflow-y: auto` 会多出一条内部滚动条，手感割裂。
 *
 * 这里用「负 top」：把 sticky 阈值设成 视口高 - 侧栏内容高 - 底部留白。
 * 侧栏先随页面正常滚动，等它自己的底部贴到视口底时就吸住不动，
 * 用户继续往下滚时右侧始终有卡片；滚到父容器底部（接近页脚）再自然释放。
 *
 * 配置来自 _config.yml 的 sidebar_follow，由 sidebar.ejs 写成 data-* 属性。
 * ============================================================ */
(function () {
  'use strict';

  var sidebar = document.querySelector('.mint-sidebar[data-follow]');
  if (!sidebar || sidebar.getAttribute('data-follow') === 'off') return;

  var topOffset = Number(sidebar.getAttribute('data-follow-top')) || 66;
  var bottomGap = Number(sidebar.getAttribute('data-follow-bottom')) || 20;
  var mq = window.matchMedia('(min-width: 1000px)');

  function update() {
    if (!mq.matches) {
      sidebar.style.removeProperty('--sidebar-follow-top');
      return;
    }
    // align-self:start 之后，这个高度就是 10 张卡的内容高（不再被 grid 拉伸）
    var h = sidebar.getBoundingClientRect().height;
    var top = Math.min(topOffset, window.innerHeight - h - bottomGap);
    sidebar.style.setProperty('--sidebar-follow-top', top + 'px');
  }

  update();
  window.addEventListener('resize', update, { passive: true });
  window.addEventListener('load', update);
  if (mq.addEventListener) mq.addEventListener('change', update);
  // 随机推荐、标签云等脚本会在加载后改高度，跟着重算
  if (typeof ResizeObserver !== 'undefined') {
    new ResizeObserver(update).observe(sidebar);
  }
})();
