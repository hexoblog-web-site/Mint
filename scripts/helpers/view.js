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

  hexo.extend.helper.register('mint_has_cover', function (post, where) {
    return mintCoverOf(hexo, post, where).type !== 'none';
  });
}

module.exports = registerCoverHelpers;
