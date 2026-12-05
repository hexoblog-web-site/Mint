(function () {
  'use strict';

  /* 最新评论卡片（借鉴 Butterfly window.newestComments 公共层）
   *  - localStorage TTL 缓存：ttl 天过期，默认 7 天
   *  - 失败回退：请求失败时展示上一次成功缓存，全无才有错误文案
   *  - escapeHtml：昵称/内容/链接全量转义，防 XSS
   *  - pjax 重挂载：监听 pjax:complete 重新初始化
   * 数据走 Twikoo 后端 API（GET_RECENT_COMMENTS），不依赖 600KB SDK。 */

  var cfgBox = document.getElementById('mint-recentcomment-config');
  if (!cfgBox) return;
  var cfg;
  try { cfg = JSON.parse(cfgBox.textContent); } catch (e) { return; }
  var endpoint = cfg.envId ? String(cfg.envId).replace(/\/+$/, '') : '';
  if (!endpoint) return;

  var KEY = 'mint-recent-comments';
  var list = document.querySelector('[data-recentcomment-list]');
  if (!list) return;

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

  function changeContent(content) {
    content = String(content || '');
    content = content.replace(/<img[^>]*>/gi, '[图片]');
    content = content.replace(/<pre><code>[\s\S]*?<\/pre>/gi, '[代码]');
    content = content.replace(/<a[^>]*>[\s\S]*?<\/a>/gi, '[链接]');
    content = content.replace(/<code[^>]*>[\s\S]*?<\/code>/gi, '[代码]');
    content = content.replace(/<[^>]+>/g, '');
    return content.length > 60 ? content.slice(0, 60) + '…' : content;
  }

  function diffDate(iso) {
    var t = Date.parse(iso);
    if (!t || isNaN(t)) return '';
    var d = Math.floor((Date.now() - t) / 86400000);
    if (d <= 0) return '今天';
    if (d === 1) return '昨天';
    if (d < 30) return d + ' 天前';
    if (d < 365) return Math.floor(d / 30) + ' 个月前';
    return Math.floor(d / 365) + ' 年前';
  }

  function generateHtml(items) {
    if (!items || !items.length) {
      list.innerHTML = '<div class="recentcomment-empty">' + escapeHtml(cfg.empty) + '</div>';
      return;
    }
    var html = '';
    items.forEach(function (item) {
      var url = escapeHtml(item.url || '#');
      var nick = escapeHtml(item.nick || '');
      var content = escapeHtml(item.content || '');
      // 布局：头像在左；右上评论内容，右下评论时间。昵称进 title 供悬停查看
      html += '<a class="recentcomment-item" href="' + url + '" target="_blank" rel="noopener" title="' + nick + '：' + content + '">';
      if (cfg.avatar && item.avatar) {
        html += '<span class="recentcomment-avatar">' +
          '<img src="' + escapeHtml(item.avatar) + '" alt="" loading="lazy"></span>';
      } else {
        // 头像缺失时用昵称首字占位，保持「头像+两行文字」的完整布局
        var initial = (item.nick || '?').trim().charAt(0);
        html += '<span class="recentcomment-avatar recentcomment-avatar-ph">' + escapeHtml(initial) + '</span>';
      }
      html += '<span class="recentcomment-body">' +
        '<span class="recentcomment-content">' + content + '</span>' +
        '<time class="recentcomment-time" datetime="' + escapeHtml(item.date) + '">' + escapeHtml(diffDate(item.date)) + '</time>' +
        '</span></a>';
    });
    list.innerHTML = html;
  }

  function fetchAndRender() {
    var body = {
      event: 'GET_RECENT_COMMENTS',
      envId: cfg.envId,
      region: cfg.region || '',
      pageSize: cfg.count || 5,
      includeReply: false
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
        generateHtml(items);
      })
      .catch(function (err) {
        var cached = saveToLocal.get();
        if (cached) {
          generateHtml(cached);
        } else {
          list.innerHTML = '<div class="recentcomment-error">' + escapeHtml(cfg.error) + '</div>';
        }
        if (window.console) console.warn('[mint] 最新评论获取失败', err && err.message);
      });
  }

  function init() {
    var cached = saveToLocal.get();
    if (cached) generateHtml(cached);
    fetchAndRender();
  }

  init();
  document.addEventListener('pjax:complete', function () {
    setTimeout(init, 0);
  });
})();
