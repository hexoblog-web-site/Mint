'use strict';

/* ============================================================
 * {% audio %} / {% video %} / {% videos %} 原生媒体
 *
 *   {% audio /medias/a.mp3 %}
 *   {% video /medias/a.mp4 %}
 *   {% videos 2 %}            ← 两列
 *   {% videos center, 3 %}    ← 居中对齐 + 三列
 *   {% video ... %}{% video ... %}
 *   {% endvideos %}
 *
 * DOM 与 AnZhiYu 一致：`div.audio` / `div.video` / `div.videos[col='N']`，
 * 列数用**裸属性** col 传，因为样式就是按 `[col='2']` 这类选择器取的。
 * `videos` 的第一个参数是对齐类（left / center / right / stretch）。
 * 不引任何第三方播放器 —— 原生 <video> 已经够用，还省一次外部请求。
 * ============================================================ */

const { escapeHTML } = require('hexo-util');

function attr(s) {
  return String(s == null ? '' : s)
    .replace(/&/g, '&amp;').replace(/"/g, '&quot;')
    .replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

/* MIME 跟扩展名走。AnZhiYu 写死 audio/mp3 与 video/mp4，
 * 遇到 .wav / .ogg 就只能靠浏览器嗅探，写对更稳。 */
function mime(src, kind) {
  const ext = String(src).split('?')[0].split('.').pop().toLowerCase();
  const map = {
    audio: { mp3: 'audio/mpeg', wav: 'audio/wav', ogg: 'audio/ogg', m4a: 'audio/mp4', flac: 'audio/flac' },
    video: { mp4: 'video/mp4', webm: 'video/webm', ogg: 'video/ogg', m4v: 'video/mp4', mov: 'video/quicktime' }
  };
  return (map[kind] && map[kind][ext]) || (kind + '/' + (kind === 'audio' ? 'mpeg' : 'mp4'));
}

module.exports = function registerMedia(hexo) {
  const urlFor = require('hexo-util').url_for.bind(hexo);

  hexo.extend.tag.register('audio', function (args) {
    const src = String((args || [])[0] || '').trim();
    if (!src) return '';
    return '<div class="audio"><audio controls preload>' +
      '<source src="' + attr(urlFor(src)) + '" type="' + mime(src, 'audio') + '">' +
      '你的浏览器不支持 audio 标签。</audio></div>';
  }, { ends: false });

  const videoTag = function (args) {
    const src = String((args || [])[0] || '').trim();
    if (!src) return '';
    return '<div class="video"><video controls preload>' +
      '<source src="' + attr(urlFor(src)) + '" type="' + mime(src, 'video') + '">' +
      '你的浏览器不支持 video 标签。</video></div>';
  };
  /* video 与 videos 同名撞前缀（`endvideos` 含 `endvideo`），同理留一个 movie 别名 */
  hexo.extend.tag.register('video', videoTag, { ends: false });
  hexo.extend.tag.register('movie', videoTag, { ends: false });

  hexo.extend.tag.register('videos', function (args, content) {
    const list = String((args || []).join(' ')).split(',').map(function (s) {
      return String(s).trim();
    }).filter(Boolean);

    let cls = '';
    let col = 0;
    list.forEach(function (s) {
      if (/^\d+$/.test(s)) { col = Number(s); return; }
      cls = cls ? cls + ' ' + s : s;
    });

    return '<div class="videos' + (cls ? ' ' + cls : '') + '"' +
      (col > 0 ? " col='" + col + "'" : '') + '>' + (content || '') + '</div>';
  }, { ends: true });
};
