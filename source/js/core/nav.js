/* ============================================================
 * nav.js — 交互层（只补必要行为，交互逻辑不在模板里内联）
 * 结构/样式不动：滚动吸顶、返回顶部百分比、宫格 apps 展开、
 * 随机文章、站内搜索、深浅色切换、移动端菜单
 * ============================================================ */
(function () {
  var header = document.getElementById('page-header');
  var nav = document.getElementById('nav');
  if (!header || !nav) return;

  var percentEl = document.getElementById('percent');
  var progressBar = document.getElementById('nav-progress-bar');
  var backHome = nav.querySelector('.back-home-button');
  /* 吸顶阈值：滚动超过这个高度导航条才切到 fixed 态 */
  var FIX_AT = 40;
  /* navbar.sticky: false → 永远不吸顶（模板写入 data-sticky="0"） */
  var stickyOn = header.getAttribute('data-sticky') !== '0';

  function scrollTop() {
    return window.pageYOffset || document.documentElement.scrollTop || 0;
  }

  var lastY = scrollTop();

  function onScroll() {
    var y = scrollTop();
    var fixed = stickyOn && y > FIX_AT;
    header.classList.toggle('nav-fixed', fixed);
    header.classList.toggle('nav-at-top', !fixed);
    /* 原站逻辑：吸顶后中间显示页面名，向上滚动才把菜单换出来（nav-visible） */
    if (!fixed) {
      header.classList.remove('nav-visible');
    } else {
      header.classList.toggle('nav-visible', y < lastY - 2);
    }
    lastY = y;
    var total = document.documentElement.scrollHeight - window.innerHeight;
    var ratio = total > 0 ? Math.min(1, Math.max(0, y / total)) : 0;
    if (percentEl) {
      percentEl.textContent = Math.round(ratio * 100);
    }
    if (progressBar) {
      progressBar.style.width = (ratio * 100) + '%';
    }
  }

  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* 窄屏：交给原站的 hide-menu 分支（toggle 显示、中间菜单收起） */
  function onResize() {
    var narrow = window.innerWidth <= 767;
    nav.classList.toggle('hide-menu', narrow);
    if (!narrow) nav.classList.remove('nav-open');
    if (backHome) backHome.classList.remove('active');
  }
  window.addEventListener('resize', onResize);
  onResize();

  /* apps 宫格：默认露出 M 徽标，hover 只把图标换成四叶花瓣；
   * 面板只由点击 / Enter / 空格切 .active 展开，避免鼠标扫过就弹菜单。
   * 离场延迟 220ms 再关：图标和面板之间有一段空白，鼠标往下移时会短暂
   * 落到「既不在按钮、也不在面板」的位置，立即 remove 会来不及点条目。 */
  if (backHome) {
    var hoverable = window.matchMedia('(hover: hover)').matches;
    var closeTimer = null;

    backHome.setAttribute('aria-haspopup', 'true');
    backHome.setAttribute('aria-expanded', 'false');

    function openBackHome() {
      if (closeTimer) { clearTimeout(closeTimer); closeTimer = null; }
      backHome.classList.add('active');
      backHome.setAttribute('aria-expanded', 'true');
    }
    function closeBackHome(delay) {
      if (closeTimer) clearTimeout(closeTimer);
      closeTimer = setTimeout(function () {
        closeTimer = null;
        backHome.classList.remove('active');
        backHome.setAttribute('aria-expanded', 'false');
      }, delay == null ? 220 : delay);
    }
    function toggleBackHome() {
      if (backHome.classList.contains('active')) closeBackHome(0);
      else openBackHome();
    }

    if (hoverable) {
      backHome.addEventListener('mouseleave', function () {
        if (backHome.classList.contains('active')) closeBackHome(220);
      });
    }
    backHome.addEventListener('click', function (e) {
      if (e.target.closest('.back-menu-list-groups')) return;
      e.preventDefault();
      toggleBackHome();
    });
    backHome.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' || e.key === ' ' || e.key === 'Spacebar') {
        e.preventDefault();
        toggleBackHome();
      } else if (e.key === 'Escape' && backHome.classList.contains('active')) {
        closeBackHome(0);
      }
    });
  }

  document.addEventListener('click', function (e) {
    if (backHome && backHome.classList.contains('active') && !backHome.contains(e.target)) {
      backHome.classList.remove('active');
      backHome.setAttribute('aria-expanded', 'false');
    }
    if (nav.classList.contains('nav-open') && !nav.contains(e.target)) {
      nav.classList.remove('nav-open');
    }
  });

  /* 随机文章：首次点击才拉取索引 */
  var postLinks = null;
  var linksUrl = nav.getAttribute('data-links-url') || '/post-links.json';

  function fetchLinks() {
    fetch(linksUrl, { credentials: 'same-origin' })
      .then(function (r) { return r.ok ? r.json() : []; })
      .then(function (list) {
        if (Array.isArray(list) && list.length) postLinks = list;
      })
      .catch(function () { /* 静默失败，不打断阅读 */ });
  }

  /* 空闲时预取索引（2.3KB）：否则首次点击要先等 fetch 回来，
     这两三百毫秒里按钮毫无反应，像点了没生效。失败就等点击时再试。 */
  if (window.requestIdleCallback) {
    window.requestIdleCallback(fetchLinks, { timeout: 3000 });
  } else {
    setTimeout(fetchLinks, 1500);
  }

  function goRandom() {
    var jump = function (list) {
      if (!list || !list.length) return;
      window.location.href = list[Math.floor(Math.random() * list.length)];
    };
    if (postLinks) return jump(postLinks);
    fetch(linksUrl, { credentials: 'same-origin' })
      .then(function (r) { return r.ok ? r.json() : []; })
      .then(function (list) { postLinks = list; jump(list); })
      .catch(function () { /* 静默失败，不打断阅读 */ });
  }

  function openSearch() {
    if (window.MintSearch && window.MintSearch.open) {
      window.MintSearch.open();
      return;
    }
    var trigger = document.querySelector('[data-search-open]');
    if (trigger) trigger.click();
  }

  function toggleTheme() {
    var root = document.documentElement;
    var next = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
    root.setAttribute('data-theme', next);
    try { localStorage.setItem('mint-theme', next); } catch (e) { /* 隐私模式 */ }
    syncConsole();
  }

  /* ---------- 中控台 ---------- */
  var consoleEl = document.getElementById('console');
  var switchBtn = nav.querySelector('.console_switchbutton');
  var container = document.querySelector('.mint-container');

  /* 「收起侧栏」原先在中控台底部，跟着中控台一起只在面板里出现；现在按钮
     常驻在右侧竖条里（overlay/fab_stack.ejs）。模板按 sidebarMode 决定渲不渲，
     但那个值只知道站点有没有侧栏、不知道当前页面骨架 —— 文章页的侧栏在
     post 自己的骨架里，根本没有 .mint-container，toggleAside 会直接 return。
     所以按实际容器把这一颗摘掉，不留一个按了没反应的按钮。 */
  if (!container) {
    var asideKill = document.querySelectorAll('[data-console-action="aside"]');
    for (var ak = 0; ak < asideKill.length; ak++) asideKill[ak].remove();
  }

  function asideHidden() {
    return !!(container && container.classList.contains('sidebar-hidden'));
  }

  function syncConsole() {
    var dark = document.documentElement.getAttribute('data-theme') === 'dark';
    /* 导航条上的深浅色按钮（navbar.buttons.dark 开启时才渲染） */
    var navDark = document.getElementById('nav-darkmode');
    if (navDark) navDark.classList.toggle('on', dark);
    /* 深浅色 / 收起侧栏这两颗已经搬到中控台外面，不能再按 consoleEl 限定范围，
       否则右侧竖条上的按钮永远刷不到激活态。 */
    var i, list;
    list = document.querySelectorAll('[data-console-action="dark"]');
    for (i = 0; i < list.length; i++) list[i].classList.toggle('on', dark);
    var hidden = asideHidden();
    list = document.querySelectorAll('[data-console-action="aside"]');
    for (i = 0; i < list.length; i++) list[i].classList.toggle('on', hidden);
  }

  function toggleAside() {
    if (!container) return;
    var next = !asideHidden();
    container.classList.toggle('sidebar-hidden', next);
    try { localStorage.setItem('mint-aside', next ? 'hidden' : 'shown'); } catch (e) { /* 隐私模式 */ }
    syncConsole();
  }

  function setConsole(open) {
    if (!consoleEl) return;
    consoleEl.classList.toggle('show', open);
    consoleEl.setAttribute('aria-hidden', open ? 'false' : 'true');
    if (switchBtn) switchBtn.classList.toggle('console-open', open);
    /* 锁滚动前先量滚动条宽度（CSS 靠它补 padding，见 main.js 的 mintLockScroll） */
    if (open && window.mintLockScroll) window.mintLockScroll();
    document.documentElement.classList.toggle('console-lock', open);
    if (open) {
      nav.classList.remove('nav-open');
      if (backHome) backHome.classList.remove('active');
      syncConsole();
    }
  }

  /* ---------- 联系面板（微信码 / QQ 号） ----------
     面板只有一颗，微信与 QQ 两颗按钮各开其中一格：两颗开同一个容器，
     但只显示对应那格，避免「点了微信却看到 QQ」的错位感。 */
  var fabPanel = document.getElementById('mint-fab-panel');

  function setPanelPane(name) {
    if (!fabPanel) return;
    var panes = fabPanel.querySelectorAll('[data-panel-pane]');
    for (var i = 0; i < panes.length; i++) {
      panes[i].hidden = panes[i].getAttribute('data-panel-pane') !== name;
    }
  }
  function openFabPanel(name) {
    if (!fabPanel) return;
    setPanelPane(name);
    fabPanel.hidden = false;
    var first = fabPanel.querySelector('.mint-fab-panel__copy, .mint-fab-panel__close');
    if (first) first.focus({ preventScroll: true });
  }
  function closeFabPanel() {
    if (!fabPanel || fabPanel.hidden) return;
    fabPanel.hidden = true;
  }

  /* 这四个动作现在有两个来源：中控台（搜索/菜单那些入口）和页面右侧的常驻
     竖条，所以委托挂在 document 上，不再挂在 #console 内。 */
  document.addEventListener('click', function (e) {
    if (consoleEl && e.target.closest('.console-mask')) { setConsole(false); return; }

    /* 联系面板：开 / 关 / 复制，先于动作判断，避免被下面 return 吃掉 */
    var panelTrigger = e.target.closest('[data-fab-panel]');
    if (panelTrigger) { openFabPanel(panelTrigger.getAttribute('data-fab-panel')); return; }
    if (e.target.closest('[data-fab-panel-close]')) { closeFabPanel(); return; }
    if (fabPanel && !fabPanel.hidden && !e.target.closest('#mint-fab-panel')) {
      closeFabPanel();
      /* 不 return：点面板外面同时也可能是别的按钮，让后续委托照常处理 */
    }
    var copyBtn = e.target.closest('[data-copy]');
    if (copyBtn) {
      var val = copyBtn.getAttribute('data-copy');
      var done = function () {
        copyBtn.textContent = '已复制';
        setTimeout(function () { copyBtn.textContent = '复制号码'; }, 1600);
      };
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(val).then(done, done);
      } else {
        var ta = document.createElement('textarea');
        ta.value = val; document.body.appendChild(ta); ta.select();
        try { document.execCommand('copy'); } catch (err) { /* 老浏览器静默失败 */ }
        document.body.removeChild(ta);
        done();
      }
      return;
    }
    /* 去评论区：跨页也不同 —— 窄屏那颗按钮不该依赖目录是否出现 */
    if (e.target.closest('[data-fab-comment]')) {
      var cmt = document.getElementById('comments');
      if (cmt) {
        window.scrollTo({
          top: cmt.getBoundingClientRect().top + window.scrollY - 70,
          behavior: 'smooth'
        });
      }
      return;
    }

    var item = e.target.closest('[data-console-action]');
    if (!item) return;
    var act = item.getAttribute('data-console-action');
    if (act === 'dark') toggleTheme();
    else if (act === 'aside') toggleAside();
    else if (act === 'totop') { setConsole(false); window.scrollTo({ top: 0, behavior: 'smooth' }); }
    else if (act === 'random') { setConsole(false); goRandom(); }
  });

  if (consoleEl) {
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && consoleEl.classList.contains('show')) setConsole(false);
    });
  }
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') closeFabPanel();
  });

  /* 恢复上次的侧栏开关状态 */
  try {
    if (localStorage.getItem('mint-aside') === 'hidden' && container) container.classList.add('sidebar-hidden');
  } catch (e) { /* 隐私模式 */ }
  syncConsole();

  nav.addEventListener('click', function (e) {
    /* 中控台开着时，点导航上的其它按钮（菜单 / 搜索 / 随机 / 回顶）先收起面板 */
    if (consoleEl && consoleEl.classList.contains('show') && !e.target.closest('#nav-console')) {
      setConsole(false);
    }
    var el = e.target.closest('[data-action]');
    if (!el) return;
    var action = el.getAttribute('data-action');
    if (action === 'totop') {
      e.preventDefault();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } else if (action === 'search') {
      e.preventDefault();
      openSearch();
    } else if (action === 'random') {
      e.preventDefault();
      goRandom();
    } else if (action === 'console') {
      e.preventDefault();
      setConsole(!(consoleEl && consoleEl.classList.contains('show')));
    } else if (action === 'toggle-menu') {
      e.preventDefault();
      nav.classList.toggle('nav-open');
    } else if (action === 'dark') {
      e.preventDefault();
      toggleTheme();
    }
  });
})();
