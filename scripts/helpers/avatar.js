'use strict';

/* ============================================================
 * avatar.js — 站点头像的统一解析入口（mint_avatar）
 *
 * 头像属于站点身份，统一写在站点根 _config.yml 的 avatar；
 * 主题 _config.yml 不再保留 avatar 字段，下面 2/3 仅兼容旧配置：
 *
 * 优先级（高 → 低）：
 *   1) 站点根 _config.yml 的 avatar       config.avatar
 *   2) 主题 _config.yml 的 avatar         theme.avatar（旧字段兼容）
 *   3) 侧栏作者卡 author.avatar.image     theme.author.avatar.image（旧字段兜底）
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
