/* ============================================================
 * nav.js — 交互层（原站由 heo.js 驱动，这里只补必要行为）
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

  function asideHidden() {
    return !!(container && container.classList.contains('sidebar-hidden'));
  }

  function syncConsole() {
    var dark = document.documentElement.getAttribute('data-theme') === 'dark';
    /* 导航条上的深浅色按钮（navbar.buttons.dark 开启时才渲染） */
    var navDark = document.getElementById('nav-darkmode');
    if (navDark) navDark.classList.toggle('on', dark);
    if (!consoleEl) return;
    var darkBtn = consoleEl.querySelector('[data-console-action="dark"]');
    var asideBtn = consoleEl.querySelector('[data-console-action="aside"]');
    if (darkBtn) darkBtn.classList.toggle('on', dark);
    if (asideBtn) asideBtn.classList.toggle('on', asideHidden());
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
    document.documentElement.classList.toggle('console-lock', open);
    if (open) {
      nav.classList.remove('nav-open');
      if (backHome) backHome.classList.remove('active');
      syncConsole();
    }
  }

  if (consoleEl) {
    consoleEl.addEventListener('click', function (e) {
      if (e.target.closest('.console-mask')) { setConsole(false); return; }
      var item = e.target.closest('[data-console-action]');
      if (!item) return;
      var act = item.getAttribute('data-console-action');
      if (act === 'dark') toggleTheme();
      else if (act === 'aside') toggleAside();
      else if (act === 'totop') { setConsole(false); window.scrollTo({ top: 0, behavior: 'smooth' }); }
      else if (act === 'random') { setConsole(false); goRandom(); }
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && consoleEl.classList.contains('show')) setConsole(false);
    });
  }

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
