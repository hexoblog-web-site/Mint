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

  /* 滚动锁的量尺：中控台 / 搜索弹层 / 文章页弹窗开的时候都要 overflow:hidden，
     而那一收会把滚动条整列收回去，视口可用宽度一变，居中的正文就往右跳半个条宽。
     锁之前在这里量好滚动条宽度写进 --scroll-lock-sbw，CSS 用它补一节等宽 padding
     把列占回来，开关前后逐像素一致；覆盖式滚动条（量到 0）时等于不做任何事。 */
  window.mintLockScroll = function () {
    var sbw = window.innerWidth - root.clientWidth;
    root.style.setProperty('--scroll-lock-sbw', (sbw > 0 ? sbw : 0) + 'px');
  };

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

  /* ---------- 目录（照搬 Butterfly 的结构与逻辑框架）----------
   * 正文容器是 <article id="article-container" class="post-body">，它自己就是
   * .post-body。框架对齐 Butterfly main.js 的 scrollFnToDo：
   *   rafThrottle 滚动监听 → 顶部/底部边界 → IntersectionObserver 高亮
   *   → updateTocUI（清 active / 设 active / 父级高亮 / 百分比）
   *   → autoScrollToc（当前项平移到垂直居中）
   * 差异：标题由客户端扫描生成（Mint 的标签插件会改写 h2/h3），且同一份
   * 数据同时填给侧栏卡与移动端抽屉两处容器。 */
  var articleBody = $('#article-container') || $('.post-body');
  var tocContents = $$('[data-toc-content]');
  var closeTocDrawer = function () {};

  /* Butterfly utils.js: rafThrottle —— 每帧最多执行一次滚动回调 */
  function rafThrottle(fn) {
    var rafId = null;
    return function () {
      if (rafId) return;
      var self = this, args = arguments;
      rafId = requestAnimationFrame(function () {
        fn.apply(self, args);
        rafId = null;
      });
    };
  }

  /* Butterfly utils.js: getScrollPercent —— 文章已读百分比，带 WeakMap 缓存 */
  var percentCache = new WeakMap();
  function getScrollPercent(currentTop, ele) {
    var c = percentCache.get(ele);
    if (!c || c.h !== ele.clientHeight || c.win !== window.innerHeight) {
      c = { h: ele.clientHeight, win: window.innerHeight, head: ele.offsetTop,
            math: Math.max(ele.clientHeight - window.innerHeight, 1) };
      percentCache.set(ele, c);
    }
    var p = (currentTop - c.head) / c.math;
    return Math.max(0, Math.min(100, Math.round(p * 100)));
  }

  /* 标题锚点开关（对齐 Butterfly 的 anchor.*）：head.ejs 同步写到 html class，
     缺省开启；用「关闭态」class 标记，避免开关脚本失效时功能全丢。 */
  var anchorAutoUpdate = !root.classList.contains('mint-no-anchor-autoupdate');
  var anchorClickScroll = !root.classList.contains('mint-no-anchor-click');

  if (articleBody && tocContents.length) {
    var heads = $$('h2, h3, h4', articleBody);
    var entries = [];
    heads.forEach(function (h, i) {
      if (!h.id) {
        h.id = (h.textContent || '').trim().toLowerCase()
          .replace(/[^\w\u4e00-\u9fa5]+/g, '-').replace(/^-|-$/g, '') || ('section-' + i);
      }
      entries.push({ id: h.id, tag: h.tagName.toLowerCase(), text: (h.textContent || '').trim() });
    });

    var tocCard = $('#card-toc');
    /* 目录入口只有一个宿主：侧栏目录卡（窄屏不再设浮动入口）。
       #toc-fab 为空时这里整段是空操作，留着是为了入口恢复时不必再改脚本。 */
    var tocFabEmpty = $('#toc-fab');

    /* 目录卡不是「有标题就出」。两个门槛合起来判一次：
         ① 扫到了标题 —— 没有标题就没有目录；
         ② 深度裁剪后仍留在目录里的条目数 ≥ toc.min_entries（默认 3）。
       为什么只留「条目数」这一条：标题少本身就是「内容还没长到需要分节」的
       表征——一篇够长的文章，作者自然会分节，分不出节的文章通常一屏就读完。
       再叠一条字数门槛是重复判据，而且判不准（代码块、图集、外链清单都能
       把篇幅撑长却不产生标题），反而会把「结构清晰但行文短」的文章误伤。
       条目数是结构性数据，图片加载、字体回退都改不了它，所以只判一次，
       不存在「先出卡、加载完再收回」的闪烁。 */
    var minEntries = tocCard ? (Number(tocCard.getAttribute('data-toc-min-entries')) || 0) : 0;

    /* 深度裁剪后的可见条目数：与下面填充时同一套算法（以本篇最高级标题为
       起点、取 toc.depth 层），否则会出现「算了 5 条、实际只填 2 条」的错判。 */
    var firstDepth = Number(tocContents[0].getAttribute('data-toc-depth')) || 3;
    var baseLv = 6;
    entries.forEach(function (e) {
      var lv = Number(e.tag.slice(1));
      if (lv < baseLv) baseLv = lv;
    });
    var visibleEntries = entries.filter(function (e) {
      return Number(e.tag.slice(1)) <= baseLv + firstDepth - 1;
    }).length;

    if (visibleEntries < Math.max(minEntries, 1)) {
      /* 三个门槛任一不过就不出卡：桌面侧栏卡与窄屏悬浮按钮一起收起。
         移动端抽屉读的是同一份内容，这里没填，抽屉自然是空的 —— 所以按钮
         也一并不给，免得点开一个空抽屉。 */
      if (tocCard) tocCard.hidden = true;
      if (tocFabEmpty) tocFabEmpty.hidden = true;
    } else {
      /* 生成 ol > li.toc-item > a.toc-link + ol.toc-child 的嵌套结构（Butterfly 形态）。
         linkMap: id -> 两处容器里的 a 节点数组。 */
      var linkMap = {};
      var percentNodes = $$('[data-toc-percentage]');

      tocContents.forEach(function (content) {
        /* 深度来自配置 toc.depth：以本篇最高级标题为
           起点算，depth=3 表示「最多三层」。以前前端写死扫到 h4，配置项
           形同虚设 —— 现在真的按它裁。 */
        var wantDepth = Number(content.getAttribute('data-toc-depth')) || 3;
        var baseLevel = 6;
        entries.forEach(function (e) {
          var lv = Number(e.tag.slice(1));
          if (lv < baseLevel) baseLevel = lv;
        });
        var maxLevel = baseLevel + wantDepth - 1;
        var list = entries.filter(function (e) { return Number(e.tag.slice(1)) <= maxLevel; });
        if (!list.length) return;

        var rootOl = doc.createElement('ol');
        rootOl.className = 'toc';
        /* 用栈按标题级别嵌套，兼容任意起手级别：
           老文章（001~008 等）只有 h3/h4 没有 h2，若假设第一个一定是 h2，
           第一个 h3 就找不到父 li，整棵目录会被塞进游离节点而全空。
           栈里每项记 { level, li, childOl }，遇到同级/更高级就回退。 */
        var stack = [];
        list.forEach(function (it) {
          var level = Number(it.tag.slice(1));
          var li = doc.createElement('li');
          li.className = 'toc-item toc-level-' + level;
          var a = doc.createElement('a');
          a.className = 'toc-link';
          a.href = '#' + it.id;
          a.setAttribute('data-toc-id', it.id);
          a.textContent = it.text;
          a.addEventListener('click', function () { closeTocDrawer(); });
          li.appendChild(a);
          (linkMap[it.id] || (linkMap[it.id] = [])).push(a);

          while (stack.length && stack[stack.length - 1].level >= level) stack.pop();
          var parent = stack[stack.length - 1];
          if (parent) {
            if (!parent.childOl) {
              parent.childOl = doc.createElement('ol');
              parent.childOl.className = 'toc-child';
              parent.li.appendChild(parent.childOl);
            }
            parent.childOl.appendChild(li);
          } else {
            rootOl.appendChild(li);
          }
          stack.push({ level: level, li: li, childOl: null });
        });
        content.appendChild(rootOl);
      });

      /* 目录比封顶高时补一个「还有下文」的语汇。
         这条很关键：`.toc-content` 为了不让 10px 原生条把条目挤窄，关掉了
         scrollbar-width（Chromium 会连 ::-webkit-scrollbar 一起忽略），
         所以溢出时读者完全看不出还能往下滚 —— 目录到一半就「没了」。
         这里只在真的溢出时打类，短目录不会被误伤；底部渐隐见 post.css。 */
      function markTocOverflow() {
        tocContents.forEach(function (content) {
          /* is-toc-overflow 自身加了 26px 的底部内距，量之前先把它扣掉，
             否则「刚好不溢出」的目录会因为自己加的内距被判成溢出，来回抖动。 */
          var pad = content.classList.contains('is-toc-overflow') ? 26 : 0;
          content.classList.toggle('is-toc-overflow', content.scrollHeight - pad - content.clientHeight > 2);
        });
      }
      markTocOverflow();
      window.addEventListener('resize', markTocOverflow, { passive: true });
      /* 字体加载后行高会变，目录可能从「不溢出」变成「溢出」，补算一次 */
      if (document.fonts && document.fonts.ready && document.fonts.ready.then) {
        document.fonts.ready.then(markTocOverflow).catch(function () { /* 字体接口不可用就算了 */ });
      }

      /* Butterfly: autoScrollToc —— 当前项平移到容器垂直正中 */
      function autoScrollToc(item) {
        var box = item.closest ? item.closest('.toc-content') : item.parentNode;
        if (!box) return;
        var offset = item.offsetTop - box.scrollTop;
        var middle = (box.clientHeight - item.clientHeight) / 2;
        if (Math.abs(offset - middle) > 2) {
          box.scrollTop = box.scrollTop + (offset - middle);
        }
      }

      /* Butterfly: updateTocUI —— 清旧 active / 设新 active / 父级高亮 / 百分比刷新 */
      var activeLinks = [];
      var activeParents = [];
      function updateTocUI(currentId) {
        activeLinks.forEach(function (a) { a.classList.remove('active'); });
        activeParents.forEach(function (li) { li.classList.remove('active'); });
        activeLinks = []; activeParents = [];

        if (!currentId) {
          /* 清掉 active 后折叠的子目录会收起，内容高度变了，溢出提示要跟着重算 */
          markTocOverflow();
          return;
        }
        var links = linkMap[currentId] || [];
        links.forEach(function (a) { a.classList.add('active'); });
        activeLinks = links;
        setTimeout(function () { if (links[0]) autoScrollToc(links[0]); }, 0);

        /* Butterfly: 非展开态下给所有祖先 .toc-item 加 active，折叠的子目录才会展开 */
        links.forEach(function (a) {
          var parent = a.parentNode;
          while (parent && !(parent.classList && parent.classList.contains('toc'))) {
            if (parent.classList && parent.classList.contains('toc-item')) {
              parent.classList.add('active');
              activeParents.push(parent);
            }
            parent = parent.parentNode;
          }
        });
        /* 子目录展开/收起会改变目录的实际高度，溢出提示（底部渐隐 + 内距）
           必须在这里重算，只看 resize 的话滚到一半状态就失真了 */
        markTocOverflow();
      }

      /* 临时隐藏：点一下收起，再滚动 40px 以上自动浮回来。
         40px 阈值是给触控板的抖动留的余量 —— 点了就藏、手指带一点滚动不能立刻弹回。
         监听只在隐藏期间挂着：平时滚动一行脚本都不跑，恢复后立刻解绑，
         回到「滚动零脚本」的常态（出现/消失本身由 CSS 滚动动画负责）。 */
      var tocCard = doc.getElementById('card-toc');
      var tocHideBtn = $('[data-toc-hide]');
      if (tocCard && tocHideBtn) {
        var hiddenAtY = 0;
        var onTocAwake = function () {
          if (Math.abs(window.scrollY - hiddenAtY) < 40) return;
          tocCard.classList.remove('is-toc-hidden');
          window.removeEventListener('scroll', onTocAwake);
          tocHideBtn.focus({ preventScroll: true });
        };
        tocHideBtn.addEventListener('click', function () {
          tocCard.classList.add('is-toc-hidden');
          hiddenAtY = window.scrollY;
          window.addEventListener('scroll', onTocAwake, { passive: true });
        });
      }


      /* Butterfly: 点击目录项平滑滚动到标题（300ms） */
      tocContents.forEach(function (content) {
        content.addEventListener('click', function (e) {
          var link = e.target.closest ? e.target.closest('.toc-link') : null;
          if (!link) return;
          e.preventDefault();
          var id = decodeURIComponent(link.getAttribute('href').replace('#', ''));
          var target = doc.getElementById(id);
          if (target) {
            var top = target.getBoundingClientRect().top + window.scrollY - 70;
            window.scrollTo({ top: top, behavior: 'smooth' });
            if (anchorAutoUpdate && window.history && history.replaceState) history.replaceState(null, '', '#' + id);
          }
          closeTocDrawer();
        });
      });

      /* 目录卡底部的直达入口：点赞按钮 / 评论框。
         目标不存在（关了互动统计、或这一页没开评论）就把那一项收起来 ——
         宁可只剩一项，也不留一个点了没反应的按钮。 */
      $$('[data-toc-jump]').forEach(function (btn) {
        var target = doc.querySelector(btn.getAttribute('data-toc-jump'));
        if (!target) { btn.remove(); return; }
        btn.addEventListener('click', function (e) {
          e.preventDefault();
          /* 与目录项同一套偏移（-70），蹭到吸顶导航下面还能露出来 */
          window.scrollTo({
            top: target.getBoundingClientRect().top + window.scrollY - 70,
            behavior: 'smooth'
          });
          closeTocDrawer();
        });
      });

      /* Butterfly: IntersectionObserver(rootMargin '-60px 0px -80% 0px') 高亮 */
      if ('IntersectionObserver' in window) {
        var tocObserver = new IntersectionObserver(function (list) {
          list.forEach(function (entry) {
            if (entry.isIntersecting) updateTocUI(entry.target.id);
          });
        }, { rootMargin: '-60px 0px -80% 0px', threshold: 0 });
        heads.forEach(function (h) { tocObserver.observe(h); });
      }

      /* Butterfly: scrollHandler —— rafThrottle 边界处理 + 百分比 */
      var scrollHandler = rafThrottle(function () {
        var top = window.scrollY || doc.documentElement.scrollTop;
        if (percentNodes.length) {
          var pct = getScrollPercent(top, articleBody);
          percentNodes.forEach(function (el) {
            el.textContent = pct + '%';
            el.style.setProperty('--toc-progress', pct + '%');
          });
        }
        if (top === 0) {
          updateTocUI('');
        } else if (top + window.innerHeight >= doc.documentElement.scrollHeight - 10) {
          var last = heads[heads.length - 1];
          if (last) updateTocUI(last.id);
        }
      });
      window.addEventListener('scroll', scrollHandler, { passive: true });
      window.addEventListener('resize', scrollHandler);
      scrollHandler();
    }
  }

  /* 标题锚点点击：照搬 Butterfly 的 anchor.click_to_scroll。
   * CSS 已把 .headerlink 摊成覆盖整行标题的透明热区，点标题任意位置即命中它。
   * 默认 <a href="#id"> 会让浏览器瞬间跳、且不平滑；这里拦截成平滑滚动，
   * 并按 anchor.auto_update 决定是否把 #id 写进地址栏（replaceState，不新增历史记录）。
   * 配置关掉 click_to_scroll 时整块不执行：热区也没铺，锚点回归隐形。 */
  if (anchorClickScroll && articleBody) {
    $$('#article-container.post-body .headerlink').forEach(function (link) {
      link.addEventListener('click', function (e) {
        var href = link.getAttribute('href') || '';
        if (href.charAt(0) !== '#') return;
        var id = href.slice(1);
        var target = doc.getElementById(id);
        if (!target) return;
        e.preventDefault();
        var top = target.getBoundingClientRect().top + window.scrollY - 70;
        window.scrollTo({ top: top, behavior: 'smooth' });
        if (anchorAutoUpdate && window.history && history.replaceState) history.replaceState(null, '', href);
      });
    });
  }

  /* 移动端目录抽屉：按钮 / 遮罩 / 关闭键 / Esc 都能开合，开时锁滚动 */
  var tocFab = $('#toc-fab');
  var tocDrawer = $('#toc-drawer');
  if (tocFab && tocDrawer) {
    var tocPanel = $('.mint-toc-drawer__panel', tocDrawer);
    var tocCloseTimer = 0;

    closeTocDrawer = function () {
      if (tocDrawer.hidden) return;
      clearTimeout(tocCloseTimer);
      tocDrawer.classList.remove('is-open');
      tocFab.setAttribute('aria-expanded', 'false');
      root.classList.remove('mint-toc-open');
      tocCloseTimer = setTimeout(function () {
        if (!tocDrawer.classList.contains('is-open')) tocDrawer.hidden = true;
      }, 260);
    };

    var openTocDrawer = function () {
      clearTimeout(tocCloseTimer);
      tocDrawer.hidden = false;
      /* 先插入 DOM 再加类，transition 才有起点 */
      requestAnimationFrame(function () { tocDrawer.classList.add('is-open'); });
      tocFab.setAttribute('aria-expanded', 'true');
      root.classList.add('mint-toc-open');
      if (tocPanel && tocPanel.focus) tocPanel.focus();
    };

    tocFab.addEventListener('click', function () {
      if (tocDrawer.classList.contains('is-open')) closeTocDrawer();
      else openTocDrawer();
    });
    $$('[data-toc-close]', tocDrawer).forEach(function (el) {
      el.addEventListener('click', closeTocDrawer);
    });
    doc.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && tocDrawer.classList.contains('is-open')) closeTocDrawer();
    });
    /* 拉宽窗口回到桌面：抽屉留着会挡住侧栏 */
    if (window.matchMedia) {
      var wideWatch = window.matchMedia('(min-width: 1201px)');
      var onWide = function (e) { if (e.matches) closeTocDrawer(); };
      if (wideWatch.addEventListener) wideWatch.addEventListener('change', onWide);
      else if (wideWatch.addListener) wideWatch.addListener(onWide);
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

  /* 搜索面板已独立成 search.js（全屏 #mintsearch），这里不再处理 */
})();
