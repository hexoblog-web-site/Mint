'use strict';

/* ============================================================
 * essay.js — 即刻（/essay/）的条目集合：一处口径，三处共用
 *
 * 用它的三处：
 *   layout/includes/widget/essay_ticker.ejs   导航条下方的即刻条（滚动标题）
 *   layout/essay.ejs                          即刻列表页（首页列表卡版式）
 *   layout/essay_item.ejs → layout/post.ejs    即刻内容页（文章内容页版式）
 *
 * 入选条件（二者其一，这样「专页条目」和「正经文章」都能进即刻流）：
 *   1) page  front-matter 写 layout: essay_item   —— 走 source/essay/，不进 site.posts，
 *                                                   首页 / 归档 / RSS 都不会冒出它们
 *   2) post  front-matter 写 essay: true          —— 本来就是文章，顺手进即刻流
 * 排序：date 倒序。
 *
 * 为什么不再读 source/_data/essay.yml / vignette.yml：
 *   原来横条读的是 yml 里手写的短句，改一句要动数据文件，点进去也没有落地页。
 *   现在条上的每一条都对应一个真实条目，点标题、点右侧箭头都落到它自己的页面。
 * ============================================================ */

/* Hexo 的 Query / Warehouse 两种集合形状都兜住 */
function toArray(list) {
  if (!list) return [];
  if (typeof list.toArray === 'function') return list.toArray();
  return Array.isArray(list) ? list : [];
}

function isEssay(item) {
  if (!item) return false;
  if (String(item.layout || '') === 'essay_item') return true;
  return item.essay === true;
}

/* 目录名可配（config.essay_dir），默认 essay；带前导斜杠返回，方便直接 url_for */
function essayDir(config) {
  const raw = String((config && config.essay_dir) || 'essay').replace(/^\/+|\/+$/g, '');
  return '/' + raw + '/';
}

function registerEssayHelper(hexo) {
  /* mint_essay_pool() → 即刻条目数组（page + post 合并、去重、date 倒序） */
  hexo.extend.helper.register('mint_essay_pool', function () {
    const site = this.site || {};
    const all = toArray(site.pages).concat(toArray(site.posts));
    const seen = {};

    return all.filter(function (p) {
      if (!isEssay(p) || p.published === false) return false;
      const key = String(p.path || p.source || '');
      /* page 与 post 同名时不会重复，但保险起见按 path 去一次重 */
      if (key && seen[key]) return false;
      if (key) seen[key] = true;
      return true;
    }).sort(function (a, b) {
      return (b.date ? b.date.valueOf() : 0) - (a.date ? a.date.valueOf() : 0);
    });
  });

  /* mint_essay_dir() → '/essay/'，模板里拼链接用，避免各处手写目录名 */
  hexo.extend.helper.register('mint_essay_dir', function () {
    return essayDir(hexo.config);
  });
}

module.exports = registerEssayHelper;
module.exports.isEssay = isEssay;
module.exports.essayDir = essayDir;
module.exports.toArray = toArray;
