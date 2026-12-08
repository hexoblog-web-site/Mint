/*!
 * sidebar_config.js — 侧栏配置的唯一读取入口
 *   mint_card(name)        某张卡的配置段
 *   mint_sidebar()         { position, width, widgets, follow }
 *   mint_sidebar_widgets() ['toc', 'author', …]
 *   mint_sidebar_names()   可用名字清单（兜底卡与文档用）
 *
 * 只有一条约定，没有第二套：
 *   **配置键名 = sidebar.widgets 里的组件名。**
 *     sidebar:
 *       position / width / follow / widgets
 *     toc / author / wechat / rss / timecard / countdown / archive_calendar /
 *     recentpost / randompost / tags / categories / recentcomment /
 *     webinfo
 *
 * 历史别名（author_card / calendar / tag_cloud / category_card /
 * recent_comments / profile / features.toc / layout.sidebar /
 * layout.sidebar_width / sidebar_widgets / sidebar_follow /
 * post.toc_depth）已全部删除 —— 一个设置只留一个键，写错就是没写，
 * 不会出现「改了这里，生效的却是那里」。
 *
 * 这里只做「取值」，不做字段默认值：默认值留在模板与各卡的 helper 里
 * （`rc.count || 5` 这类），因为每张卡的默认值语义不同。
 */
'use strict';

/* sidebar.widgets 可用的全部名字，按默认顺序（公众号条紧跟作者卡） */
const WIDGETS = [
  'toc',
  'author',
  'wechat',
  'rss',
  'timecard',
  'countdown',
  'archive_calendar',
  'recentpost',
  'randompost',
  'tags',
  'categories',
  'recentcomment',
  'webinfo'
];

function plainObject(v) {
  return v && typeof v === 'object' && !Array.isArray(v) ? v : null;
}

function num(v, dflt) {
  const n = Number(v);
  return v === undefined || v === null || v === '' || isNaN(n) ? dflt : n;
}

function resolveSidebar(theme) {
  theme = theme || {};
  const s = plainObject(theme.sidebar) || {};

  let position = String(s.position || 'right').toLowerCase();
  if (['left', 'right', 'none'].indexOf(position) < 0) position = 'right';

  const followRaw = plainObject(s.follow) || {};
  const follow = {
    enable: followRaw.enable !== false,
    topOffset: num(followRaw.top_offset, 66),
    bottomGap: num(followRaw.bottom_gap, 20)
  };

  const list = Array.isArray(s.widgets) ? s.widgets : [];
  const widgets = [];
  list.forEach(function (w) {
    const name = String(w == null ? '' : w).trim();
    /* 同一个名字写两遍没有意义，会让同一张卡渲染两次 */
    if (name && widgets.indexOf(name) < 0) widgets.push(name);
  });

  return { position: position, width: s.width || '', widgets: widgets, follow: follow };
}

module.exports = function (hexo) {
  /* mint_card('recentpost') → 该卡的配置段；没写就返回 {}，
     模板里的 `cfg.count || 5` 继续生效。 */
  hexo.extend.helper.register('mint_card', function (name) {
    const theme = plainObject(this.theme) || {};
    return plainObject(theme[String(name || '').trim()]) || {};
  });

  hexo.extend.helper.register('mint_sidebar', function () {
    return resolveSidebar(plainObject(this.theme) || {});
  });

  hexo.extend.helper.register('mint_sidebar_widgets', function () {
    return resolveSidebar(plainObject(this.theme) || {}).widgets;
  });

  hexo.extend.helper.register('mint_sidebar_names', function () {
    return WIDGETS.slice();
  });
};

module.exports.WIDGETS = WIDGETS;
module.exports.resolveSidebar = resolveSidebar;
