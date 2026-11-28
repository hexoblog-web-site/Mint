'use strict';

/* 注册总线（唯一入口）
 * 分组文件只导出 register 函数、不自执行，由本文件统一注册，
 * 避免 Hexo 递归加载 scripts 下所有 .js 时重复注册。
 * renderer/ejs_include.js 是独立渲染器补丁，保留自执行注册，不经总线。
 * 同时导出 registerMint，供 _tools 下的逻辑单测 require（兼容旧入口）。
 *
 * 目录约定：
 *   common/      共享纯函数（无副作用）
 *   helpers/     hexo.extend.helper.register
 *   filters/     hexo.extend.filter.register
 *   generators/  hexo.extend.generator.register
 *   renderer/    hexo.extend.renderer.register
 */
const registerTags = require('./helpers/tags');
const registerCoverHelpers = require('./helpers/view');
const registerCoverColorHelpers = require('./helpers/cover_color');
const registerContentHelpers = require('./helpers/content');
const registerAssetHelpers = require('./helpers/asset');
const registerQrHelper = require('./helpers/qr');
const registerFlinkHelper = require('./helpers/flink');
const registerCoverFilter = require('./filters/normalize');
const registerMathFilter = require('./filters/math');
const registerSearchIndex = require('./generators/search_index');
const registerPostLinks = require('./generators/post_links');
const registerMemosPager = require('./generators/memos_pager');
const registerConfigLayers = require('./events/init');   // 配置分层：default → 主题 yml → _config.mint.yml
const registerCoverColorWarm = require('./events/cover_colors'); // before_generate：封面主色预热

const REGISTRARS = [
  registerTags,            // mint_tags
  registerCoverHelpers,    // mint_cover / mint_has_cover / mint_cover_title / mint_cover_colors
  registerCoverColorHelpers, // mint_cover_color / mint_cover_color_vars（hover 取封面主色）
  registerContentHelpers,  // mint_strip / mint_wordcount / mint_total_words / mint_reading_time / mint_excerpt
  registerAssetHelpers,    // mint_asset_v
  registerQrHelper,        // qr_pack（分享海报的二维码点阵）
  registerFlinkHelper,     // mint_flinks（友链页数据，1:1 对齐 Butterfly flink 契约）
  registerCoverFilter,     // before_post_render
  registerMathFilter,      // after_post_render（$$ / $ 公式 → katex HTML）
  registerSearchIndex,     // mint_search_index
  registerPostLinks,       // mint_post_links
  registerMemosPager,      // mint_memos_pager（/memos/page/2/ …）
  registerConfigLayers,    // before_generate：三层配置合并 + comments.use 规范化
  registerCoverColorWarm,  // before_generate：封面主色预热（sharp 批量取色 → .mint-cache）
];

function registerMint(hexo) {
  REGISTRARS.forEach(fn => fn(hexo));
}

// Hexo 7 的 loadPlugin 会注入全局 hexo 并直接执行脚本体，不调用导出函数；
// 旧版 Hexo 则调用 module.exports(hexo)。两种加载方式都兼容。
if (typeof hexo !== 'undefined' && hexo && hexo.extend) {
  registerMint(hexo);
}

module.exports = registerMint;
