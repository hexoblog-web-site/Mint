'use strict';

/* link 标签 —— 从 anzhiyu 主题移植并按 mint token 适配。
 *
 * 语法（安知鱼格式，逗号分隔）：
 *   {% link 标题, 站点名, URL, 头像URL %}
 *
 * 说明：
 * - 文章里有 24 处旧标签用的是安知鱼格式，mint 原生无此标签导致 hexo g 崩溃。
 *   这里注册同名 `link` tag，保持输出类名（.tag-Link / .tag-link-*）不变，
 *   这样无需改动任何历史文章；样式见 source/css/layout/tag-link.css。
 * - 头像逻辑沿用安知鱼：指定图标 / 站内用主题 favicon / 站外取目标 /favicon.ico。
 * - 图标字体改用 mint 自带的 Remix Icon（ri-link / ri-arrow-right-s-line）。
 */

const urlFor = require('hexo-util').url_for;

function link(args) {
  args = args.join(' ').split(',');
  let title = (args[0] || '').trim();
  let sitename = (args[1] || '').trim();
  let linkUrl = (args[2] || '').trim();
  let imgUrl = (args[3] || '').trim();

  // 站内地址：以 / 开头但不是 //，或显式把头像位写成 true
  const isRelativePath = linkUrl.startsWith('/') && !linkUrl.startsWith('//');
  const isExplicitInside = imgUrl === 'true';
  const insideStation = isRelativePath || isExplicitInside;

  const themeCfg = (typeof hexo !== 'undefined' && hexo.theme && hexo.theme.config) || {};
  const favicon = themeCfg.favicon || '/favicon.ico';

  let iconUrl = '';
  let useAutoFavicon = false;
  if (imgUrl && imgUrl !== 'true') {
    iconUrl = imgUrl;
  } else if (insideStation) {
    iconUrl = favicon;
  } else {
    useAutoFavicon = true;
    try {
      const u = new URL(linkUrl);
      iconUrl = `${u.origin}/favicon.ico`;
    } catch (e) {
      iconUrl = '';
    }
  }

  const hasIcon = !!(iconUrl || useAutoFavicon);
  const targetAttr = insideStation ? '' : ' target="_blank" rel="noopener external nofollow noreferrer"';
  const href = urlFor.call(hexo, linkUrl);
  const tip = insideStation ? '站内地址' : '引用站外地址';

  return `<div class="anzhiyu-tag-link"><a class="tag-Link"${targetAttr} href="${href}">
    <div class="tag-link-tips">${tip}</div>
    <div class="tag-link-bottom">
        <div class="tag-link-left"${hasIcon ? ` data-icon="${iconUrl}"` : ''}>
          <img class="tag-link-favicon" src="${iconUrl}" onerror="this.style.display='none';this.nextElementSibling.style.display='flex';" style="${hasIcon ? '' : 'display:none'}" alt="favicon"/>
          <i class="ri-link" style="${hasIcon ? 'display:none' : 'display:flex'}"></i>
        </div>
        <div class="tag-link-right">
            <div class="tag-link-title">${title}</div>
            <div class="tag-link-sitename">${sitename}</div>
        </div>
        <i class="ri-arrow-right-s-line tag-link-arrow"></i>
    </div>
    </a></div>`;
}

if (typeof hexo !== 'undefined' && hexo && hexo.extend) {
  hexo.extend.tag.register('link', link, { ends: false });
}

module.exports = link;
