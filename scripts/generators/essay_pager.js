'use strict';

/* ============================================================
 * essay_pager.js — 即刻页（/essay/）的静态分页
 *
 * 第 1 页由 source/essay/index.md 出；本 generator 只负责第 2..N 页，
 * 路径与站内其它分页一致（config.pagination_dir，默认 page）：
 *   /essay/page/2/  /essay/page/3/ …
 *
 * 每页渲染 layout/essay.ejs，模板按 page.current 自己切数据；
 * 这里只把「第几页 / 共几页 / 列表根」塞进页面对象，供分页条复用
 * includes/widget/pagination.ejs。
 *
 * 选文口径必须与 helpers/essay.js 的 mint_essay_pool() 完全一致：
 *   layout: essay_item 的 page，或 essay: true 的 post。
 * 条数取主题配置 essay.page_size，与模板 slice 的口径也必须一致。
 * ============================================================ */

const { isEssay, essayDir, toArray } = require('../helpers/essay');

function registerEssayPager(hexo) {
  hexo.extend.generator.register('mint_essay_pager', function (locals) {
    const site = locals || {};
    const all = toArray(site.pages).concat(toArray(site.posts));
    const seen = {};
    const data = all.filter(function (p) {
      if (!isEssay(p) || p.published === false) return false;
      const key = String(p.path || p.source || '');
      if (key && seen[key]) return false;
      if (key) seen[key] = true;
      return true;
    });

    if (data.length < 2) return [];

    const cfg = (hexo.theme.config && hexo.theme.config.essay) || {};
    let per = parseInt(cfg.page_size, 10);
    if (!(per > 0)) per = 8;

    const total = Math.max(1, Math.ceil(data.length / per));
    if (total < 2) return [];

    const dir = hexo.config.pagination_dir || 'page';
    /* 列表根要带前导斜杠：分页条用 page.base + 'page/N/' 拼地址 */
    const base = essayDir(hexo.config);

    /* 侧栏开关跟第 1 页（source/essay/index.md）对齐：
       它写了 aside: false，这里就必须同为 false，否则翻到第 2 页会突然长出侧栏，
       内容区宽度跟着变窄，翻页时版面会跳一下。 */
    const rootPage = toArray(site.pages).filter(function (p) {
      return p && String(p.layout || '') === 'essay';
    })[0];

    const pages = [];
    for (let i = 2; i <= total; i++) {
      pages.push({
        path: base.replace(/^\//, '') + dir + '/' + i + '/index.html',
        layout: 'essay',
        data: {
          title: cfg.title || '即刻',
          layout: 'essay',
          comments: false,
          aside: rootPage ? rootPage.aside : false,
          /* 分页条认这三个字段（与 hexo-pagination 产出的 page 对象同形） */
          current: i,
          total: total,
          base: base,
          essay_page: i
        }
      });
    }
    return pages;
  });
}

module.exports = registerEssayPager;
