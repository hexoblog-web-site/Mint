(function () {
  'use strict';

  /* ============================================================
   * home-avatars.js — 列表卡左下角的评论者头像堆
   *
   * 视觉照 blog.zhheo.com 卡片的 .comment-avatars 复刻，数据换成
   * 原版 Twikoo 能提供的组合（目标站用的是他自己云函数里的
   * GET_COMMENT_AVATARS，原版没有这个 event，实测回 code 1001）：
   *   1) GET_COMMENTS_COUNT  一次拿到本页所有文章的评论数（含楼中楼）
   *   2) GET_RECENT_COMMENTS 只对「真的有评论」的文章逐篇取最近几条
   *
   * 所以一页通常只发 1 + N 个请求（N = 有评论的文章数），
   * 不是无差别给每篇都发一个。失败就保持空，不拿「期待您的评论」骗人。
   * ============================================================ */

  var cfgBox = document.getElementById('mint-comment-avatars');
  if (!cfgBox) return;

  var cfg;
  try { cfg = JSON.parse(cfgBox.textContent); } catch (e) { return; }
  var endpoint = cfg && cfg.envId ? String(cfg.envId).replace(/\/+$/, '') : '';
  if (!endpoint) return;
  if (typeof window.fetch !== 'function') return;

  var nodes = [].slice.call(document.querySelectorAll('.comment-avatars[data-url]'));
  if (!nodes.length) return;

  var MAX = 6;                    /* 默认叠 6 个头像，多出来的收进 +N（对齐目标站 limit） */
  var FETCH = 12;                 /* 取 12 条评论再按人去重 —— 同一个人连发几条时才凑得满 6 张脸 */
  var BATCH = 4;                  /* 同时最多 4 个请求，别把自家云函数打满 */
  var NO_CMT = '期待您的评论';

  function api(payload) {
    return fetch(endpoint, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(payload),
      mode: 'cors',
      credentials: 'omit'
    })
      .then(function (res) {
        if (!res.ok) throw new Error('HTTP ' + res.status);
        return res.json();
      })
      .then(function (p) {
        if (!p) throw new Error('empty payload');
        if (p.code) throw new Error(p.message || 'twikoo error');
        return p.data;
      });
  }

  /* 空态：没评论 → 「期待您的评论」；有评论但拿不到头像 → 「N 条评论」。
     两者都是通往评论区的入口，点了直接落到 #post-comment。 */
  function paintTip(node, text, cls) {
    var a = document.createElement('a');
    a.className = cls;
    a.href = node.getAttribute('data-href') || '#post-comment';
    a.textContent = text;
    node.appendChild(a);
    node.classList.add('is-ready');
  }

  function paint(node, avatars, total) {
    if (!avatars.length) {
      paintTip(node, total > 0 ? total + ' 条评论' : NO_CMT,
        total > 0 ? 'comment-avatar-more' : 'comment-no-comment');
      return;
    }

    var href = node.getAttribute('data-href') || '#post-comment';
    var frag = document.createDocumentFragment();

    avatars.slice(0, MAX).forEach(function (a) {
      var link = document.createElement('a');
      link.className = 'comment-avatar';
      link.href = href;
      link.title = a.nick || '';
      link.setAttribute('aria-label', (a.nick || '读者') + ' 的评论');

      var img = document.createElement('img');
      img.src = a.avatar;
      img.alt = '';
      img.loading = 'lazy';
      img.decoding = 'async';
      img.referrerPolicy = 'no-referrer';
      /* 头像 404 时留个底色圆，别露出破图图标 */
      img.onerror = function () { img.style.visibility = 'hidden'; };

      link.appendChild(img);
      frag.appendChild(link);
    });

    var rest = Math.max(0, avatars.length - MAX);
    if (rest > 0) {
      var more = document.createElement('span');
      more.className = 'comment-avatar-more';
      more.textContent = '+' + rest;
      more.title = '还有 ' + rest + ' 位读者留过言';
      frag.appendChild(more);
    }

    node.appendChild(frag);
    node.classList.add('is-ready');
  }

  function loadOne(job) {
    return api({
      event: 'GET_RECENT_COMMENTS',
      urls: [job.url],
      limit: FETCH,
      includeReply: true
    })
      .then(function (list) {
        var seen = {};
        var avatars = [];
        (list || []).forEach(function (c) {
          if (!c || !c.avatar) return;
          /* 同一个人多次评论只占一个位置 */
          var key = c.nick || c.mailMd5 || c.id;
          if (seen[key]) return;
          seen[key] = 1;
          avatars.push({ nick: c.nick || '', avatar: c.avatar });
        });
        paint(job.node, avatars, job.total);
      })
      .catch(function () {
        /* 单篇失败就空着 —— 此时 total 不可信，不渲染任何文案 */
      });
  }

  function runBatch(jobs) {
    var i = 0;
    function step() {
      var slice = jobs.slice(i, i + BATCH);
      i += BATCH;
      if (!slice.length) return Promise.resolve();
      return Promise.all(slice.map(loadOne)).then(step);
    }
    return step();
  }

  var urls = [];
  nodes.forEach(function (n) {
    var u = n.getAttribute('data-url');
    if (u && urls.indexOf(u) === -1) urls.push(u);
  });
  if (!urls.length) return;

  api({ event: 'GET_COMMENTS_COUNT', urls: urls, includeReply: true })
    .then(function (list) {
      var counts = {};
      (list || []).forEach(function (r) {
        if (r && r.url) counts[r.url] = Number(r.count) || 0;
      });

      var jobs = [];
      nodes.forEach(function (n) {
        var u = n.getAttribute('data-url');
        var c = counts[u] || 0;
        if (c <= 0) {
          paint(n, [], 0);
          return;
        }
        jobs.push({ node: n, url: u, total: c });
      });

      return runBatch(jobs);
    })
    .catch(function (err) {
      if (window.console) console.warn('[mint] 评论数获取失败', err && err.message);
    });
})();
