'use strict';

/* 封面 · 模板接口层
 * 把 common/resolver.js 的决策与配色暴露成 EJS helper：
 * mint_cover / mint_has_cover / mint_cover_title / mint_cover_colors。
 * 构建期归一化在 filters/normalize.js。 */

const { mintCoverOf, coverTitleOf } = require('../common/resolver');
const { themeConfig } = require('../common/utils');

function registerCoverHelpers(hexo) {
  hexo.extend.helper.register('mint_cover', function (post, where) {
    return mintCoverOf(hexo, post, where);
  });

  // 按标题做稳定哈希，从低饱和色板里取一组双色：同一篇文章封面恒定
  hexo.extend.helper.register('mint_cover_colors', function (title) {
    const cfg = themeConfig(hexo);
    const palette = (cfg.cover && Array.isArray(cfg.cover.palette) && cfg.cover.palette.length)
      ? cfg.cover.palette
      : [['#E6F1FB', '#FBEAF0']];
    const key = String(title || '');
    let hash = 0;
    for (let i = 0; i < key.length; i++) hash = (hash * 31 + key.charCodeAt(i)) >>> 0;
    const pair = palette[hash % palette.length];
    return Array.isArray(pair) && pair.length >= 2 ? pair : ['#E6F1FB', '#FBEAF0'];
  });

  hexo.extend.helper.register('mint_cover_title', function (post) {
    return coverTitleOf(hexo, post);
  });

  /* 标题取色：按标题做稳定哈希，落到 1..N（默认 6）。
   * 「随机」只体现在观感上——同一篇文章在首页第一屏、翻页后、换宽度、暗色模式
   * 都是同一个色号，不会刷新一次换一个颜色，也不会让同一篇在列表里染两次色。
   * 用 FNV-1a 而不是 *31：中文标题相邻字码位接近，*31 容易把相邻文章挤进同一格。 */
  hexo.extend.helper.register('mint_title_tone', function (key, total) {
    const n = Math.max(1, Number(total) || 6);
    const s = String(key || '');
    let hash = 2166136261;
    for (let i = 0; i < s.length; i++) {
      hash ^= s.charCodeAt(i);
      hash = Math.imul(hash, 16777619) >>> 0;
    }
    return (hash % n) + 1;
  });

  hexo.extend.helper.register('mint_has_cover', function (post, where) {
    return mintCoverOf(hexo, post, where).type !== 'none';
  });
}

module.exports = registerCoverHelpers;
