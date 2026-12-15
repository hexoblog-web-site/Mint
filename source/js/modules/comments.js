(function () {
  'use strict';

  var box = document.getElementById('mint-comments-config');
  if (!box) return;
  var cfg;
  try { cfg = JSON.parse(box.textContent); } catch (e) { return; }
  var use = cfg.use || [];
  if (!use.length) return;

  /* ===== 资源加载器（借鉴 Butterfly btf.getScript）=====
   * Map 缓存 Promise：同一 URL 只注入一次 <script>/<link>，评论区、计数、
   * 最新评论并发调用时共享同一 Promise，不会重复下载。
   * 15s 超时：某源卡住不再无限等待；失败后移除缓存，允许下次重试。
   */
  var scriptCache = new Map();
  var styleCache = new Map();

  function getScript(src, timeout) {
    if (scriptCache.has(src)) return scriptCache.get(src);
    var p = new Promise(function (resolve, reject) {
      var s = document.createElement('script');
      s.src = src;
      s.async = true;
      var done = false;
      var timer = setTimeout(function () {
        if (done) return;
        done = true;
        if (s.parentNode) s.parentNode.removeChild(s);
        reject(new Error('超时：' + src));
      }, timeout || 15000);
      s.onload = function () { if (done) return; done = true; clearTimeout(timer); resolve(); };
      s.onerror = function () {
        if (done) return;
        done = true; clearTimeout(timer);
        if (s.parentNode) s.parentNode.removeChild(s);
        reject(new Error('加载失败：' + src));
      };
      document.head.appendChild(s);
    });
    p.catch(function () { scriptCache.delete(src); });
    scriptCache.set(src, p);
    return p;
  }

  function getStyle(href) {
    if (styleCache.has(href)) return styleCache.get(href);
    var p = new Promise(function (resolve, reject) {
      var l = document.createElement('link');
      l.rel = 'stylesheet';
      l.href = href;
      l.onload = resolve;
      l.onerror = reject;
      document.head.appendChild(l);
    });
    styleCache.set(href, p);
    return p;
  }

  var DEFAULTS = {
    twikoo: 'https://registry.npmmirror.com/twikoo/2.0.20/files/dist/twikoo.all.min.js',
    valine: 'https://unpkg.com/valine@1.5.2/dist/Valine.min.js',
    waline_js: 'https://unpkg.com/@waline/client@v2/dist/waline.js',
    waline_css: 'https://unpkg.com/@waline/client@v2/dist/waline.css',
    artalk_js: 'https://cdn.jsdelivr.net/npm/artalk@2/dist/Artalk.js',
    artalk_css: 'https://cdn.jsdelivr.net/npm/artalk@2/dist/Artalk.css',
    gitalk_js: 'https://cdn.jsdelivr.net/npm/gitalk@1/dist/gitalk.min.js',
    gitalk_css: 'https://cdn.jsdelivr.net/npm/gitalk@1/dist/gitalk.css',
    disqusjs_js: 'https://cdn.jsdelivr.net/npm/disqusjs@1.3/dist/disqus.js',
    disqusjs_css: 'https://cdn.jsdelivr.net/npm/disqusjs@1.3/dist/disqusjs.css'
  };

  /* 逗号/空格分隔的字符串或数组 → 去空后的字符串数组（Valine 的 meta / requiredFields） */
  function toList(value, fallback) {
    var list = Array.isArray(value)
      ? value
      : String(value == null ? '' : value).split(/[,，\s]+/);
    list = list.map(function (s) { return String(s).trim(); }).filter(Boolean);
    return list.length ? list : fallback.slice();
  }

  function asset(key) {
    if (key === 'twikoo' && cfg.cdn && Array.isArray(cfg.cdn.twikoo_sources) && cfg.cdn.twikoo_sources.length) {
      return cfg.cdn.twikoo_sources[0];
    }
    return (cfg.cdn && cfg.cdn[key]) || DEFAULTS[key];
  }
  function isDark() { return document.documentElement.getAttribute('data-theme') === 'dark'; }
  function idOf(name) { return cfg.mounts[name] || ('comment-' + name.toLowerCase().replace(/[^a-z0-9]+/g, '-')); }
  function sel(name) { return '#' + idOf(name); }
  function mount(name) { return document.getElementById(idOf(name)); }

  function loadStyle(href) {
    if (!href) return;
    getStyle(href).catch(function () { /* 样式失败静默降级 */ });
  }
  function loadScript(src, cb) {
    if (!src) { cb('资源地址为空'); return; }
    getScript(src).then(function () { cb(); }, function (err) { cb(err.message || '加载失败'); });
  }

  function fail(name, msg) {
    var m = mount(name);
    if (!m || m.querySelector('.mint-comment-error')) return;
    var p = document.createElement('p');
    p.className = 'mint-comment-error';
    p.textContent = '评论区未能加载：' + msg;
    m.appendChild(p);
  }

  /* ===== 灯箱 hook（借鉴 Butterfly onCommentLoaded）=====
   * Twikoo 评论图片点击后放大查看，排除表情图片。
   * 全局暴露 window.mintLightbox，供最新评论等其他模块复用。 */
  function ensureLightbox() {
    if (window.mintLightbox) return window.mintLightbox;
    var overlay = document.createElement('div');
    overlay.className = 'mint-lightbox';
    overlay.setAttribute('role', 'dialog');
    overlay.setAttribute('aria-label', '图片预览');
    var img = document.createElement('img');
    overlay.appendChild(img);
    function close() { overlay.classList.remove('is-open'); img.removeAttribute('src'); }
    overlay.addEventListener('click', close);
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') close(); });
    document.body.appendChild(overlay);
    window.mintLightbox = {
      open: function (src) { img.src = src; overlay.classList.add('is-open'); },
      bind: function (root) {
        (root || document).querySelectorAll('img').forEach(function (node) {
          if (node.dataset.mintLbBound) return;
          if (node.classList.contains('tk-owo-emotion')) return;
          node.dataset.mintLbBound = '1';
          node.style.cursor = 'zoom-in';
          node.addEventListener('click', function (e) {
            e.preventDefault();
            e.stopPropagation();
            window.mintLightbox.open(node.src || node.getAttribute('data-src'));
          });
        });
      },
      close: close
    };
    return window.mintLightbox;
  }

  function onCommentLoaded() {
    var el = mount('Twikoo');
    if (!el) return;
    ensureLightbox().bind(el);
  }

  function fillCounts(tk) {
    if (!tk || !tk.getCommentsCount) return;
    var c = cfg.twikoo || {};
    var head = document.getElementById('twikoo-count');
    var cards = [].slice.call(document.querySelectorAll('[data-comment-count-path]'));
    var urls = [];
    if (head) urls.push(location.pathname);
    cards.forEach(function (n) { urls.push(n.getAttribute('data-comment-count-path')); });
    if (!urls.length) return;
    var q = { envId: c.envId, urls: urls, includeReply: false };
    if (c.region) q.region = c.region;
    tk.getCommentsCount(q).then(function (res) {
      var map = {};
      (res || []).forEach(function (r) { if (r && r.url != null) map[r.url] = r.count; });
      if (head && map[location.pathname] != null) head.textContent = map[location.pathname];
      cards.forEach(function (n) {
        var u = n.getAttribute('data-comment-count-path');
        if (map[u] != null) n.textContent = map[u];
      });
    }).catch(function (err) { console.warn('[mint] 评论数获取失败', err); });
  }

  var loaders = {
    Twikoo: function (done) {
      var c = cfg.twikoo || {};
      if (!c.envId) { done('Twikoo 未配置 envId'); return; }
      var run = function () {
        if (!window.twikoo || !window.twikoo.init) { done('Twikoo SDK 加载失败'); return; }
        try {
          var o = Object.assign({
            el: sel('Twikoo'),
            envId: c.envId,
            path: location.pathname,
            onCommentLoaded: onCommentLoaded
          }, c.option || {});
          if (c.region) o.region = c.region;
          window.twikoo.init(o);
        } catch (e) { done(e.message); return; }
        done();
        onCommentLoaded();
        fillCounts(window.twikoo);
      };
      if (window.twikoo && window.twikoo.init) { run(); return; }

      /* 三源顺序降级：优先用 plugins.yml 生成的 sources，回退到内置列表 */
      var sources = (cfg.cdn && cfg.cdn.twikoo_sources && cfg.cdn.twikoo_sources.length)
        ? cfg.cdn.twikoo_sources.slice()
        : [asset('twikoo'),
           'https://unpkg.com/twikoo@2.0.20/dist/twikoo.all.min.js',
           'https://cdn.jsdelivr.net/npm/twikoo@2.0.20/dist/twikoo.all.min.js'];
      var idx = 0;
      function next() {
        if (idx >= sources.length) { done('Twikoo SDK 全部源加载失败'); return; }
        getScript(sources[idx++]).then(function () {
          if (window.twikoo && window.twikoo.init) { run(); return; }
          next();
        }, function () { next(); });
      }
      next();
    },

    Waline: function (done) {
      var c = cfg.waline || {};
      if (!c.serverURL) { done('Waline 未配置 serverURL'); return; }
      loadStyle(asset('waline_css'));
      if (c.meta_css) loadStyle(asset('waline_css').replace(/\.css$/, '.meta.css'));
      loadScript(asset('waline_js'), function (err) {
        if (err) { done(err); return; }
        if (!window.Waline || !window.Waline.init) { done('Waline SDK 加载失败'); return; }
        try {
          window.Waline.init(Object.assign({
            el: sel('Waline'), serverURL: c.serverURL, dark: isDark(),
            pageview: !!c.pageview, imageUploader: c.imageUploader !== false
          }, c.option || {}));
        } catch (e) { done(e.message); return; }
        done();
      });
    },

    Valine: function (done) {
      var c = cfg.valine || {};
      if (!c.appId || !c.appKey) { done('Valine 未配置 appId / appKey'); return; }
      loadScript(asset('valine'), function (err) {
        if (err) { done(err); return; }
        if (!window.Valine) { done('Valine SDK 加载失败'); return; }
        try {
          var vOpts = Object.assign({
            el: sel('Valine'), appId: c.appId, appKey: c.appKey,
            avatar: c.avatar || 'mp', lang: c.lang || 'zh-CN',
            pageSize: c.pageSize || 10, visitor: !!c.visitor,
            placeholder: c.placeholder || '', recordIP: !!c.recordIP,
            enableQQ: !!c.enableQQ,
            /* Valine 1.4+ 用 meta 数组；主题 yml 里沿用 guest_info 这个键名 */
            meta: toList(c.guest_info, ['nick', 'mail', 'link']),
            requiredFields: toList(c.requiredFields, ['nick', 'mail'])
          }, c.option || {});
          /* 可选字段：留空不传，避免 undefined 覆盖 SDK 默认值 */
          ['serverURLs', 'emojiCDN', 'master', 'friends', 'tagMeta', 'bg'].forEach(function (k) {
            if (c[k]) vOpts[k] = c[k];
          });
          new window.Valine(vOpts);
        } catch (e) { done(e.message); return; }
        done();
      });
    },

    Artalk: function (done) {
      var c = cfg.artalk || {};
      if (!c.server) { done('Artalk 未配置 server'); return; }
      loadStyle(asset('artalk_css'));
      loadScript(asset('artalk_js'), function (err) {
        if (err) { done(err); return; }
        if (!window.Artalk || !window.Artalk.init) { done('Artalk SDK 加载失败'); return; }
        try {
          window.Artalk.init(Object.assign({
            el: sel('Artalk'), server: c.server, site: c.site || '',
            darkMode: isDark(), vote: !!c.vote, pvEl: c.visitor ? '#ArtalkPV' : undefined
          }, c.option || {}));
        } catch (e) { done(e.message); return; }
        done();
      });
    },

    Giscus: function (done) {
      var c = cfg.giscus || {};
      if (!c.repo || !c.repo_id) { done('Giscus 未配置 repo / repo_id'); return; }
      var s = document.createElement('script');
      s.src = c.js || 'https://giscus.app/client.js';
      s.async = true;
      s.crossOrigin = 'anonymous';
      s.setAttribute('data-repo', c.repo);
      s.setAttribute('data-repo-id', c.repo_id);
      s.setAttribute('data-category-id', c.category_id || '');
      s.setAttribute('data-mapping', 'pathname');
      s.setAttribute('data-reactions-enabled', '1');
      s.setAttribute('data-emit-metadata', '0');
      s.setAttribute('data-input-position', 'bottom');
      s.setAttribute('data-lang', 'zh-CN');
      s.setAttribute('data-theme', isDark() ? (c.dark_theme || 'dark') : (c.light_theme || 'light'));
      Object.keys(c.option || {}).forEach(function (k) { s.setAttribute(k, c.option[k]); });
      mount('Giscus').appendChild(s);
      done();
    },

    Utterances: function (done) {
      var c = cfg.utterances || {};
      if (!c.repo) { done('Utterances 未配置 repo'); return; }
      var s = document.createElement('script');
      s.src = c.js || 'https://utteranc.es/client.js';
      s.async = true;
      s.crossOrigin = 'anonymous';
      s.setAttribute('repo', c.repo);
      s.setAttribute('issue-term', c.issue_term || 'pathname');
      s.setAttribute('theme', isDark() ? (c.dark_theme || 'photon-dark') : (c.light_theme || 'github-light'));
      Object.keys(c.option || {}).forEach(function (k) { s.setAttribute(k, c.option[k]); });
      mount('Utterances').appendChild(s);
      done();
    },

    Gitalk: function (done) {
      var c = cfg.gitalk || {};
      if (!c.client_id || !c.repo) { done('Gitalk 未配置 client_id / repo'); return; }
      loadStyle(asset('gitalk_css'));
      loadScript(asset('gitalk_js'), function (err) {
        if (err) { done(err); return; }
        if (!window.Gitalk) { done('Gitalk SDK 加载失败'); return; }
        try {
          new window.Gitalk(Object.assign({
            clientID: c.client_id, clientSecret: c.client_secret,
            repo: c.repo, owner: c.owner, admin: c.admin || [c.owner],
            id: location.pathname, distractionFreeMode: false
          }, c.option || {})).render(sel('Gitalk'));
        } catch (e) { done(e.message); return; }
        done();
      });
    },

    Disqus: function (done) {
      var c = cfg.disqus || {};
      if (!c.shortname) { done('Disqus 未配置 shortname'); return; }
      window.disqus_config = function () {
        this.page.url = location.href;
        this.page.identifier = location.pathname;
        this.page.title = document.title;
      };
      loadScript('https://' + c.shortname + '.disqus.com/embed.js', function (err) { done(err); });
    },

    Disqusjs: function (done) {
      var c = cfg.disqusjs || {};
      if (!c.shortname) { done('DisqusJS 未配置 shortname'); return; }
      loadStyle(asset('disqusjs_css'));
      loadScript(asset('disqusjs_js'), function (err) {
        if (err) { done(err); return; }
        if (!window.DisqusJS) { done('DisqusJS SDK 加载失败'); return; }
        try {
          new window.DisqusJS(Object.assign({
            shortname: c.shortname, apikey: c.apikey || '',
            identifier: location.pathname, url: location.href, title: document.title
          }, c.option || {}));
        } catch (e) { done(e.message); return; }
        done();
      });
    },

    Livere: function (done) {
      var c = cfg.livere || {};
      if (!c.uid) { done('Livere 未配置 uid'); return; }
      var m = mount('Livere');
      m.setAttribute('data-id', 'city');
      m.setAttribute('data-uid', c.uid);
      window.livereOptions = { refer: location.href };
      loadScript('https://cdn-city.livere.com/js/embed.dist.js', function (err) { done(err); });
    },

    Remark42: function (done) {
      var c = cfg.remark42 || {};
      if (!c.host) { done('Remark42 未配置 host'); return; }
      window.remark_config = Object.assign({
        host: c.host, site_id: c.siteId || 'remark',
        url: location.href, components: ['embed']
      }, c.option || {});
      loadScript(c.host.replace(/\/$/, '') + '/web/embed.js', function (err) { done(err); });
    },

    'Facebook Comments': function (done) {
      var c = cfg.facebook_comments || {};
      if (!c.app_id) { done('Facebook Comments 未配置 app_id'); return; }
      var d = document.createElement('div');
      d.className = 'fb-comments';
      d.setAttribute('data-href', location.href);
      d.setAttribute('data-numposts', String(c.pageSize || 10));
      d.setAttribute('data-order-by', c.order_by || 'social');
      d.setAttribute('data-width', '100%');
      mount('Facebook Comments').appendChild(d);
      loadScript('https://connect.facebook.net/' + (c.lang || 'zh_CN') +
        '/sdk.js#xfbml=1&version=v18.0&appId=' + encodeURIComponent(c.app_id), function (err) { done(err); });
    }
  };

  var loaded = {};
  function activate(name) {
    var panes = document.querySelectorAll('.mint-comment-pane');
    for (var i = 0; i < panes.length; i++) {
      panes[i].hidden = panes[i].getAttribute('data-comment') !== name;
    }
    var btns = document.querySelectorAll('[data-comment-switch]');
    for (var j = 0; j < btns.length; j++) {
      var on = btns[j].getAttribute('data-comment-switch') === name;
      btns[j].classList.toggle('is-active', on);
      btns[j].setAttribute('aria-selected', on ? 'true' : 'false');
    }
    if (loaded[name]) return;
    loaded[name] = true;
    var fn = loaders[name];
    if (!fn) { fail(name, '暂不支持的评论系统 ' + name); return; }
    try { fn(function (err) { if (err) fail(name, err); }); }
    catch (e) { fail(name, e.message); }
  }

  function notifyTheme() {
    var dark = isDark();
    ['Giscus', 'Utterances'].forEach(function (n) {
      var m = mount(n);
      if (!m) return;
      var f = m.querySelector('iframe');
      if (!f || !f.contentWindow) return;
      if (n === 'Giscus') {
        f.contentWindow.postMessage({
          giscus: { setConfig: { theme: dark ? ((cfg.giscus || {}).dark_theme || 'dark') : ((cfg.giscus || {}).light_theme || 'light') } }
        }, '*');
      } else {
        f.contentWindow.postMessage({
          type: 'set-theme',
          theme: dark ? ((cfg.utterances || {}).dark_theme || 'photon-dark') : (cfg.utterances || {}).light_theme || 'github-light'
        }, '*');
      }
    });
  }

  document.addEventListener('click', function (e) {
    var b = e.target && e.target.closest && e.target.closest('[data-comment-switch]');
    if (b) activate(b.getAttribute('data-comment-switch'));
  });

  if (window.MutationObserver) {
    new MutationObserver(notifyTheme).observe(document.documentElement, {
      attributes: true, attributeFilter: ['data-theme']
    });
  }

  function start() { activate(use[0]); }

  if (cfg.lazyload && 'IntersectionObserver' in window) {
    var section = document.getElementById('comments');
    if (section) {
      var io = new IntersectionObserver(function (entries) {
        if (entries[0].isIntersecting) { io.disconnect(); start(); }
      }, { rootMargin: '200px' });
      io.observe(section);
    } else { start(); }
  } else {
    start();
  }

  /* ===== pjax 重挂载接口（借鉴 Butterfly addGlobalFn）=====
   * 暴露 window.mintComments.refresh() 给未来接入 pjax 的脚本调用，
   * 同时监听 pjax:complete 自定义事件自动重挂载。 */
  window.mintComments = {
    loaded: loaded,
    refresh: function () {
      loaded = {};
      var errs = document.querySelectorAll('.mint-comment-error');
      for (var i = 0; i < errs.length; i++) errs[i].parentNode.removeChild(errs[i]);
      start();
    }
  };
  document.addEventListener('pjax:complete', function () {
    setTimeout(function () { window.mintComments.refresh(); }, 0);
  });
})();
