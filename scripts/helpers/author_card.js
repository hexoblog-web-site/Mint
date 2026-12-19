'use strict';

/* ============================================================
 * author_card.js — 侧栏作者卡配置出口（mint_author_card）
 *
 * 卡片 1:1 复刻安知鱼主题 `layout/includes/widget/card_author.pug`，
 * yml 键名与结构也沿用安知鱼主题（见主题 _config.yml）：
 *   author_status.{enable,statusImg,skills[]}
 *       → 顶部时间问候气泡 + 头像右下角状态小图 + 点击气泡切换文案
 *   aside.card_author.{enable,description,name_link}
 *       → 整卡开关 / 悬停时替换头像的整段简介 / 名字+副标题的链接
 *   social：名称 → "链接 || 图标 [|| 动画]"
 *       → 底部 40px 圆形社交图标（key 作 title）
 *
 * 沿用安知鱼的取值语义：
 *   description 留空 → 回退站点 description
 *   名字下方小字   → 站点 subtitle（config.subtitle）
 *   头像           → mint_avatar()（站点根 _config.yml 的 avatar，主题不另设）
 * ============================================================ */

function str(value) {
  return String(value == null ? '' : value).trim();
}

function obj(value) {
  return value && typeof value === 'object' && !Array.isArray(value) ? value : {};
}

/* 安知鱼 social：{ 名称: "链接 || 图标类名/图标文件 [|| 动画类名]" } */
function socialList(raw) {
  const src = obj(raw);
  return Object.keys(src)
    .map(function (title) {
      const parts = str(src[title]).split('||').map(function (p) { return p.trim(); });
      return { title: title, link: parts[0] || '', icon: parts[1] || '', anima: parts[2] || '' };
    })
    .filter(function (s) {
      return s.icon;   // 没有图标的条目不渲染
    });
}

function registerAuthorCardHelper(hexo) {
  hexo.extend.helper.register('mint_author_card', function () {
    const config = this.config || {};
    const theme = this.theme || {};
    const card = obj(obj(theme.aside).card_author);
    const status = obj(theme.author_status);
    const statusOn = status.enable !== false;
    const skills = Array.isArray(status.skills) ? status.skills.map(str).filter(Boolean) : [];

    return {
      enable: card.enable !== false,
      name: str(config.author) || str(config.title),
      /* 名字下方小字，对应安知鱼 .author-info__desc = config.subtitle */
      tagline: str(config.subtitle),
      /* 悬停时替换头像的整段简介，留空回退站点 description */
      description: str(card.description) || str(config.description),
      nameLink: str(card.name_link) || '/',
      /* 顶部问候气泡与状态小图都由 author_status.enable 控制（安知鱼语义） */
      sayhi: {
        enable: statusOn,
        skills: skills
      },
      status: {
        enable: statusOn,
        image: str(status.statusImg)
      },
      social: socialList(theme.social)
    };
  });
}

module.exports = registerAuthorCardHelper;
