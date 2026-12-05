'use strict';

/* ============================================================
 * {% bilibili %} B 站视频
 *
 *   {% bilibili BV1xx411c7mD %}
 *   {% bilibili https://www.bilibili.com/video/BV1xx411c7mD 12:34 %}
 *   {% bilibili BV1xx411c7mD 12:34 弹幕说得好 %}
 *
 * 和 AnZhiYu 的差别，特此说明：
 *   它走第三方 API（api.320.ink）拉标题、封面、播放量，做成信息卡。
 *   那个域名不是 B 站的，随时可能停；一停整篇文章就是一块空白。
 *   这里改用 B 站官方 iframe 播放器：不依赖任何第三方接口，
 *   代价是没有「标题 + 三连数据」那层壳。
 *   第二个参数是「从几分几秒开始」，会转成 t= 秒数。
 * ============================================================ */

const { escapeHTML } = require('hexo-util');

function toBvid(raw) {
  const s = String(raw || '').trim();
  const m = s.match(/BV[0-9A-Za-z]+/);
  if (m) return m[0];
  return s; /* 也允许直接传 av 号 */
}

function toSeconds(str) {
  const s = String(str || '').trim();
  if (!s) return 0;
  if (/^\d+$/.test(s)) return Number(s);
  const parts = s.split(':').map(function (x) { return Number(x) || 0; });
  if (parts.length === 2) return parts[0] * 60 + parts[1];
  if (parts.length === 3) return parts[0] * 3600 + parts[1] * 60 + parts[2];
  return 0;
}

module.exports = function registerBilibili(hexo) {
  hexo.extend.tag.register('bilibili', function (args) {
    const id = toBvid(args[0]);
    if (!id) return '';
    const sec = toSeconds(args[1]);
    const q = 'bvid=' + encodeURIComponent(id) + '&page=1&high_quality=1&danmaku=0' + (sec ? '&t=' + sec : '');

    return '<div class="mint-bili">' +
      '<div class="mint-bili__frame">' +
      '<iframe src="//player.bilibili.com/player.html?' + q + '"' +
      ' scrolling="no" frameborder="0" allowfullscreen="true" loading="lazy"' +
      ' sandbox="allow-scripts allow-same-origin allow-popups allow-presentation"></iframe>' +
      '</div>' +
      '<a class="mint-bili__link" href="https://www.bilibili.com/video/' + escapeHTML(id) + '/"' +
      ' target="_blank" rel="noopener"><i class="ri-bilibili-line" aria-hidden="true"></i>' +
      '在 B 站打开</a></div>';
  }, { ends: false });
};
