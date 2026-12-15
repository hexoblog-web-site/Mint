'use strict';

/* ============================================================
 * brand.js — 站点标识的统一解析入口（mint_brand）
 *
 * 站名 / 明暗站标 / 站点图标属于「站点是谁」而不是「主题长什么样」，
 * 因此统一放在站点根 _config.yml，主题 _config.yml 只做兜底：
 *
 *   # 站点根目录 _config.yml
 *   logo:
 *     text: ''                  # 导航站名，留空用 title
 *     light: /images/logo.svg   # 亮色站标
 *     dark: ''                  # 暗色站标，留空沿用 light
 *   favicon: /images/favicon.ico
 *
 * 优先级（高 → 低）：
 *   站标：站点 logo.light / logo.image / logo(字符串) / logo_image
 *         → 旧主题字段 logo_image / navbar.back_menu.logo（仅兼容保留）
 *         → 内置默认 /images/logo.svg
 *   暗色：站点 logo.dark → 主题 logo_image_dark / logo.dark → 沿用亮色
 *   站名：站点 logo.text / logo_text → 旧主题字段 logo_text / logo.text / site.logo_text → ''
 *   图标：站点 favicon → 主题 favicon（仅兜底）→ /images/favicon.ico
 *
 * 返回原始路径（站内相对路径或完整外链），模板里按需套 url_for /
 * full_url_for，与 mint_avatar 的约定保持一致。
 * ============================================================ */

const DEFAULT_FAVICON = '/images/favicon.ico';
const DEFAULT_LOGO = '/images/logo.svg';

function pick(value) {
  const s = String(value == null ? '' : value).trim();
  return s || '';
}

function obj(value) {
  return value && typeof value === 'object' && !Array.isArray(value) ? value : {};
}

function pickFavicon(value) {
  if (typeof value === 'string') return pick(value);
  const o = obj(value);
  return pick(o.ico) || pick(o.path) || pick(o.url);
}

function registerBrandHelper(hexo) {
  hexo.extend.helper.register('mint_brand', function () {
    const site = this.config || {};
    const theme = this.theme || {};

    const siteRaw = site.logo;
    const siteLogo = obj(siteRaw);
    const themeLogo = obj(theme.logo);
    const themeSite = obj(theme.site);
    const backMenu = obj(obj(theme.navbar).back_menu);

    const siteLight = pick(siteLogo.light) || pick(siteLogo.image) ||
      (typeof siteRaw === 'string' ? pick(siteRaw) : '') ||
      pick(site.logo_image);
    const siteDark = pick(siteLogo.dark) || pick(site.logo_image_dark);
    const siteText = pick(siteLogo.text) || pick(site.logo_text);

    const themeLight = pick(theme.logo_image) || pick(themeLogo.light) || pick(themeLogo.image) ||
      pick(themeSite.logo_image) || pick(backMenu.logo);
    const themeDark = pick(theme.logo_image_dark) || pick(themeLogo.dark);

    let light = '';
    let dark = '';
    if (siteLight || siteDark) {
      // 站点显式配置了任一档站标，就完全以站点为准，不再混入主题暗色图
      light = siteLight || themeLight || '';
      dark = siteDark || light;
    } else {
      light = themeLight || DEFAULT_LOGO;
      dark = themeDark || light;
    }

    const text = siteText ||
      pick(theme.logo_text) || pick(themeLogo.text) || pick(themeSite.logo_text) || '';

    const favicon = pickFavicon(site.favicon) ||
      pickFavicon(theme.favicon) ||
      DEFAULT_FAVICON;

    return { text, light, dark, favicon };
  });
}

module.exports = registerBrandHelper;
