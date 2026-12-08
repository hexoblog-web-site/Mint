'use strict';

/* ============================================================
 * avatar.js — 站点头像的统一解析入口（mint_avatar）
 *
 * 为什么要有这个 helper：
 *   原来头像散落在 8 处模板里各写各的 fallback，取值链不一致
 *   （有的 /images/avatar.jpg，有的 /images/avatar.svg），
 *   而且都以主题配置为最优先 —— 站点根目录 _config.yml 里的
 *   avatar 完全无法生效。
 *
 * 优先级（高 → 低）：
 *   1) 站点根 _config.yml 的 avatar       config.avatar
 *   2) 主题 _config.yml 的 avatar         theme.avatar
 *   3) 侧栏作者卡 author.avatar.image     theme.author.avatar.image
 *   4) 内置默认                           /images/avatar.svg
 *
 * 之所以第 1 条要单独处理：Hexo 只把根 yml 的 theme_config: 合并进
 * 主题配置，顶层 avatar 是另一个键，不写代码就读不到。这样根 yml
 * 里写一行 avatar 就能覆盖主题，符合「站点配置高于主题配置」的习惯。
 *
 * 返回原始路径（站内相对路径或完整外链），模板里按需套 url_for /
 * full_url_for —— 不在这里做 URL 处理，避免丢失 full_url_for 的域名。
 * ============================================================ */

const DEFAULT_AVATAR = '/images/avatar.svg';

function pick(value) {
  const s = String(value == null ? '' : value).trim();
  return s || '';
}

function registerAvatarHelper(hexo) {
  hexo.extend.helper.register('mint_avatar', function () {
    const site = this.config || {};
    const theme = this.theme || {};
    const authorCard = theme.author && typeof theme.author === 'object' ? theme.author : {};
    const cardAvatar = authorCard.avatar && typeof authorCard.avatar === 'object'
      ? pick(authorCard.avatar.image)
      : '';

    return pick(site.avatar) ||
      pick(theme.avatar) ||
      cardAvatar ||
      DEFAULT_AVATAR;
  });
}

module.exports = registerAvatarHelper;
