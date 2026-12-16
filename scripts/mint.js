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
const registerNoteTag = require('./tag/note');
const registerTabsTag = require('./tag/tabs');
const registerGalleryTag = require('./tag/gallery');
const registerTimelineTag = require('./tag/timeline');
const registerBtnTag = require('./tag/button');
const registerLabelTag = require('./tag/label');
const registerHideTag = require('./tag/hide');
const registerInlineImgTag = require('./tag/inline_img');
const registerScoreTag = require('./tag/score');
const registerSeriesTag = require('./tag/series');
const registerFlinkTag = require('./tag/flink');
const registerMermaidTag = require('./tag/mermaid');
const registerChartjsTag = require('./tag/chartjs');
const registerTipTag = require('./tag/tip');
const registerFoldingTag = require('./tag/folding');
const registerCheckboxTag = require('./tag/checkbox');
const registerBtnsTag = require('./tag/btns');
const registerInlineLabelsTag = require('./tag/inline_labels');
const registerSpanTag = require('./tag/span');
const registerIconTag = require('./tag/icon');
const registerImageTag = require('./tag/image');
const registerSiteTag = require('./tag/site');
const registerIntCardTag = require('./tag/intro_card');
const registerMediaTag = require('./tag/media');
const registerBilibiliTag = require('./tag/bilibili');
const registerDogePlayerTag = require('./tag/dogeplayer');
const registerCoverHelpers = require('./helpers/view');
const registerCoverColorHelpers = require('./helpers/cover_color');
const registerContentHelpers = require('./helpers/content');
const registerAssetHelpers = require('./helpers/asset');
const registerQrHelper = require('./helpers/qr');
const registerFlinkHelper = require('./helpers/flink');
const registerAvatarHelper = require('./helpers/avatar');   // mint_avatar：只读站点根 yml 的 avatar
const registerBrandHelper = require('./helpers/brand');     // mint_brand：站点 yml 的 logo / favicon > 主题兜底
const registerAuthorCardHelper = require('./helpers/author_card'); // mint_author_card：博主卡配置归一化
const registerCalendarCardsHelper = require('./helpers/calendar_cards'); // mint_calendar_card / mint_countdown_card / mint_archive_card
const registerSidebarConfig = require('./helpers/sidebar_config'); // mint_card / mint_sidebar / mint_sidebar_widgets
const registerIndexPostHelpers = require('./helpers/index_post'); // mint_index_layout / mint_index_post_content（对齐 Butterfly）
const registerCoverFilter = require('./filters/normalize');
const registerTagGuard = require('./common/tag-guard');  // 绕开 endbtn / endsite / endvideo 前缀误判
const registerTypora = require('./filters/typora');      // Typora 语法：==高亮== / 脚注 / [TOC] / mermaid 围栏
const registerMathFilter = require('./filters/math');
const registerImageEnhance = require('./filters/images');  // after_post_render：正文图 lazy + 本地图宽高
const registerInternalLinks = require('./filters/internal_links'); // after_post_render：正文术语上下文内链
const registerSearchIndex = require('./generators/search_index');
const registerPostLinks = require('./generators/post_links');
const registerEssayPager = require('./generators/essay_pager');
const registerEssayHelper = require('./helpers/essay');   // mint_essay_pool / mint_essay_dir
const registerConfigLayers = require('./events/init');   // 配置分层：default → 主题 yml → _config.mint.yml
const registerCoverColorWarm = require('./events/cover_colors'); // before_generate：封面主色预热
const registerWelcome = require('./events/welcome');    // ready：构建横幅（主题名 + 版本）
const registerCssPrune = require('./events/css_prune');  // before_generate：CSS 源文件不进产物
const registerCssBundle = require('./events/css_bundle'); // generator：合并成 /css/style.css
const registerPwa = require('./events/pwa');           // generator：/manifest.json + /sw.js + 图标

