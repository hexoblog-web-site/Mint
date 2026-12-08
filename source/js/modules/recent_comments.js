(function () {
  'use strict';

  /* ============================================================
   * 最新评论卡片 — 1:1 复刻 Butterfly window.newestComments
   *   （butterfly/layout/includes/third-party/newest-comments/）
   *
   * 渲染结构（与 Butterfly generateHtml 逐字对齐）：
   *   .aside-list
   *     └ .aside-list-item
   *         ├ a.thumbnail > img          （avatar 开关打开且有头像时）
   *         └ .content
   *             ├ a.comment              评论正文，两行截断
   *             └ .name > span + time     「昵称 / 相对时间」
   *
   * 行为：
   *   · changeContent —— 图片/代码/链接换成 [图片]/[代码]/[链接]，去标签，150 字截断
   *   · diffDate      —— 与 btf.diffDate(date, true) 同一口径
   *   · localStorage  —— TTL 缓存（默认 7 天），先渲染缓存再刷新
   *   · 失败回退      —— 请求挂了先用上次缓存，全无才显示错误文案
   *   · pjax          —— pjax:complete 后重新挂载
   *
   * 数据走 Twikoo 后端 API（GET_RECENT_COMMENTS），不加载 600KB SDK。
   * ============================================================ */

  var cfgBox = document.getElementById('mint-recentcomment-config');
  if (!cfgBox) return;
  var cfg;
  try { cfg = JSON.parse(cfgBox.textContent); } catch (e) { return; }
  var endpoint = cfg.envId ? String(cfg.envId).replace(/\/+$/, '') : '';
  if (!endpoint) return;

  var KEY = 'mint-recent-comments';

  /* ---------- 缓存：{ value, expiry } ---------- */
  var saveToLocal = {
    set: function (value, ttlDays) {
      try {
        localStorage.setItem(KEY, JSON.stringify({
          value: value,
          expiry: Date.now() + (ttlDays || 7) * 86400000
        }));
      } catch (e) { /* 隐私模式下忽略 */ }
    },
    get: function () {
      try {
        var raw = localStorage.getItem(KEY);
        if (!raw) return null;
        var data = JSON.parse(raw);
        if (data.expiry && Date.now() > data.expiry) {
          localStorage.removeItem(KEY);
          return null;
        }
        return data.value;
      } catch (e) {
        try { localStorage.removeItem(KEY); } catch (e2) {}
        return null;
      }
    }
  };

  function escapeHtml(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  /* ---------- 正文清洗（对齐 changeContent） ---------- */
  function changeContent(content) {
    if (!content) return '';
    content = String(content);
    content = content.replace(/<img[^>]*>/gi, '[图片]');
    content = content.replace(/<pre><code>[\s\S]*?<\/pre>/gi, '[代码]');
    content = content.replace(/<a[^>]+?>[\s\S]*?<\/a>/gi, '[链接]');
    content = content.replace(/<code[^>]*?>[\s\S]*?<\/code>/gi, '[代码]');
    content = content.replace(/<[^>]+>/g, '');
    if (content.length > 150) {
      content = Array.from(content).slice(0, 150).join('') + '...';
    }
    return content;
  }

  /* ---------- 相对时间（对齐 btf.diffDate(input, true)） ---------- */
  function diffDate(inputDate) {
    var dateNow = new Date();
    var datePost = new Date(inputDate);
    if (isNaN(datePost.getTime())) return '';
    var diffDay = (dateNow - datePost) / 86400000;
    var diffMonth = diffDay / 30;

    if (diffMonth > 12) return datePost.toISOString().slice(0, 10);
    if (diffMonth >= 1) return Math.floor(diffMonth) + ' 个月前';
    if (diffDay >= 1) return Math.floor(diffDay) + ' 天前';
    if (diffDay * 24 >= 1) return Math.floor(diffDay * 24) + ' 小时前';
    if (diffDay * 1440 >= 1) return Math.floor(diffDay * 1440) + ' 分钟前';
    return '刚刚';
  }

  /* ---------- 渲染（对齐 generateHtml） ---------- */
  function generateHtml(items, ele) {
    if (!ele) return;
    var html = '';

    if (items && items.length) {
      html = items.map(function (item) {
        var url = escapeHtml(item.url || '#');
        var nick = escapeHtml(item.nick || '');
        var content = escapeHtml(item.content || '');
        var out = '<div class="aside-list-item">';

        if (cfg.avatar && item.avatar) {
          out += '<a class="thumbnail" href="' + url + '" tabindex="-1" aria-hidden="true">' +
            '<img src="' + escapeHtml(item.avatar) + '" alt="' + nick + '" loading="lazy" decoding="async"></a>';
        }

        out += '<div class="content">' +
          '<a class="comment" href="' + url + '" title="' + content + '">' + content + '</a>' +
          '<div class="name"><span>' + nick + ' / </span>' +
          '<time datetime="' + escapeHtml(item.date || '') + '">' + escapeHtml(diffDate(item.date)) + '</time></div>' +
          '</div></div>';

        return out;
      }).join('');
    } else {
      html = '<span>' + escapeHtml(cfg.empty) + '</span>';
    }

    ele.innerHTML = html;
  }

  /* ---------- 取数 ---------- */
  function fetchAndRender(ele) {
    var body = {
      event: 'GET_RECENT_COMMENTS',
      envId: cfg.envId,
      region: cfg.region || '',
      pageSize: cfg.count || 5,
      includeReply: true   /* 与 Butterfly twikoo-comment.pug 一致 */
    };
    return fetch(endpoint, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(body),
      mode: 'cors',
      credentials: 'omit'
    })
      .then(function (res) { return res.ok ? res.json() : null; })
      .then(function (payload) {
        if (!payload || !payload.data || !Array.isArray(payload.data)) {
          throw new Error('返回数据格式异常');
        }
        var items = payload.data.map(function (e) {
          return {
            content: changeContent(e.comment),
            avatar: e.avatar,
            nick: e.nick,
            url: (e.url || '') + '#' + e.id,
            date: e.created ? new Date(e.created).toISOString() : new Date().toISOString()
          };
        });
        saveToLocal.set(items, cfg.ttl);
        generateHtml(items, ele);
      })
      .catch(function (err) {
        var cached = saveToLocal.get();
        if (cached) {
          generateHtml(cached, ele);
        } else if (ele) {
          ele.innerHTML = '<span>' + escapeHtml(cfg.error) + '</span>';
        }
        if (window.console) console.warn('[mint] 最新评论获取失败', err && err.message);
      });
  }

  function init() {
    var ele = document.querySelector('#card-newest-comments .aside-list');
    if (!ele) return;
    var cached = saveToLocal.get();
    if (cached) generateHtml(cached, ele);
    fetchAndRender(ele);
  }

  init();
  document.addEventListener('pjax:complete', function () {
    setTimeout(init, 0);
  });
})();
