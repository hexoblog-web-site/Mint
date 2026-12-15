/* ============================================================
 * search.js — 全屏搜索面板
 * 结构 #mintsearch，检索走本地 /search.json
 * 不依赖外部服务，也不依赖其它脚本；对外暴露 window.MintSearch
 * ============================================================ */
(function () {
  'use strict';

  var panel = document.getElementById('mintsearch');
  if (!panel) return;

  var dialog = panel.querySelector('.search-dialog');
  var input = panel.querySelector('.ais-search-box--input');
  var hitsBox = document.getElementById('mintsearch-hits');
  var suggests = document.getElementById('mintsearch-suggests');
  var statsBox = document.getElementById('mintsearch-stats');
  var tabsBox = document.getElementById('mintsearch-tabs');
  var mask = document.getElementById('search-mask');
  var indexUrl = panel.getAttribute('data-index-url') || '/search.json';

  var meta = { cats: [], tags: [] };
  var island = document.getElementById('mintsearch-data');
  if (island) {
    try { meta = JSON.parse(island.textContent) || meta; } catch (e) { /* 数据岛坏了就不做分类/标签页签 */ }
  }

  var index = null;
  var loading = null;
  var timer = null;
  var query = '';
  var activeType = 'all';
  /* 结果上限走主题配置 search.limit（模板写在 data-limit），缺省 24 */
  var limitAttr = parseInt(panel.getAttribute('data-limit') || '', 10);
  var MAX_POSTS = (isFinite(limitAttr) && limitAttr > 0) ? Math.min(limitAttr, 200) : 24;

  /* ---------- 数据 ---------- */
  function loadIndex() {
    if (index) return Promise.resolve(index);
    if (loading) return loading;
    loading = fetch(indexUrl, { credentials: 'same-origin' })
      .then(function (res) {
        if (!res.ok) throw new Error('HTTP ' + res.status);
        return res.json();
      })
      .then(function (data) {
        index = (data && data.items) || [];
        return index;
      })
      .catch(function () {
        index = [];
        return index;
      });
    return loading;
  }

  function score(item, q) {
    var title = String(item.title || '').toLowerCase();
    var text = String(item.text || item.excerpt || '').toLowerCase();
    if (title === q) return 6;
    if (title.indexOf(q) === 0) return 5;
    if (title.indexOf(q) !== -1) return 4;
    var tags = (item.tags || []).join(' ').toLowerCase();
    if (tags.indexOf(q) !== -1) return 3;
    if (text.indexOf(q) !== -1) return 1;
    return 0;
  }

  /* ---------- DOM 小工具 ---------- */
  function el(tag, cls, text) {
    var node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text != null) node.textContent = text;
    return node;
  }

  /* 命中词高亮：逐段写文本节点，不走 innerHTML */
  function fillHighlight(target, text, q) {
    if (!q) { target.textContent = text; return; }
    var lower = text.toLowerCase();
    var pos = 0;
    var hit = lower.indexOf(q);
    while (hit !== -1) {
      if (hit > pos) target.appendChild(document.createTextNode(text.slice(pos, hit)));
      target.appendChild(el('em', null, text.slice(hit, hit + q.length)));
      pos = hit + q.length;
      hit = lower.indexOf(q, pos);
    }
    if (pos < text.length) target.appendChild(document.createTextNode(text.slice(pos)));
    if (!target.firstChild) target.textContent = text;
  }

  function postCard(post, q) {
    var card = el('span', 'mintsearch-post-card');
    var link = el('a', 'mintsearch-post-card-link');
    link.href = post.url || '#';
    if (post.cover) {
      var cover = el('span', 'mintsearch-post-card-cover');
      var img = document.createElement('img');
      img.src = post.cover;
      img.alt = '';
      img.loading = 'lazy';
      img.decoding = 'async';
      cover.appendChild(img);
      link.appendChild(cover);
    }
    var wrap = el('span', 'mintsearch-post-card-title-wrap');
    var title = el('span', 'mintsearch-post-card-title');
    fillHighlight(title, String(post.title || '未命名'), q);
    wrap.appendChild(title);
    link.appendChild(wrap);
    card.appendChild(link);
    return card;
  }

  function flinkItem(name, href, badge, desc, cover, q) {
    var a = el('a', 'mintsearch-flink-item');
    a.href = href || '#';
    var avatar = el('span', 'mintsearch-flink-avatar');
    if (cover) {
      var img = document.createElement('img');
      img.src = cover;
      img.alt = '';
      img.loading = 'lazy';
      img.decoding = 'async';
      avatar.appendChild(img);
    }
    a.appendChild(avatar);

    var body = el('span', 'mintsearch-flink-body');
    var nameRow = el('span', 'mintsearch-flink-name');
    var nameText = el('span', 'mintsearch-flink-name-text');
    fillHighlight(nameText, name, q);
    nameRow.appendChild(nameText);
    if (badge) nameRow.appendChild(el('span', 'mintsearch-flink-tag', badge));
    body.appendChild(nameRow);
    if (desc) body.appendChild(el('span', 'mintsearch-flink-descr', desc));
    a.appendChild(body);
    return a;
  }

  function section(title, grid, moreHref, moreLabel) {
    var wrap = el('div', 'mintsearch-section');
    var head = el('div', 'mintsearch-section-head');
    head.appendChild(el('span', 'mintsearch-section-title', title));
    if (moreHref) {
      var more = el('a', 'mintsearch-section-more', moreLabel || '更多');
      more.href = moreHref;
      var icon = el('i', 'ri-arrow-right-up-line');
      more.appendChild(icon);
      head.appendChild(more);
    }
    wrap.appendChild(head);
    wrap.appendChild(grid);
    return wrap;
  }

  /* ---------- 渲染 ---------- */
  function clearHits() {
    while (hitsBox.firstChild) hitsBox.removeChild(hitsBox.firstChild);
  }

  function showSuggest(show) {
    suggests.style.display = show ? '' : 'none';
    hitsBox.style.display = show ? 'none' : '';
  }

  function syncTabs() {
    if (!tabsBox) return;
    var children = tabsBox.children;
    for (var i = 0; i < children.length; i++) {
      var tab = children[i];
      tab.classList.toggle('active', tab.getAttribute('data-type') === activeType);
    }
  }

  function render(q) {
    q = String(q || '').trim();
    var lower = q.toLowerCase();
    activeType = q ? activeType : 'all';
    syncTabs();

    if (!q) {
      clearHits();
      showSuggest(true);
      if (tabsBox) tabsBox.style.display = 'none';
      statsBox.textContent = '';
      return;
    }

    var started = (window.performance && performance.now) ? performance.now() : Date.now();
    if (tabsBox) tabsBox.style.display = 'flex';
    showSuggest(false);
    clearHits();
    statsBox.textContent = '搜索中…';

    loadIndex().then(function (items) {
      var posts = [];
      if (activeType === 'all' || activeType === 'post') {
        posts = items
          .map(function (it) { return { it: it, s: score(it, lower) }; })
          .filter(function (o) { return o.s > 0; })
          .sort(function (a, b) { return b.s - a.s || (b.it.date || '').localeCompare(a.it.date || ''); })
          .slice(0, MAX_POSTS)
          .map(function (o) { return o.it; });
      }

      var cats = [];
      var tags = [];
      if (activeType === 'all' || activeType === 'cat') {
        cats = (meta.cats || []).filter(function (c) {
          return String(c.n).toLowerCase().indexOf(lower) !== -1;
        }).slice(0, 8);
      }
      if (activeType === 'all' || activeType === 'tag') {
        tags = (meta.tags || []).filter(function (t) {
          return String(t.n).toLowerCase().indexOf(lower) !== -1;
        }).slice(0, 12);
      }

      clearHits();

      /* 结果里的「更多」跳归档页，和原站一致 */
      if (posts.length) {
        var grid = el('div');
        grid.id = 'mintsearch-post-grid';
        posts.forEach(function (p) { grid.appendChild(postCard(p, lower)); });
        hitsBox.appendChild(section('博客内文章', grid, '/archives/', '更多'));
      }
      if (cats.length) {
        var catGrid = el('div', 'mintsearch-flink-grid');
        cats.forEach(function (c) {
          catGrid.appendChild(flinkItem(c.n, c.u, c.c + ' 篇', c.d || '', c.i || '', lower));
        });
        hitsBox.appendChild(section('分类', catGrid, '/categories/', '更多'));
      }
      if (tags.length) {
        var tagGrid = el('div', 'mintsearch-flink-grid');
        tags.forEach(function (t) {
          tagGrid.appendChild(flinkItem('#' + t.n, t.u, t.c + ' 篇', '', '', lower));
        });
        hitsBox.appendChild(section('标签', tagGrid, '/tags/', '更多'));
      }

      var total = posts.length + cats.length + tags.length;
      if (!total) {
        var empty = el('div', 'mintsearch-suggest-empty');
        empty.appendChild(el('i', 'ri-search-line'));
        empty.appendChild(el('span', null, '没有找到与「' + q + '」相关的内容'));
        hitsBox.appendChild(empty);
      }

      var elapsed = Math.max(1, Math.round(((window.performance && performance.now) ? performance.now() : Date.now()) - started));
      statsBox.textContent = total ? '找到 ' + total + ' 条结果，用时 ' + elapsed + ' 毫秒' : '没有匹配结果';
    });
  }

  /* ---------- 开关 ---------- */
  function open() {
    if (panel.classList.contains('is-open')) return;
    panel.classList.add('is-open');
    panel.setAttribute('aria-hidden', 'false');
    dialog.style.display = 'flex';
    if (mask) mask.style.display = 'block';
    if (window.mintLockScroll) window.mintLockScroll();
    document.documentElement.classList.add('search-lock');
    loadIndex();
    window.setTimeout(function () {
      input.focus();
      input.select();
    }, 60);
  }

  function close() {
    if (!panel.classList.contains('is-open')) return;
    panel.classList.remove('is-open');
    panel.setAttribute('aria-hidden', 'true');
    dialog.style.display = 'none';
    if (mask) mask.style.display = 'none';
    document.documentElement.classList.remove('search-lock');
    input.blur();
  }

  function isOpen() {
    return panel.classList.contains('is-open');
  }

  /* ---------- 交互 ---------- */
  panel.querySelector('.search-close-button').addEventListener('click', close);
  if (mask) mask.addEventListener('click', close);
  panel.addEventListener('click', function (e) {
    if (e.target.closest('[data-suggest-action="refresh-random"]')) {
      e.preventDefault();
      var grid = suggests.querySelector('[data-suggest="random"] .mintsearch-suggest-grid');
      if (!grid) return;
      var cards = [].slice.call(grid.children);
      for (var i = cards.length - 1; i > 0; i--) {
        var j = Math.floor(Math.random() * (i + 1));
        grid.appendChild(cards[j]);
        cards.splice(j, 1);
      }
    }
  });

  input.addEventListener('input', function () {
    query = input.value;
    window.clearTimeout(timer);
    timer = window.setTimeout(function () { render(query); }, 160);
  });

  input.addEventListener('keydown', function (e) {
    if (e.key === 'Enter') {
      e.preventDefault();
      window.clearTimeout(timer);
      render(input.value);
    }
  });

  panel.querySelector('#mintsearch-search-btn').addEventListener('click', function () {
    window.clearTimeout(timer);
    render(input.value);
    input.focus();
  });

  if (tabsBox) {
    tabsBox.addEventListener('click', function (e) {
      var tab = e.target.closest('.php-search-tab');
      if (!tab) return;
      activeType = tab.getAttribute('data-type') || 'all';
      syncTabs();
      if (input.value.trim()) render(input.value);
    });
  }

  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && isOpen()) close();
    if ((e.ctrlKey || e.metaKey) && String(e.key).toLowerCase() === 'k') {
      e.preventDefault();
      if (isOpen()) close(); else open();
    }
  });

  /* 侧栏 / 其它地方的「搜索文章」按钮 */
  document.addEventListener('click', function (e) {
    var trigger = e.target.closest('[data-search-open]');
    if (!trigger) return;
    e.preventDefault();
    open();
  });

  window.MintSearch = { open: open, close: close, toggle: function () { isOpen() ? close() : open(); } };
})();