const REGISTRARS = [
  registerTags,            // mint_tags
  registerNoteTag,         // {% note %}  提示块
  registerTabsTag,         // {% tabs %}  选项卡
  registerGalleryTag,      // {% gallery %} 图片组
  registerTimelineTag,     // {% timeline %} 时间线
  registerBtnTag,          // {% btn %} / {% button %} 按钮
  registerLabelTag,        // {% label %} 行内标签
  registerHideTag,         // {% hide %} / hideToggle / hideBlock / hideInline
  registerInlineImgTag,    // {% inlineImg %} 行内小图
  registerScoreTag,        // {% score %} 星级评分
  registerSeriesTag,       // {% series %} 系列目录
  registerFlinkTag,        // {% flink %} 友链卡片组
  registerMermaidTag,      // {% mermaid %} 流程图
  registerChartjsTag,      // {% chartjs %} 图表
  registerTipTag,          // {% tip %} 单行提示条
  registerFoldingTag,      // {% folding %} 折叠（open / 颜色）
  registerCheckboxTag,     // {% checkbox %} / {% radio %} 清单项
  registerBtnsTag,         // {% btns %} + {% cell %} 按钮组
  registerInlineLabelsTag, // {% u %} {% emp %} {% wavy %} {% del %} {% kbd %} {% psw %}
  registerSpanTag,         // {% p %} / {% span %} 带色文字
  registerIconTag,         // {% icon %} Remix Icon / SVG symbol
  registerImageTag,        // {% image %} / {% inlineimage %}
  registerSiteTag,         // {% site %} / {% sitegroup %}
  registerIntCardTag,      // {% intCard %} 介绍卡
  registerMediaTag,        // {% audio %} {% video %} {% videos %}
  registerBilibiliTag,     // {% bilibili %} 官方 iframe 播放器
  registerDogePlayerTag,   // {% dogeplayer %} DogeCloud 播放器
  registerCoverHelpers,    // mint_cover / mint_has_cover / mint_cover_title / mint_cover_colors
  registerCoverColorHelpers, // mint_cover_color / mint_cover_color_vars（hover 取封面主色）
  registerContentHelpers,  // mint_strip / mint_wordcount / mint_total_words / mint_reading_time / mint_excerpt
  registerAssetHelpers,    // mint_asset_v
  registerQrHelper,        // qr_pack（分享海报的二维码点阵）
  registerFlinkHelper,     // mint_flinks（友链页数据，1:1 对齐 Butterfly flink 契约）
  registerAvatarHelper,    // mint_avatar（只读站点根 yml 的 avatar，默认 /images/avatar.svg）
  registerBrandHelper,     // mint_brand（站名 / 明暗站标 / favicon，站点 yml 优先）
  registerAuthorCardHelper, // mint_author_card（博主卡：唯一配置形状，无别名）
  registerCalendarCardsHelper, // mint_calendar_card / mint_countdown_card / mint_archive_card
  registerSidebarConfig,   // mint_card（配置键=组件名）/ mint_sidebar / mint_sidebar_widgets
  registerIndexPostHelpers, // mint_index_layout / mint_index_post_content（首页列表卡，对齐 Butterfly）
  registerCoverFilter,     // before_post_render
  registerTagGuard,        // before_post_render：把撞前缀的行内标签换成别名
  registerTypora,          // before/after_post_render：Typora 语法兼容
  registerMathFilter,      // after_post_render（$$ / $ 公式 → katex HTML）
  registerImageEnhance,    // after_post_render：正文图 lazy/eager + 本地图 width/height
  registerInternalLinks,   // after_post_render：正文术语上下文内链（source/_data/internal_links.yml）
  registerSearchIndex,     // mint_search_index
  registerPostLinks,       // mint_post_links
  registerEssayHelper,     // mint_essay_pool / mint_essay_dir（即刻条目集合）
  registerEssayPager,      // mint_essay_pager（/essay/page/2/ …）
  registerConfigLayers,    // before_generate：三层配置合并 + comments.use 规范化
  registerCoverColorWarm,  // before_generate：封面主色预热（sharp 批量取色 → .mint-cache）
  registerWelcome,         // ready：构建横幅（主题名 + 版本，一行）
  registerCssPrune,        // before_generate：source/css 的 .css 不进产物（只留打包件 + 字体）
  registerCssBundle,       // generator：合并所有 CSS → /css/style.css（1 个请求）
  registerPwa,             // generator：PWA manifest / service worker / 图标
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
