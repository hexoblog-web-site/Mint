'use strict';

/* 封面 · 纯决策层
 * 对齐 Butterfly 5.x 的封面字段体系 —— 共用决策层，不产出任何 HTML。
 * 构建期归一化在 filters/normalize.js，模板接口在 helpers/view.js。
 * cover            : 列表 / 归档 / 侧栏 / 相关推荐的缩略图（唯一入口）
 * top_img          : 文章页 banner，与 cover 分离
 * pagination_cover : 上/下篇封面（5.x 新增，渲染时回退 cover）
 * cover: false     : 单篇显式关闭封面
 * default_cover    : 无 cover 时的兜底（字符串或数组，数组随机且不连续重复）
 * cover_type='img' : 图片走 <img>；否则当 CSS 值走 background
 */
const { themeConfig, isImageValue } = require('./utils');

/* 双封面：列表/归档/侧栏/搜索里的封面改用极简缩略图（thumb-XXX.png），
 * 文章页顶部大图与正文配图仍用 cover-XXX.png。
 * 规则：本站 /uploads/.../cover-(\d+).(png|jpe?g|webp) → 同目录 thumb-\1.ext
 * 开关：主题 config.cover.use_thumb !== false；可通过 cover.thumb_only 排除某些 where。 */
function thumbPathOf(raw) {
  if (typeof raw !== 'string') return raw;
  return raw.replace(/\/cover-(\d+)\.(png|jpe?g|webp)(\?.*)?$/i, '/thumb-$1.$2$3');
}

/* 所有位置共用的取值链 —— 对齐 Butterfly 5.x 的渲染决策：
 *   位置开关关闭 / 显式 cover:false → none（不渲染 .post_cover，卡片降级 no-cover）
 *   cover 是图片（cover_type='img'）  → img：<img>，onerror 换 error_img
 *   cover 是 CSS 值（颜色/渐变）      → css：<div style="background:...">
 *   无 cover 且 default_cover 为空    → generated（Mint 特有兜底）
 *                                       generated_fallback:false 时返回 none（严格 Butterfly）
 * 未配置 default_cover 时 Butterfly 落为 cover=false；这里保留空值，
 * 由 generated_fallback 决定是画生成封面还是严格 no-cover，语义等价。*/
function mintCoverOf(hexo, post, where) {
  const cfg = themeConfig(hexo).cover || {};
  const flag = where === 'aside' ? 'aside_enable'
    : where === 'archives' ? 'archives_enable' : 'index_enable';
  const none = { type: 'none', value: '', errorImg: '' };
  if (!post) return none;

  const generated = () => ({ type: 'generated', value: '', errorImg: cfg.error_img || '' });
  const fallbackWhenEmpty = () => cfg.generated_fallback === false ? none : generated();

  if (cfg[flag] === false) return none;
  if (post.cover === false) return none;

  const raw = post.cover;
  if (typeof raw === 'string' && raw.trim()) {
    // 列表类场景（首页/归档/侧栏/搜索）用极简缩略图；文章页 banner 不经过此函数
    const useThumb = cfg.use_thumb !== false
      && (Array.isArray(cfg.thumb_exclude_where)
        ? cfg.thumb_exclude_where.indexOf(where) === -1
        : true);
    const value = useThumb ? thumbPathOf(raw) : raw;
    return {
      type: (post.cover_type === 'img' || isImageValue(raw)) ? 'img' : 'css',
      value: value,
      errorImg: cfg.error_img || ''
    };
  }
  return fallbackWhenEmpty();
}

function coverTitleOf(hexo, post) {
  if (!post) return '';
  if (post.cover_title) return String(post.cover_title);
  const cfg = themeConfig(hexo);
  if (cfg.cover && cfg.cover.use_post_title_when_empty === false) return '';
  return String(post.title || '');
}

module.exports = { mintCoverOf, coverTitleOf };
