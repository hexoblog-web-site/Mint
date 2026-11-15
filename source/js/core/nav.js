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
  var backHome = nav.querySelector('.back-home-button');
  var FIX_AT = 40;

  function scrollTop() {
    return window.pageYOffset || document.documentElement.scrollTop || 0;
  }

  var lastY = scrollTop();

  function onScroll() {
    var y = scrollTop();
    var fixed = y > FIX_AT;
    header.classList.toggle('nav-fixed', fixed);
    header.classList.toggle('nav-at-top', !fixed);
    /* 原站逻辑：吸顶后中间显示页面名，向上滚动才把菜单换出来（nav-visible） */
    if (!fixed) {
      header.classList.remove('nav-visible');
    } else {
      header.classList.toggle('nav-visible', y < lastY - 2);
    }
    lastY = y;
    if (percentEl) {
      var total = document.documentElement.scrollHeight - window.innerHeight;
      percentEl.textContent = total > 0 ? Math.min(100, Math.round((y / total) * 100)) : 0;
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

  /* apps 宫格：桌面 hover / 触屏点击都由 .active 控制
   * 离场不是立刻关，而是延迟 220ms 再关：图标和下拉面板之间有一段空白，
   * 鼠标往下移的过程中会短暂落到「既不在按钮、也不在面板」的位置，
   * 立即 remove 会让面板在移过去的路上就消失，根本点不到里面的条目。
   * 延迟期间如果重新进入按钮或面板，定时器会被取消。 */
  if (backHome) {
    var hoverable = window.matchMedia('(hover: hover)').matches;
    var closeTimer = null;

    function openBackHome() {
      if (closeTimer) { clearTimeout(closeTimer); closeTimer = null; }
      backHome.classList.add('active');
    }
    function closeBackHome(delay) {
      if (closeTimer) clearTimeout(closeTimer);
      closeTimer = setTimeout(function () {
        closeTimer = null;
        backHome.classList.remove('active');
      }, delay == null ? 220 : delay);
    }

    if (hoverable) {
      backHome.addEventListener('mouseenter', openBackHome);
      backHome.addEventListener('mouseleave', function () { closeBackHome(220); });
    }
    backHome.addEventListener('click', function (e) {
      if (e.target.closest('.back-menu-list-groups')) return;
      e.preventDefault();
      if (backHome.classList.contains('active')) {
        closeBackHome(0);
      } else {
        openBackHome();
      }
    });
  }

  document.addEventListener('click', function (e) {
    if (backHome && backHome.classList.contains('active') && !backHome.contains(e.target)) {
      backHome.classList.remove('active');
    }
    if (nav.classList.contains('nav-open') && !nav.contains(e.target)) {
      nav.classList.remove('nav-open');
    }
  });

  /* 随机文章：首次点击才拉取索引 */
  var postLinks = null;
  function goRandom() {
    var jump = function (list) {
      if (!list || !list.length) return;
      window.location.href = list[Math.floor(Math.random() * list.length)];
    };
    if (postLinks) return jump(postLinks);
    var url = (nav.getAttribute('data-links-url') || '/post-links.json');
    fetch(url, { credentials: 'same-origin' })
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
    if (!consoleEl) return;
    var dark = document.documentElement.getAttribute('data-theme') === 'dark';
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
    }
  });
})();
