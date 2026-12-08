'use strict';

/* ============================================================
 * author_card.js — 博主卡配置的唯一出口（mint_author_card）
 *
 * 设计前提（这张卡为什么只有「一个开关」）：
 *   侧栏卡片是一张排好的版式：封面 / 头像跨边 / 名字 / 统计 / 简介 / 按钮，
 *   每个坐标都按「旁边有谁」定。抽掉统计，名字与按钮之间就多出不是刻意
 *   留的空洞；抽掉按钮，底部直接空掉。所以：
 *     · 结构（有哪些元素、在哪儿）写死在代码里 —— 不提供任何元素级开关
 *     · 内容（填不填、填什么）全在 yml 里 —— 留空即用默认，填了就生效
 *   唯一的开关是 author.enable：整张卡显不显示，它不携带任何位置信息，
 *   所以关掉不会让版面变形。
 *
 * 配置形状只有一种（没有扁平简写、没有第二套键名）：
 *   author:
 *     enable
 *     cover.image / avatar.image / avatar.badge
 *     name.text / description.text
 *     stats.labels.{posts,tags,categories}
 *     buttons.{github,email}.{text,link}
 *     social.items[].{icon,title,link}
 * ============================================================ */

const DEFAULT_LABELS = { posts: '文章', tags: '标签', categories: '分类' };
const DEFAULT_BUTTONS = {
  github: { text: 'Follow', title: 'GitHub', icon: 'github' },
  email: { text: 'Email', title: 'Email', icon: 'mail' }
};

function str(value) {
  return String(value == null ? '' : value).trim();
}

function obj(value) {
  return value && typeof value === 'object' && !Array.isArray(value) ? value : {};
}

function has(o, key) {
  return Object.prototype.hasOwnProperty.call(obj(o), key);
}

/* 社交：只认 social.items[].{icon,title,link}；没有图标就不渲染 */
function socialList(raw) {
  const items = Array.isArray(obj(raw.social).items) ? raw.social.items : [];
  return items
    .map(function (s) {
      return { icon: str(obj(s).icon), title: str(obj(s).title), link: str(obj(s).link) };
    })
    .filter(function (s) {
      return s.icon;   // 空壳圆点是纯噪音
    });
}

/* 按钮：有 link 才有按钮。没有 link 就等于「这个按钮不存在」，
   因此不需要 github.enable / email.enable 之类的开关。 */
function buttonList(raw) {
  const src = obj(raw.buttons);
  const out = [];

  [['github', src.github], ['email', src.email]].forEach(function (pair) {
    const key = pair[0];
    const conf = obj(pair[1]);
    const base = DEFAULT_BUTTONS[key];

    const link = str(conf.link);
    if (!link) return;

    out.push({
      key: key,
      text: str(conf.text) || base.text,
      title: base.title,
      icon: base.icon,
      /* email 只填地址，mailto: 在这里补，避免每处配置都手写前缀 */
      href: key === 'email'
        ? (/^mailto:/i.test(link) ? link : 'mailto:' + link)
        : link,
      external: key === 'github'
    });
  });

  return out;
}

function registerAuthorCardHelper(hexo) {
  hexo.extend.helper.register('mint_author_card', function () {
    const config = this.config || {};
    const raw = obj((this.theme || {}).author);

    const avatar = obj(raw.avatar);

    /* 认证徽章：一个地址字段，三种状态
     *   没写 / 留空        → null  跟随主题（亮色蓝 #5B76F5 / 暗色金 #FFD873）
     *   填 none            → ''    明确不要徽章
     *   填地址             → 路径  恒定的整枚徽章图（圆底/勾/形状都在图里）
     * 「不要」用 none 而不是留空：yml 里写 `badge:` 后面跟注释太常见，
     * 若把空值当「不要」，一句注释就能让徽章莫名消失。 */
    let badge = null;
    if (has(avatar, 'badge')) {
      const val = str(avatar.badge);
      badge = /^(none|off|false|0)$/i.test(val) ? '' : (val || null);
    }

    const labels = Object.assign({}, DEFAULT_LABELS, obj(obj(raw.stats).labels));

    return {
      enable: raw.enable !== false,
      cover: str(obj(raw.cover).image),
      avatar: {
        image: str(avatar.image),     // 留空 → 模板退回 mint_avatar()（全站头像）
        badge: badge                  // null → 跟随主题；'' → 不画；路径 → 整枚图
      },
      name: str(obj(raw.name).text) || str(config.author) || str(config.title),
      description: str(obj(raw.description).text),
      stats: {
        /* 三项是版式骨架，只允许改文案，不增删 —— 少一项就右半边空出来 */
        labels: {
          posts: str(labels.posts) || DEFAULT_LABELS.posts,
          tags: str(labels.tags) || DEFAULT_LABELS.tags,
          categories: str(labels.categories) || DEFAULT_LABELS.categories
        }
      },
      buttons: buttonList(raw),
      social: socialList(raw)
    };
  });
}

module.exports = registerAuthorCardHelper;
