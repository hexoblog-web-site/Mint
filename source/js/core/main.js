(function () {
  'use strict';

  var doc = document;
  var root = doc.documentElement;
  var $ = function (sel, scope) { return (scope || doc).querySelector(sel); };
  var $$ = function (sel, scope) { return Array.prototype.slice.call((scope || doc).querySelectorAll(sel)); };

  function fallbackCopy(text, done) {
    var ta = doc.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    doc.body.appendChild(ta);
    ta.select();
    try { doc.execCommand('copy'); done(); } catch (e) { /* clipboard unavailable */ }
    doc.body.removeChild(ta);
  }

  /* 深浅色：跟随系统 + 手动切换 + localStorage 记忆 */
  var themeToggle = $('#theme-toggle');
  if (themeToggle) {
    themeToggle.addEventListener('click', function () {
      var next = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
      root.setAttribute('data-theme', next);
      try { localStorage.setItem('mint-theme', next); } catch (e) { /* private mode */ }
    });
  }

  /* 移动端菜单 */
  var nav = $('#site-nav');
  var menuToggle = $('#menu-toggle');
  if (menuToggle && nav) {
    menuToggle.addEventListener('click', function () {
      var open = nav.classList.toggle('is-open');
      menuToggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
    $$('.menu-parent').forEach(function (btn) {
      btn.addEventListener('click', function () {
        btn.parentNode.classList.toggle('is-open');
      });
    });
  }

  /* 回到顶部 */
  var toTop = $('#back-to-top');
  if (toTop) {
    var onScroll = function () {
      toTop.classList.toggle('is-visible', window.scrollY > 400);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    toTop.addEventListener('click', function () {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  }

  /* 目录：从正文标题生成，滚动高亮 */
  var tocBody = $('#toc-body');
  var articleBody = $('#article-container .post-body');
  if (tocBody && articleBody) {
    var heads = $$('h2, h3, h4', articleBody);
    var links = [];
    heads.forEach(function (h, i) {
      if (!h.id) {
        h.id = (h.textContent || '').trim().toLowerCase()
          .replace(/[^\w\u4e00-\u9fa5]+/g, '-').replace(/^-|-$/g, '') || ('section-' + i);
      }
      var a = doc.createElement('a');
      a.href = '#' + h.id;
      a.textContent = (h.textContent || '').trim();
      a.className = 'toc-' + h.tagName.toLowerCase();
      tocBody.appendChild(a);
      links.push(a);
    });
    if (!heads.length && $('#post-toc')) $('#post-toc').hidden = true;
    if ('IntersectionObserver' in window && links.length) {
      var observer = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (!entry.isIntersecting) return;
          links.forEach(function (a) {
            a.classList.toggle('is-active', a.getAttribute('href') === '#' + entry.target.id);
          });
        });
      }, { rootMargin: '-80px 0px -70% 0px' });
      heads.forEach(function (h) { observer.observe(h); });
    }
  }

  /* 代码复制（普通 pre 专用）
     figure.highlight 的复制按钮由 modules/code.js 注入到标题栏，
     这里必须跳过 —— 在 td 里的 pre 外套 div 会拆散 Hexo 的表格布局。 */
  if (articleBody) {
    $$('pre', articleBody).forEach(function (pre) {
      if (pre.closest && pre.closest('figure.highlight')) return;
      if (pre.parentNode && pre.parentNode.classList.contains('mint-code-wrap')) return;
      var wrap = doc.createElement('div');
      wrap.className = 'mint-code-wrap';
      pre.parentNode.insertBefore(wrap, pre);
      wrap.appendChild(pre);
      var btn = doc.createElement('button');
      btn.type = 'button';
      btn.className = 'code-copy';
      btn.textContent = '复制';
      btn.setAttribute('aria-label', '复制代码');
      btn.addEventListener('click', function () {
        var code = pre.querySelector('code');
        var text = code ? code.textContent : pre.textContent;
        var done = function () {
          btn.textContent = '已复制';
          setTimeout(function () { btn.textContent = '复制'; }, 1600);
        };
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(text).then(done, function () { fallbackCopy(text, done); });
        } else {
          fallbackCopy(text, done);
        }
      });
      wrap.appendChild(btn);
    });
  }

  /* 跨 1200 断点换挡柔化
   * 侧栏在这一档显隐，主列宽度只能从 944 硬切到 838（−106px）——
   * 这是结构切换，clamp 连续化救不了。退而求其次：只在「真正跨过断点」
   * 的瞬间给主列和侧栏各一个 340ms 的位移淡入，把瞬移读成「让位」。
   * 用 matchMedia 而不是 resize：刷新、滚动、普通拖拽都不会误触发。 */
  if (window.matchMedia) {
    var bpWatch = window.matchMedia('(min-width: 1201px)');
    var flipTimer = 0;
    var onBreakpointFlip = function () {
      if (!doc.querySelector('#content-inner.post-layout')) return;
      root.classList.add('bp-flip');
      clearTimeout(flipTimer);
      flipTimer = setTimeout(function () { root.classList.remove('bp-flip'); }, 380);
    };
    if (bpWatch.addEventListener) bpWatch.addEventListener('change', onBreakpointFlip);
    else if (bpWatch.addListener) bpWatch.addListener(onBreakpointFlip);
  }

  /* 搜索面板已独立成 search.js（全屏 #heosearch），这里不再处理 */
})();
