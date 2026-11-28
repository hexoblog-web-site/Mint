/* ============================================================
 * fclite.js — 轻量朋友圈 + 「🎣 钓鱼」
 * 数据源：beacon-monitor 的 /api/e/moments.json（posts 是聚合后按时间倒序的扁平文章流）
 *
 * 一个页面只请求一次：钓鱼区（#fishing-result）和文章网格（#mint-moments）
 * 谁在 DOM 里就渲染谁，所以 /friends/ 和 /links/ 可以共用这一份脚本。
 * 字段对照：posts[] = {id,title,url,summary,publishedAt,friend:{name,url,avatar}}
 * ============================================================ */
(function () {
  'use strict';

  var cfgEl = document.querySelector('[data-moments-api]');
  if (!cfgEl) return;

  var api = String(cfgEl.getAttribute('data-moments-api') || '').trim();
  var perPage = Math.max(1, Number(cfgEl.getAttribute('data-moments-page')) || 12);
  /* 条数开关：yml 里 post_limit_enable: false 就一次把接口给的文章全铺出来 */
  var limitOn = cfgEl.getAttribute('data-moments-limit') !== 'false';
  var errorImg = cfgEl.getAttribute('data-moments-error-img') || '';

  /* 钓鱼文案：沿用友链圈那套「钓到一篇绝世好文」的玩笑，挑了 30 条 */
  var TIPS = [
    '钓到了绝世好文！', '在河边打了个喷嚏，吓跑了', '你和小伙伴抢夺着',
    '你击败了巨龙，在巢穴中发现了', '挖掘秦始皇坟时找到了',
    '在路边闲逛的时候随手买了一个', '从图书馆顶层的隐秘角落里发现了闪着金光的',
    '徒弟修炼走火入魔，为师立刻掏出了', '在大山中唱山歌，隔壁的阿妹跑来了，带着',
    '隔壁家的孩子数学考了满分，都是因为看了', '修炼渡劫成功，还好提前看了',
    '阿里巴巴大喊芝麻开门，映入眼帘的就是', '科考队在南极大陆发现了被冰封的',
    '飞机窗户似乎被一张纸糊上了，仔细一看是', '新版语文书拟增加一篇熟读并背诵的',
    '科学家发现能够解决衰老的秘密，就是每日研读', '种下一篇文章就会产生很多很多文章，我种下了',
    '三十年河东，三十年河西，莫欺我没有看过', '踏破铁血无觅处，得来全靠',
    '今日双色球中了两千万，预测全靠', '在艺术大街上被贴满了相同的纸，走近一看是',
    '这区区迷阵岂能难得住我？其实能走出来多亏了', '今日被一篇文章顶上了微博热搜，它是',
    '你送给乞丐一个暴富秘籍，它是', '如果你有梦想的话，就要努力去看',
    '有信心不一定会成功，没信心就去看', '你真正是谁并不重要，重要的是你看没看过',
    '你抽到了传说文章！它是', '哇！金色传说！你抽到了金色传说文章，它是',
    '请问你的梦想是什么？我的梦想是能读到'
  ];

  /* ---------- 工具 ---------- */
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  /* RSS 摘要里常混着 <h1 id=...> 之类的标签和 &nbsp;，先去标签再用 textarea 解实体。
     不直接 innerHTML 到页面：外部 RSS 的内容一律当纯文本处理。 */
  function clean(s) {
    if (!s) return '';
    var ta = document.createElement('textarea');
    ta.innerHTML = String(s).replace(/<[^>]*>/g, ' ');
    return (ta.value || '').replace(/\s+/g, ' ').trim();
  }

  /* 外链只放行 http(s)，避免 javascript: 之类混进 href / src */
  function safeUrl(u) {
    var s = String(u == null ? '' : u).trim();
    return /^https?:\/\//i.test(s) ? s : '';
  }

  function fmtDate(ts) {
    var n = Number(ts);
    if (!isFinite(n) || n <= 0) return '';
    var d = new Date(n);
    if (isNaN(d.getTime())) return '';
    var pad = function (x) { return x < 10 ? '0' + x : '' + x; };
    return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  }

  function store(key, val) {
    try { if (val === undefined) return Number(localStorage.getItem(key)) || 0; localStorage.setItem(key, val); }
    catch (e) { return 0; }
  }

  function bindAvatarFallback(root) {
    if (!errorImg) return;
    Array.prototype.forEach.call((root || document).querySelectorAll('.fclite-avatar'), function (img) {
      img.onerror = function () { if (img.src.indexOf(errorImg) < 0) img.src = errorImg; };
    });
  }

  /* ---------- 钓鱼 ---------- */
  function levelOf(n) {
    if (n > 100) return '愿者上钩';
    if (n > 75) return '绝世渔夫';
    if (n > 50) return '钓鱼王者';
    if (n > 20) return '钓鱼宗师';
    if (n > 5) return '钓鱼专家';
    return '钓鱼新手';
  }

  function initFishing(posts) {
    var box = document.getElementById('fishing-result');
    var btn = document.getElementById('fishing-refresh');
    if (!box || !posts.length) return;

    var times = store('mint-fishing-times');
    var working = false;

    function draw() {
      var p = posts[Math.floor(Math.random() * posts.length)];
      var tip = TIPS[Math.floor(Math.random() * TIPS.length)];
      var f = p.friend || {};
      var href = safeUrl(p.url);
      var title = clean(p.title) || '（无题）';
      var body = esc(tip) + ' 来自友链 <b>' + esc(clean(f.name) || '某位站友') + '</b> 的文章：';
      body += href
        ? '<a class="fishing-link" href="' + esc(href) + '" target="_blank" rel="noopener external nofollow">' + esc(title) + '</a>'
        : '<span class="fishing-link">' + esc(title) + '</span>';
      box.innerHTML = body;
    }

    draw();
    if (!btn) return;
    btn.addEventListener('click', function () {
      if (working) return;
      working = true;
      times += 1;
      store('mint-fishing-times', times);
      btn.style.transform = 'rotate(' + (times * 360) + 'deg)';
      box.innerHTML = '钓鱼中…（Lv.' + times + ' · ' + esc(levelOf(times)) + '）';
      /* 留半秒给图标转一圈，出结果才有「钓上来」的感觉 */
      setTimeout(function () { draw(); working = false; }, 480);
    });
  }

  /* ---------- 文章卡片 ---------- */
  function cardHTML(p) {
    var friend = p.friend || {};
    var title = clean(p.title) || '（无题）';
    var summary = clean(p.summary);
    var href = safeUrl(p.url);
    var fHref = safeUrl(friend.url);
    var avatar = safeUrl(friend.avatar) || errorImg;
    var name = clean(friend.name) || '某位站友';
    var date = fmtDate(p.publishedAt || p.ts);
    var dateAttr = date ? ' datetime="' + esc(date) + '"' : '';

    return '<article class="fclite-card">' +
      '<a class="fclite-card-title" href="' + esc(href || '#') + '" target="_blank" rel="noopener external nofollow">' + esc(title) + '</a>' +
      '<p class="fclite-card-sum' + (summary ? '' : ' is-empty') + '">' +
        esc(summary || '这篇没有摘要，点标题去看看～') + '</p>' +
      '<div class="fclite-card-foot">' +
        (fHref
          ? '<a class="fclite-author" href="' + esc(fHref) + '" target="_blank" rel="noopener external nofollow" title="' + esc(name) + '">'
          : '<span class="fclite-author" title="' + esc(name) + '">') +
          '<img class="fclite-avatar" src="' + esc(avatar) + '" alt="" loading="lazy" decoding="async">' +
          '<span class="fclite-author-name">' + esc(name) + '</span>' +
        (fHref ? '</a>' : '</span>') +
        (date ? '<time class="fclite-date"' + dateAttr + '>' + esc(date) + '</time>' : '') +
      '</div>' +
    '</article>';
  }

  function initList(posts, raw) {
    var grid = document.getElementById('mint-moments');
    if (!grid) return;
    var countEl = document.getElementById('mint-moments-count');
    var moreWrap = document.getElementById('mint-moments-more');

    if (!posts.length) {
      grid.innerHTML = '<p class="fclite-empty">暂无朋友圈内容，等下次抓取 RSS～</p>';
      if (moreWrap) moreWrap.innerHTML = '';
      return;
    }

    if (countEl) {
      var names = {};
      var n = 0;
      posts.forEach(function (p) {
        var k = (p.friend && p.friend.name) || '';
        if (k && !names[k]) { names[k] = 1; n++; }
      });
      var updated = raw && raw.updatedAt ? fmtDate(raw.updatedAt) : '';
      countEl.textContent = '共 ' + posts.length + ' 篇 · ' + n + ' 位站友' + (updated ? ' · 更新于 ' + updated : '');
    }

    var shown = 0;
    var pageSize = limitOn ? perPage : Math.max(1, posts.length);
    function showMore() {
      var slice = posts.slice(shown, shown + pageSize);
      grid.insertAdjacentHTML('beforeend', slice.map(cardHTML).join(''));
      shown += slice.length;
      bindAvatarFallback(grid);
      if (!moreWrap) return;
      /* 关掉条数开关时已经全部铺完，不需要「加载更多」也不需要到底提示 */
      if (!limitOn) { moreWrap.innerHTML = ''; return; }
      if (shown >= posts.length) {
        moreWrap.innerHTML = '<span class="fclite-end">— 已经到底啦 —</span>';
      } else {
        moreWrap.innerHTML = '<button type="button" class="fclite-more-btn">加载更多 <span>还剩 ' +
          (posts.length - shown) + ' 篇</span></button>';
        moreWrap.querySelector('button').addEventListener('click', showMore);
      }
    }
    showMore();
  }

  /* ---------- 取数（两个组件共用这一次请求） ---------- */
  function fail(msg) {
    var box = document.getElementById('fishing-result');
    if (box) box.innerHTML = '<span class="fishing-error">' + esc(msg) + '</span>';
    var grid = document.getElementById('mint-moments');
    if (grid) grid.innerHTML = '<p class="fclite-empty">' + esc(msg) + '<br>数据源：<code>' + esc(api) + '</code></p>';
  }

  if (!api) { fail('未配置朋友圈数据源（theme.friends_link.private_api_url）。'); return; }

  var ctrl = new AbortController();
  var timer = setTimeout(function () { ctrl.abort(); }, 12000);

  fetch(api, { signal: ctrl.signal, headers: { 'Accept': 'application/json' } })
    .then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
    .then(function (data) {
      clearTimeout(timer);
      var posts = (data && Array.isArray(data.posts)) ? data.posts.filter(function (p) { return p && (p.title || p.url); }) : [];
      initFishing(posts);
      initList(posts, data);
    })
    .catch(function (e) {
      clearTimeout(timer);
      fail('朋友圈加载失败：' + (e && e.name === 'AbortError' ? '请求超时' : (e && e.message) || e));
    });
})();
