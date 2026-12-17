/* 关于页访问统计：接入 beacon 公开 counts 接口，展示真实累计数据。
   六项：本页访客 / 本页访问 / 首页访客 / 首页访问 / 文章点赞 / 文章收藏。
   失败时保留 HTML 里的兜底数字，不抛错、不影响页面。 */
(function () {
  'use strict';

  /* 统计端地址跟 theme.engage.server 走：e.js 标签上的 data-server 就是
     scripts.ejs 按配置输出的那一份，这里读同一处，避免以后换域名还要改两处。
     读不到（互动统计关闭）时回落到当前站点默认域名。 */
  var engageEl = document.querySelector('script[data-server][src$="/e.js"]');
  var SERVER = (engageEl && engageEl.getAttribute('data-server')) || 'https://beacon.manimblog.cn';
  var API = SERVER + '/api/e/counts';
  var PAGE_PATH = '/about';
  var HOME_PATH = '/';
  var CHUNK_SIZE = 40;

  function vid() {
    try {
      var v = localStorage.getItem('bm_vid');
      if (v) return v;
      v = (window.crypto && crypto.randomUUID)
        ? crypto.randomUUID().replace(/-/g, '')
        : Math.random().toString(36).slice(2) + Date.now().toString(36);
      localStorage.setItem('bm_vid', v);
      return v;
    } catch (e) {
      return Math.random().toString(36).slice(2);
    }
  }

  function fetchCounts(paths) {
    if (!paths.length) return Promise.resolve({});
    var qs = paths.map(function (p) {
      return 'keys=' + encodeURIComponent(p);
    }).join('&') + '&vid=' + encodeURIComponent(vid());
    return fetch(API + '?' + qs, { mode: 'cors', credentials: 'omit' })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (j) { return (j && j.data) || {}; })
      .catch(function () { return {}; });
  }

  function normalize(p) {
    if (p.length > 1) p = p.replace(/\/+$/, '');
    return p || '/';
  }

  function pick(data, path, field) {
    var d = data[normalize(path)];
    return d ? (Number(d[field]) || 0) : 0;
  }

  function articlePaths() {
    var el = document.querySelector('[data-stat-articles]');
    if (!el || !el.getAttribute('data-stat-articles')) return [];
    try { return JSON.parse(el.getAttribute('data-stat-articles')); }
    catch (e) { return []; }
  }

  function sumEngagement(paths) {
    var like = 0, collect = 0;
    var chunks = [];
    for (var i = 0; i < paths.length; i += CHUNK_SIZE) chunks.push(paths.slice(i, i + CHUNK_SIZE));
    return chunks.reduce(function (chain, chunk) {
      return chain.then(function (acc) {
        return fetchCounts(chunk).then(function (data) {
          Object.keys(data).forEach(function (k) {
            like += Number(data[k].like) || 0;
            collect += Number(data[k].collect) || 0;
          });
          return acc;
        });
      });
    }, Promise.resolve()).then(function () { return { like: like, collect: collect }; });
  }

  function animate(el, target) {
    if (!el) return;
    var start = Number(el.textContent.replace(/[^\d]/g, '')) || 0;
    if (start === target) { el.textContent = String(target); return; }
    var t0 = performance.now(), dur = 700;
    function frame(now) {
      var p = Math.min(1, (now - t0) / dur);
      var eased = 1 - Math.pow(1 - p, 3);
      el.textContent = String(Math.round(start + (target - start) * eased));
      if (p < 1) requestAnimationFrame(frame);
      else el.textContent = String(target);
    }
    requestAnimationFrame(frame);
  }

  function set(key, value) {
    var el = document.querySelector('[data-stat-key="' + key + '"]');
    if (el) animate(el, value);
  }

  function init() {
    var card = document.querySelector('.about-module__omGEuW__aboutStatistic');
    if (!card || card.dataset.statReady) return;
    card.dataset.statReady = '1';

    var paths = articlePaths();
    Promise.all([
      fetchCounts([HOME_PATH, PAGE_PATH]),
      paths.length ? sumEngagement(paths) : Promise.resolve({ like: 0, collect: 0 })
    ]).then(function (res) {
      var base = res[0] || {}, eng = res[1] || {};
      set('pageUv', pick(base, PAGE_PATH, 'uv'));
      set('pagePv', pick(base, PAGE_PATH, 'pv'));
      set('homeUv', pick(base, HOME_PATH, 'uv'));
      set('homePv', pick(base, HOME_PATH, 'pv'));
      set('articleLike', Number(eng.like) || 0);
      set('articleCollect', Number(eng.collect) || 0);
      var foot = card.querySelector('.about-module__omGEuW__statisticFooterLeft span:last-child');
      if (foot) foot.textContent = '数据来自本站统计服务';
    }).catch(function () { /* 静默：保留兜底数字 */ });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
