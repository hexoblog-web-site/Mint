/* ============================================================
 * mint-flink.js — 友链页运行时拉取（替代构建期 link.yml / flink_url）
 *
 * 数据源：theme.links.api_url 指向的接口，约定返回 Butterfly 格式：
 *   [ { class_name, class_desc, flink_style, link_list: [{ name, link, avatar, descr }] } ]
 * 当前对接 hexoblog-web-site/beacon-monitor 的 /api/e/link.json。
 *
 * 三块职责：
 *   1. 渲染分组列表（DOM 与 layout/includes/widget/flink.ejs 一致，复用 flink.css）；
 *   2. 生成分组导航条（chips），点一下滚到对应分组；
 *   3. 渲染并接管「申请友链」表单 → POST /api/e/friend-apply，进后台待审队列。
 *
 * 设计取舍：
 *   - 构建期不做任何友链 IO，数据在读者打开页面那一刻由浏览器 fetch，
 *     审核通过即生效、无需重新生成整站；
 *   - 头像破图 → 退首字渐变块，用 mint_cover_colors 同款哈希取色，保证每个站点配色恒定；
 *   - 所有外链统一 target=_blank + rel="noopener external nofollow"；
 *   - 表单不依赖任何框架，后端禁用时整块消失（不留一个点了才报错的空壳）。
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
        var speed = it.speed == null || it.speed === '' ? null : Number(it.speed);
        return {
          name: name,
          url: url,
          avatar: String(it.avatar || '').trim(),
          descr: String(it.descr || it.desc || '').trim(),
          tag: String(it.tag || '').trim(),
          speed: isFinite(speed) ? speed : null
        };
      }).filter(Boolean);
      if (!items.length) return null;
      var name = String(g.class_name || g.name || '').trim();
      var anchor = name.replace(/[\p{P}\p{S}\s]+/gu, '-').replace(/^-+|-+$/g, '') || ('group-' + (idx + 1));
      var style = (g.flink_style === 'flexcard' || g.flink_style === 'telescopic') ? 'card' : 'list';
      return { name: name, desc: String(g.class_desc || g.desc || '').trim(), anchor: 'flink-' + anchor, style: style, count: items.length, items: items };
    }).filter(Boolean);
  }

  /* ---------- 博客类型 → 图标（与后端 APPLY_TAGS 白名单一一对应） ---------- */
  var TAG_ICONS = {
    '技术': 'ri-code-s-slash-line',
    '生活': 'ri-cup-line',
    '设计': 'ri-palette-line',
    '阅读': 'ri-book-open-line',
    '摄影': 'ri-camera-line',
    '音乐': 'ri-music-2-line',
    '其他': 'ri-price-tag-3-line'
  };

  function tagBadge(tag) {
    if (!tag) return '';
    var icon = TAG_ICONS[tag] || TAG_ICONS['其他'];
    return '<span class="flink-tag flink-tag--type" title="博客类型：' + esc(tag) + '">' +
      '<i class="' + icon + '"></i>' + esc(tag) + '</span>';
  }

  /* 服务端定时探测的首页 TTFB，读者看到的是「网络检测结果」而不是谁自己填的数字 */
  function speedBadge(ms) {
    if (ms == null) return '';
    var n = Number(ms);
    if (!isFinite(n) || n <= 0) return '';
    var cls = n <= 300 ? 'is-fast' : n <= 800 ? 'is-normal' : 'is-slow';
    var label = n < 1000 ? n + 'ms' : (n / 1000).toFixed(1) + 's';
    return '<span class="flink-speed ' + cls + '" title="最近一次测速：' + n + 'ms">' + label + '</span>';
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
    var text = '<span class="flink-item-text">' +
      '<span class="flink-name-row"><span class="flink-item-name">' + esc(it.name) + '</span></span>' +
      '<span class="flink-desc-row">' +
      (it.descr ? '<span class="flink-item-desc">' + esc(it.descr) + '</span>' : '') + '</span></span>';
    var title = esc(it.name + (it.descr ? ' · ' + it.descr : ''));
    /* 类型胶囊固定左上角、测速胶囊固定右上角：两条都属于「角标」，
       跟头像/站名/简介不在同一条流里，卡片顶部单独留一条徽章带 */
    return '<a class="flink-item" href="' + esc(it.url) + '" target="_blank" rel="noopener external nofollow" ' +
      'style="--gen-a:' + gen[0] + ';--gen-b:' + gen[1] + '" title="' + title + '">' +
      avatar + text + tagBadge(it.tag) + speedBadge(it.speed) + '</a>';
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

  /* ---------- 分组导航 ---------- */
  /* 两组以上才值得给导航；单组时多一条横条只是噪音 */
  function navHTML(groups) {
    if (groups.length < 2) return '';
    var total = groups.reduce(function (n, g) { return n + g.count; }, 0);
    var h = '<nav class="flink-nav" aria-label="友链分组导航">' +
      '<span class="flink-nav-sum">共 <b>' + total + '</b> 位朋友 · ' + groups.length + ' 组</span>';
    groups.forEach(function (g) {
      if (!g.name) return;
      h += '<a class="flink-nav-chip" href="#' + esc(g.anchor) + '" data-flink-chip="' + esc(g.anchor) + '">' +
        esc(g.name) + '<i>' + g.count + '</i></a>';
    });
    return h + '</nav>';
  }

  /* 滚到分组后，标题落到导航条下方，而不是被顶栏吃掉 */
  function bindNav(root) {
    var nav = root.querySelector('.flink-nav');
    if (!nav) return;

    nav.addEventListener('click', function (e) {
      var chip = e.target.closest ? e.target.closest('.flink-nav-chip') : null;
      if (!chip) return;
      var id = chip.getAttribute('data-flink-chip');
      var target = id && document.getElementById(id);
      if (!target) return;
      e.preventDefault();
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      if (history.replaceState) history.replaceState(null, '', '#' + id);
      setActive(nav, id);
    });

    if (!('IntersectionObserver' in window)) return;
    var chips = nav.querySelectorAll('.flink-nav-chip');
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) setActive(nav, en.target.id);
      });
    }, { rootMargin: '-96px 0px -55% 0px', threshold: 0 });
    root.querySelectorAll('.flink-group').forEach(function (g) { io.observe(g); });

    function setActive(navEl, id) {
      Array.prototype.forEach.call(chips, function (c) {
        c.classList.toggle('is-active', c.getAttribute('data-flink-chip') === id);
      });
    }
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

  /* ---------- 申请表单 ---------- */

  /* api_url 是 /api/e/link.json，申请接口是同级 /api/e/friend-apply：能推导就不额外配置 */
  function deriveApplyApi(api) {
    return String(api || '').replace(/\/link\.json(\?.*)?$/i, '/friend-apply');
  }

  function field(name, label, type, ph, required, hint) {
    return '<label class="flink-field">' +
      '<span class="flink-field-label">' + esc(label) + (required ? '<i>*</i>' : '') + '</span>' +
      '<input class="flink-input" type="' + type + '" name="' + name + '"' +
      (ph ? ' placeholder="' + esc(ph) + '"' : '') +
      (required ? ' required' : '') +
      (type === 'url' ? ' inputmode="url"' : '') +
      ' autocomplete="off" spellcheck="false">' +
      (hint ? '<span class="flink-field-hint">' + esc(hint) + '</span>' : '') +
      '</label>';
  }

  function selectField(name, label, options, selected, hint) {
    var opts = options.map(function (o) {
      return '<option value="' + esc(o) + '"' + (o === selected ? ' selected' : '') + '>' + esc(o) + '</option>';
    }).join('');
    return '<label class="flink-field">' +
      '<span class="flink-field-label">' + esc(label) + '</span>' +
      '<select class="flink-input flink-select" name="' + name + '">' + opts + '</select>' +
      (hint ? '<span class="flink-field-hint">' + esc(hint) + '</span>' : '') +
      '</label>';
  }

  /* 流程条：「怎么申请」压成一行数字流，替代原来占半屏的三段竖排时间轴 */
  var APPLY_STEPS = ['填表提交', '3 个工作日内审核', '通过即上线'];

  function flowHTML() {
    /* 用 div/span 而不是 ol/li：正文的 ol/li 有一套卡片式编号样式，会把这行抢成竖排 */
    return '<div class="flink-flow">' + APPLY_STEPS.map(function (t, i) {
      return '<span class="flink-flow-item"><b>' + (i + 1) + '</b>' + esc(t) + '</span>';
    }).join('') + '</div>';
  }

  /* 本站信息条：跟下面表单是同一组字段，但这一侧只读，所以压成两列参考条 +
     一个复制按钮（虚线框 = 可直接拿走的数据），不做成第二份「表单」的样子 */
  function siteStripHTML(site) {
    if (!site || !site.name) return '';
    var url = String(site.url || '');
    var short = url.replace(/^https?:\/\//i, '');
    return '<div class="flink-sitecard"' +
      ' data-flink-site-name="' + esc(site.name) + '"' +
      ' data-flink-site-url="' + esc(url) + '"' +
      ' data-flink-site-desc="' + esc(site.desc || '') + '"' +
      ' data-flink-site-avatar="' + esc(site.avatar || '') + '">' +
      '<div class="flink-sitecard-head">' +
      '<span class="flink-sitecard-title">先把我加到你站上</span>' +
      '<button type="button" class="flink-sitecard-copy" data-flink-copy>复制信息</button>' +
      '</div>' +
      '<div class="flink-sitecard-body">' +
      (site.avatar ? '<img class="flink-sitecard-avatar" src="' + esc(site.avatar) +
        '" alt="' + esc(site.name) + '" loading="lazy" decoding="async">' : '') +
      '<div class="flink-sitecard-rows">' +
      '<div class="flink-sitecard-row"><span class="k">名称</span><span class="v">' + esc(site.name) + '</span></div>' +
      '<div class="flink-sitecard-row"><span class="k">网址</span><span class="v">' +
      (url ? '<a href="' + esc(url) + '" target="_blank" rel="noopener">' + esc(short) + '</a>' : '') + '</span></div>' +
      '<div class="flink-sitecard-row flink-sitecard-row--wide"><span class="k">描述</span><span class="v">' + esc(site.desc || '') + '</span></div>' +
      '<div class="flink-sitecard-row flink-sitecard-row--wide"><span class="k">头像</span><span class="v">' + esc(site.avatar || '') + '</span></div>' +
      '</div></div></div>';
  }

  function applyHTML(cfg) {
    return '<h2 class="flink-apply-title">' + esc(cfg.title || '申请友链') + '</h2>' +
      (cfg.note ? '<p class="flink-apply-note">' + esc(cfg.note) + '</p>' : '') +
      flowHTML() +
      siteStripHTML(cfg.site) +
      '<form class="flink-form" novalidate>' +
      field('name', '站点名称', 'text', '某某的博客', true) +
      field('url', '站点地址', 'url', 'https://example.com', true) +
      field('avatar', '头像地址', 'url', 'https://example.com/avatar.png', true, '方形图最好，会按圆形裁切') +
      field('desc', '一句话简介', 'text', '生活明朗，万物可爱', true) +
      selectField('group', '友链分组', ['小伙伴', '推荐'], '小伙伴', '默认「小伙伴」，「推荐」由站长审核确认') +
      selectField('tag', '博客类型', ['技术', '生活', '设计', '阅读', '摄影', '音乐', '其他'], '技术', '会显示成友链卡上的小图标') +
      field('email', '邮箱', 'email', 'you@example.com', false, '只给站长审核用，不会公开') +
      '<div class="flink-form-foot">' +
      '<button type="submit" class="flink-form-submit">提交申请</button>' +
      '<p class="flink-form-status" role="status" aria-live="polite"></p>' +
      '</div></form>' +
      (cfg.foot ? '<p class="flink-apply-foot">' + esc(cfg.foot) + '</p>' : '');
  }

  function bindApply(endpoint, cfg) {
    var card = document.getElementById('mint-flink-apply');
    if (!card || !endpoint) {
      if (card) card.remove();
      return;
    }
    card.innerHTML = applyHTML(cfg || {});
    bindSiteCard();   // 信息条是刚注进来的，绑定要放在渲染之后
    var form = card.querySelector('.flink-form');
    var btn = card.querySelector('.flink-form-submit');
    var status = card.querySelector('.flink-form-status');

    function say(msg, kind) {
      status.textContent = msg || '';
      status.className = 'flink-form-status' + (kind ? ' is-' + kind : '');
    }

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      if (btn.disabled) return;

      var data = {};
      ['name', 'url', 'avatar', 'desc', 'email', 'group', 'tag'].forEach(function (k) {
        var el = form.elements[k];
        data[k] = el ? String(el.value || '').trim() : '';
      });

      // 前四项必填：名称 / 地址 / 头像 / 简介，缺一项就不发请求
      if (data.name.length < 2) return say('站点名称至少 2 个字', 'error');
      if (!data.url) return say('请填写站点地址', 'error');
      if (!/^https?:\/\/[^\s/$.?#].[^\s]*$/i.test(data.url)) return say('站点地址要以 http:// 或 https:// 开头', 'error');
      if (!data.avatar) return say('请填写头像地址（必填）', 'error');
      if (!/^https?:\/\/[^\s/$.?#].[^\s]*$/i.test(data.avatar)) return say('头像地址要填完整，以 http:// 或 https:// 开头', 'error');
      if (data.desc.length < 2) return say('一句话简介至少 2 个字（必填）', 'error');
      if (data.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email)) return say('邮箱格式看起来不对', 'error');

      btn.disabled = true;
      var label = btn.textContent;
      btn.textContent = '提交中…';
      say('');

      fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
        body: JSON.stringify(data)
      }).then(function (r) {
        return r.json().catch(function () { return {}; }).then(function (body) {
          return { ok: r.ok, status: r.status, body: body };
        });
      }).then(function (res) {
        if (res.ok && res.body && res.body.ok) {
          form.reset();
          say('已提交' + (res.body.id ? '（单号 #' + res.body.id + '）' : '') + '，站长审核通过后会自动出现在上方列表。', 'ok');
        } else if (res.status === 403) {
          say('站长暂时关闭了友链申请。', 'error');
        } else if (res.status === 429) {
          say('提交太频繁，请过一会儿再试。', 'error');
        } else {
          say((res.body && res.body.error) || '提交失败，请稍后再试。', 'error');
        }
      }).catch(function () {
        say('网络不通，稍后再试一次。', 'error');
      }).then(function () {
        btn.disabled = false;
        btn.textContent = label;
      });
    });
  }

  /* ---------- 本站信息条：一键复制 ---------- */
  /* 四行文本拼好递到剪贴板，顺带把按钮切成「已复制」，省掉读者手动框选。
     取值优先用 data-flink-site-*（显示层会把网址简写成去掉 https:// 的形式），
     老结构（正文里手写的 .flink-sitecard-row）仍然兜底可用 */
  function bindSiteCard() {
    var card = document.querySelector('.flink-sitecard');
    if (!card) return;
    var btn = card.querySelector('[data-flink-copy]');
    if (!btn) return;

    var label = btn.textContent;
    var timer = null;
    var FIELDS = [
      ['名称', 'data-flink-site-name'],
      ['网址', 'data-flink-site-url'],
      ['描述', 'data-flink-site-desc'],
      ['头像', 'data-flink-site-avatar']
    ];

    function payload() {
      var out = [];
      FIELDS.forEach(function (f) {
        var v = String(card.getAttribute(f[1]) || '').trim();
        if (v) out.push(f[0] + '：' + v);
      });
      if (out.length) return out.join('\n');
      Array.prototype.forEach.call(card.querySelectorAll('.flink-sitecard-row'), function (r) {
        var k = r.querySelector('.k');
        var v = r.querySelector('.v');
        var val = v ? String(v.textContent || '').trim() : '';
        if (k && val) out.push(String(k.textContent || '').trim() + '：' + val);
      });
      return out.join('\n');
    }

    function flash(ok) {
      btn.textContent = ok ? '已复制' : '复制失败';
      btn.classList.toggle('is-done', ok);
      clearTimeout(timer);
      timer = setTimeout(function () {
        btn.textContent = label;
        btn.classList.remove('is-done');
      }, 1800);
    }

    /* 剪贴板 API 只在 https / localhost 下可用，http 访问时退回 execCommand */
    function legacyCopy(s) {
      var ta = document.createElement('textarea');
      ta.value = s;
      ta.setAttribute('readonly', '');
      ta.style.cssText = 'position:fixed;top:-9999px;opacity:0';
      document.body.appendChild(ta);
      ta.select();
      var ok = false;
      try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
      document.body.removeChild(ta);
      return ok;
    }

    btn.addEventListener('click', function () {
      var s = payload();
      if (!s) return flash(false);
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(s).then(function () { flash(true); }, function () { flash(legacyCopy(s)); });
      } else {
        flash(legacyCopy(s));
      }
    });
  }

  /* ---------- 顶部 banner：头像墙 + 随机访问 ---------- */
  /* 两排头像往相反方向滚，每排内容复制一份接在后面，配 translateX(-50%) 就是无缝循环。
     每排取 12 个，两排起点错开，避免同样几张图并排出现。 */
  function fillHeroWall(items) {
    var wall = document.querySelector('.flink-hero-wall');
    if (!wall) return;
    var rows = wall.querySelectorAll('.flink-hero-row');
    var pool = [];
    items.forEach(function (it) { if (it.avatar) pool.push(it.avatar); });
    /* 没有头像就把整块收掉：.flink-hero-wall 里始终有两个空的 row 容器，
       :empty 永远不成立，只能靠这里显式隐藏，免得留一段空白 */
    if (!rows.length || !pool.length) { wall.style.display = 'none'; return; }

    var perRow = Math.min(12, pool.length);
    Array.prototype.forEach.call(rows, function (row, idx) {
      var start = (idx * perRow) % pool.length;
      var one = '';
      for (var k = 0; k < perRow; k++) {
        one += '<span class="flink-hero-icon"><img src="' + esc(pool[(start + k) % pool.length]) +
          '" alt="" loading="lazy" decoding="async"></span>';
      }
      row.innerHTML = '<div class="flink-hero-track">' + one + '</div>' +
        '<div class="flink-hero-track">' + one + '</div>';
      /* 破图就把这一格藏掉，别留个灰饼在大头像里特别显眼 */
      Array.prototype.forEach.call(row.querySelectorAll('img'), function (img) {
        img.onerror = function () { img.parentNode.style.display = 'none'; };
      });
    });
  }

  /* 随机访问：列表都拉到了，从里面随机开一位，跟目标站那个按钮一个意思 */
  function bindHeroButtons(items) {
    var shuffle = document.getElementById('flink-shuffle');
    if (shuffle) {
      var pool = items.filter(function (it) { return it.url; });
      shuffle.addEventListener('click', function () {
        if (!pool.length) return;
        var pick = pool[Math.floor(Math.random() * pool.length)];
        window.open(pick.url, '_blank', 'noopener');
      });
    }
    /* 申请按钮：表单在页面最下方，锚点直接跳太生硬，滚得顺一点并留出导航高度 */
    var toApply = document.getElementById('flink-to-apply');
    if (toApply) {
      toApply.addEventListener('click', function (e) {
        var target = document.getElementById('mint-flink-apply');
        if (!target) return;
        e.preventDefault();
        var y = target.getBoundingClientRect().top + (window.pageYOffset || document.documentElement.scrollTop) - 84;
        window.scrollTo({ top: y < 0 ? 0 : y, behavior: 'smooth' });
        setTimeout(function () {
          var first = target.querySelector('input, textarea, select');
          if (first && window.matchMedia('(min-width: 690px)').matches) first.focus({ preventScroll: true });
        }, 420);
      });
    }
  }

  /* ---------- 启动 ---------- */
  function init() {
    var container = document.getElementById('mint-flink');
    if (!container) return;
    var api = container.getAttribute('data-flink-api');
    if (!api) { container.innerHTML = '<p class="flink-empty">未配置友链数据源（theme.links.api_url）。</p>'; return; }
    var random = container.getAttribute('data-flink-random') === 'true';

    var applyOn = container.getAttribute('data-flink-apply-on') !== 'false';
    var applyApi = applyOn ? (container.getAttribute('data-flink-apply') || deriveApplyApi(api)) : '';
    if (!applyApi || applyApi === api) applyApi = '';
    var applyCfg = {
      title: container.getAttribute('data-flink-apply-title') || '申请友链',
      note: container.getAttribute('data-flink-apply-note') || '',
      foot: container.getAttribute('data-flink-apply-foot') || '',
      site: {
        name: container.getAttribute('data-flink-apply-site-name') || '',
        url: container.getAttribute('data-flink-apply-site-url') || '',
        desc: container.getAttribute('data-flink-apply-site-desc') || '',
        avatar: container.getAttribute('data-flink-apply-site-avatar') || ''
      }
    };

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
        container.innerHTML = navHTML(groups) + html;
        bindNav(container);
        bindAvatarFallback(container);

        /* banner 依赖同一份数据：头像墙和「随机访问」都从全量友链里取 */
        var allItems = [];
        groups.forEach(function (g) { allItems = allItems.concat(g.items); });
        fillHeroWall(allItems);
        bindHeroButtons(allItems);

        /* 带锚点进来（比如从别处链到 #flink-推荐）时，等列表渲染完再定位 */
        if (location.hash.length > 1) {
          var t = document.getElementById(location.hash.slice(1));
          if (t) setTimeout(function () { t.scrollIntoView({ block: 'start' }); }, 60);
        }
      })
      .catch(function (e) {
        clearTimeout(timer);
        container.innerHTML = '<p class="flink-empty">友链加载失败：' + esc(e.message || e) +
          '。<br>数据源：<code>' + esc(api) + '</code></p>';
      });

    /* 表单独立于列表：列表挂了也让人能申请，不至于整页不可用 */
    bindApply(applyApi, applyCfg);
  }

  /* 信息卡先绑定：它不依赖接口，接口挂了也该能复制 */
  function boot() {
    bindSiteCard();
    init();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
