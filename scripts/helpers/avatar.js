'use strict';

/* ============================================================
 * avatar.js — 站点头像的统一解析入口（mint_avatar）
 *
 * 头像属于站点身份，只读站点根 _config.yml 的 avatar：
 *   1) 站点根 _config.yml 的 avatar       config.avatar
 *   2) 内置默认                           /images/avatar.svg
 *
 * 主题 _config.yml 不提供任何头像设置；模板（导航、侧栏作者卡、
 * 文章页版权、归档、中控台、首屏载入层、关于页、SEO og:image 与
 * JSON-LD）一律通过本 helper 取值。
 *
 * 返回原始路径（站内相对路径或完整外链），模板里按需套 url_for /
 * full_url_for —— 不在这里做 URL 处理，避免丢失 full_url_for 的域名。
 * ============================================================ */

const DEFAULT_AVATAR = '/images/avatar.svg';

function registerAvatarHelper(hexo) {
  hexo.extend.helper.register('mint_avatar', function () {
    const site = this.config || {};
    const avatar = String(site.avatar == null ? '' : site.avatar).trim();
    return avatar || DEFAULT_AVATAR;
  });
}

module.exports = registerAvatarHelper;
