(function () {
  'use strict';

  /* ============================================================
   * twikoo_count.js — 只做一件事：把 [data-twikoo-count] 的数字填上
   *
   * 列表 / 归档页没有评论区容器，comments.js 不会启动（它以
   * #mint-comments-config 为入口），所以评论数单独走这个小模块：
   *   <script id="mint-twikoo-count" type="application/json">
   *     {"envId":"https://twikoo.example.com"}
   *   </script>
   *   <span data-twikoo-count="/articles/abc.html">0</span>
   *
   * 不走 Twikoo SDK（600+ KB，列表页不值得），直接 POST 一次
   * GET_COMMENTS_COUNT —— 后端本来就允许跨域，一次拿全所有路径。
   * 失败就保留 0，不打扰读者。
   * ============================================================ */

  var box = document.getElementById('mint-twikoo-count');
  if (!box) return;

  var cfg;
  try { cfg = JSON.parse(box.textContent); } catch (e) { return; }
  var endpoint = cfg && cfg.envId ? String(cfg.envId).replace(/\/+$/, '') : '';
  if (!endpoint) return;

  var nodes = [].slice.call(document.querySelectorAll('[data-twikoo-count]'));
  if (!nodes.length) return;

  var urls = [];
  nodes.forEach(function (n) {
    var u = n.getAttribute('data-twikoo-count');
    if (u && urls.indexOf(u) === -1) urls.push(u);
  });
  if (!urls.length) return;

  function short(n) {
    var num = Number(n) || 0;
    return num >= 10000 ? (num / 10000).toFixed(1).replace(/\.0$/, '') + '万' : String(num);
  }

  function fill(map) {
    nodes.forEach(function (n) {
      var c = map[n.getAttribute('data-twikoo-count')];
      if (c != null) n.textContent = short(c);
    });
  }

  try {
    fetch(endpoint, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ event: 'GET_COMMENTS_COUNT', urls: urls, includeReply: false }),
      mode: 'cors',
      credentials: 'omit'
    })
      .then(function (res) { return res.ok ? res.json() : null; })
      .then(function (payload) {
        if (!payload || !payload.data) return;
        var map = {};
        payload.data.forEach(function (r) { map[r.url] = r.count; });
        fill(map);
      })
      .catch(function (err) {
        if (window.console) console.warn('[mint] 评论数获取失败', err && err.message);
      });
  } catch (err) {
    /* 老浏览器没有 fetch 就算了 */
  }
})();
