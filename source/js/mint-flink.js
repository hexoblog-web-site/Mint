/* ============================================================
 * mint-flink.js — 友链页运行时拉取（替代构建期 link.yml / flink_url）
 *
 * 数据源：theme.links.api_url 指向的接口，约定返回 Butterfly 格式：
 *   [ { class_name, class_desc, flink_style, link_list: [{ name, link, avatar, descr }] } ]
 * 当前对接 hexoblog-web-site/beacon-monitor 的 /api/e/link.json。
 *
 * 渲染出来的 DOM 与 layout/includes/widget/flink.ejs 完全一致，
 * 因此直接复用 flink.css 的版式与主题首字兜底渐变，无需额外样式。
 *
 * 设计取舍：
 *   - 构建期不做任何友链 IO，数据在读者打开页面那一刻由浏览器 fetch，
 *     审核通过即生效、无需重新生成整站；
 *   - 头像破图 → 退首字渐变块，用 mint_cover_colors 同款哈希取色，保证每个站点配色恒定；
 *   - 所有外链统一 target=_blank + rel="noopener external nofollow"。
 * ============================================================ */
(function () {
  'use strict';

  /* 与主题 _config.yml 的 cover.palette 一致；若页面提前注入 window.__MINT_COVER_PALETTE__ 则优先采用 */
  var PALETTE = [
    ['#E6F1FB', '#FBEAF0'], ['#E1F5EE', '#E6F1FB'], ['#FBEAF0', '#FAEEDA'],
    ['#E6F1FB', '#E1F5EE'], ['#FAEEDA', '#E1F5EE'], ['#EEEDFE', '#E6F1FB']
  ];
  if (window.__MINT_COVER_PALETTE__ && window.__MINT_COVER_PALETTE__.length) {
    PALETTE = window.__MINT_COVER_PALETTE__;
  }

  function coverColors(title) {
    var key = String(title || '');
    var h = 0;
    for (var i = 0; i < key.length; i++) h = (h * 31 + key.charCodeAt(i)) >>> 0;
    var pair = PALETTE[h % PALETTE.length];
    return pair && pair.length >= 2 ? pair : ['#E6F1FB', '#FBEAF0'];
  }

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function normalizeGroups(input) {
    if (!input) return [];
    var list;
    if (Array.isArray(input)) list = input;
    else if (Array.isArray(input.link_list) || Array.isArray(input.items) || Array.isArray(input.links)) list = [input];
    else if (input.groups && Array.isArray(input.groups)) list = input.groups;
    else return [];

    return list.map(function (g, idx) {
      var raw = Array.isArray(g.link_list) ? g.link_list
        : Array.isArray(g.items) ? g.items
          : Array.isArray(g.links) ? g.links : [];
      var items = raw.map(function (it) {
        var url = String(it.link || it.url || '').trim();
        var name = String(it.name || '').trim();
        if (!url || !name) return null;
        return { name: name, url: url, avatar: String(it.avatar || '').trim(), descr: String(it.descr || it.desc || '').trim() };
      }).filter(Boolean);
      if (!items.length) return null;
      var name = String(g.class_name || g.name || '').trim();
      var anchor = name.replace(/[\p{P}\p{S}\s]+/gu, '-').replace(/^-+|-+$/g, '') || ('group-' + (idx + 1));
      var style = (g.flink_style === 'flexcard' || g.flink_style === 'telescopic') ? 'card' : 'list';
      return { name: name, desc: String(g.class_desc || g.desc || '').trim(), anchor: 'flink-' + anchor, style: style, count: items.length, items: items };
    }).filter(Boolean);
  }

  function itemHTML(it) {
    var gen = coverColors(it.name);
    var mark = esc(it.name.charAt(0));
    var avatar;
    if (it.avatar) {
      avatar = '<span class="flink-item-avatar"><img src="' + esc(it.avatar) + '" alt="' + esc(it.name) +
        '" loading="lazy" decoding="async"></span>';
    } else {
      avatar = '<span class="flink-item-avatar"><span class="flink-item-mark flink-item-mark--flat">' + mark + '</span></span>';
    }
    var text = '<span class="flink-item-text"><span class="flink-item-name">' + esc(it.name) + '</span>' +
      (it.descr ? '<span class="flink-item-desc">' + esc(it.descr) + '</span>' : '') + '</span>';
    var title = esc(it.name + (it.descr ? ' · ' + it.descr : ''));
    return '<a class="flink-item" href="' + esc(it.url) + '" target="_blank" rel="noopener external nofollow" ' +
      'style="--gen-a:' + gen[0] + ';--gen-b:' + gen[1] + '" title="' + title + '">' + avatar + text + '</a>';
  }

  function groupHTML(g) {
    var h = '<section class="flink-group" id="' + esc(g.anchor) + '">';
    if (g.name) {
      h += '<h2 class="flink-group-title"><a class="flink-anchor" href="#' + esc(g.anchor) +
        '" aria-label="锚点"><i class="ri-link"></i></a>' + esc(g.name) +
        '<span class="flink-group-count">' + g.count + '</span></h2>';
    }
    if (g.desc) h += '<p class="flink-desc">' + esc(g.desc) + '</p>';
    h += '<div class="flink-list' + (g.style === 'card' ? ' flink-list--card' : '') + '">';
    for (var i = 0; i < g.items.length; i++) h += itemHTML(g.items[i]);
    h += '</div></section>';
    return h;
  }

  function bindAvatarFallback(root) {
    var imgs = root.querySelectorAll('.flink-item-avatar img');
    Array.prototype.forEach.call(imgs, function (img) {
      img.addEventListener('error', function onerr() {
        img.removeEventListener('error', onerr);
        var mark = (img.getAttribute('alt') || '?').charAt(0);
        var span = document.createElement('span');
        span.className = 'flink-item-mark flink-item-mark--flat';
        span.textContent = mark;
        if (img.parentNode) img.parentNode.replaceChild(span, img);
      });
    });
  }

  function init() {
    var container = document.getElementById('mint-flink');
    if (!container) return;
    var api = container.getAttribute('data-flink-api');
    if (!api) { container.innerHTML = '<p class="flink-empty">未配置友链数据源（theme.links.api_url）。</p>'; return; }
    var random = container.getAttribute('data-flink-random') === 'true';

    container.innerHTML = '<p class="flink-empty">正在加载友链…</p>';

    var ctrl = new AbortController();
    var timer = setTimeout(function () { ctrl.abort(); }, 12000);

    fetch(api, { signal: ctrl.signal, headers: { 'Accept': 'application/json' } })
      .then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
      .then(function (data) {
        clearTimeout(timer);
        var groups = normalizeGroups(data);
        if (random) groups.forEach(function (g) {
          g.items = g.items.slice().sort(function () { return Math.random() - 0.5; });
        });
        if (!groups.length) { container.innerHTML = '<p class="flink-empty">暂无友链数据。</p>'; return; }
        var html = '';
        groups.forEach(function (g) { html += groupHTML(g); });
        container.innerHTML = html;
        bindAvatarFallback(container);
      })
      .catch(function (e) {
        clearTimeout(timer);
        container.innerHTML = '<p class="flink-empty">友链加载失败：' + esc(e.message || e) +
          '。<br>数据源：<code>' + esc(api) + '</code></p>';
      });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
