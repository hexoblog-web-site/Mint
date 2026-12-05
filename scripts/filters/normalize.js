'use strict';

/* 封面 · 构建期归一化层
 * before_post_render：把文章 front-matter 的 cover / top_img / pagination_cover
 * 相对路径转绝对、套 default_cover 兜底、标记 cover_type='img'。
 * 渲染期决策在 common/resolver.js，模板接口在 helpers/view.js。 */

const { themeConfig, defaultCoverPicker, IMG_EXT_RE, isImageValue } = require('../common/utils');

function registerCoverFilter(hexo) {
  /* 构建期归一化封面（Butterfly 5.x random_cover 的语义）：
     post_asset_folder 相对路径 → default_cover 兜底 → cover_type 标记。
     用 filter 而非自定义 post generator，避免覆盖 Hexo 7 的生成器链。 */
  const coverCfg = themeConfig(hexo).cover || {};
  const pickDefaultCover = defaultCoverPicker(coverCfg.default_cover);
  const resolvePostAsset = (value, postPath) => {
    if (!hexo.config.post_asset_folder || typeof value !== 'string' ||
        value.includes('/') || !IMG_EXT_RE.test(value)) return value;
    return `${postPath}${value}`;
  };

  hexo.extend.filter.register('before_post_render', data => {
    if (!data || data.layout === 'page') return data;
    ['top_img', 'cover', 'pagination_cover'].forEach(key => {
      if (data[key] !== undefined) data[key] = resolvePostAsset(data[key], data.path);
    });
    // 显式 cover: false 优先级最高，不再套默认封面（Butterfly handleImg 的早返回）
    if (data.cover === false) return data;
    if (!data.cover) {
      // 没写 cover → default_cover 兜底；未配置时保持空（渲染层按
      // generated_fallback 决定画生成封面还是 no-cover，等价于 Butterfly 的 cover=false）
      const fallback = pickDefaultCover();
      if (fallback !== false) data.cover = fallback;
    }
    if (isImageValue(data.cover)) data.cover_type = 'img';
    return data;
  });
}

module.exports = registerCoverFilter;
