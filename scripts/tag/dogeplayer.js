'use strict';

/* ============================================================
 * {% dogeplayer %} DogeCloud 音频播放器
 *
 *   {% dogeplayer 12345 abcdef %}
 *
 * 参数是 DogeCloud 的 userId 与 vcode。播放器本身由官方 loader 注入，
 * 所以这里只负责「给一个容器 + 按需加载脚本」。
 * 注意：这个标签会在正文里插入 <script>，如果站点开了 CSP，
 * 需要把 player.dogecloud.com 加进 script-src。
 * ============================================================ */

const { escapeHTML } = require('hexo-util');

module.exports = function registerDogePlayer(hexo) {
  hexo.extend.tag.register('dogeplayer', function (args) {
    const userId = String((args || [])[0] || '').trim();
    const vcode = String((args || [])[1] || '').trim();
    if (!userId || !vcode) {
      hexo.log.warn('[mint] dogeplayer 需要 userId 与 vcode 两个参数');
      return '';
    }

    const id = 'mint-doge-' + vcode.replace(/[^\w-]/g, '');
    return '<div class="mint-media mint-media--doge">' +
      '<div id="' + escapeHTML(id) + '" class="mint-doge__mount"></div></div>' +
      '<script src="https://player.dogecloud.com/js/loader" defer></script>' +
      '<script>window.addEventListener("load",function(){setTimeout(function(){' +
      'if(typeof DogePlayer==="undefined")return;' +
      'new DogePlayer({container:document.getElementById("' + id + '"),' +
      'userId:' + Number(userId) + ',vcode:"' + escapeHTML(vcode) + '",autoPlay:false});' +
      '},400);});</script>';
  }, { ends: false });
};
