'use strict';

/* ============================================================
 * memos_pager.js — 微语页（/memos/）的静态分页
 *
 * 第 1 页由 source/memos/index.md 出；本 generator 只负责第 2..N 页，
 * 路径与站内其它分页一致（config.pagination_dir，默认 page）：
 *   /memos/page/2/  /memos/page/3/ …
 *
 * 每页渲染的是 view layout/memos.ejs，模板按 page.current 自己切数据；
 * 这里只把「第几页 / 共几页 / 列表根」塞进页面对象，供分页条复用
 * includes/widget/pagination.ejs（首页、分类页用的是同一个组件）。
 *
 * 条数取主题配置 memos.page_size，与模板里 slice 的口径必须一致。
 *
 * 数据源与 layout/memos.ejs 保持一致：source/moments/*.md（layout: moment）。
 * 这些是 Hexo 的 page，不进 site.posts —— 首页、归档、RSS 都不会冒出它们。
 * ============================================================ */

function registerMemosPager(hexo) {
  hexo.extend.generator.register('mint_memos_pager', function (locals) {
    const all = (locals.pages && typeof locals.pages.toArray === 'function')
      ? locals.pages.toArray()
      : [];
    const data = all.filter(p => p && String(p.layout || '') === 'moment');
    if (data.length < 2) return [];

    const cfg = (hexo.theme.config && hexo.theme.config.memos) || {};
    let per = parseInt(cfg.page_size, 10);
    if (!(per > 0)) per = 8;

    const total = Math.max(1, Math.ceil(data.length / per));
    if (total < 2) return [];

    const dir = hexo.config.pagination_dir || 'page';
    // 列表根要带前导斜杠：分页条用 page.base + '/page/N/' 拼地址
    const base = '/' + String(hexo.config.memos_dir || 'memos').replace(/^\/+|\/+$/g, '') + '/';

    const pages = [];
    for (let i = 2; i <= total; i++) {
      pages.push({
        path: base.replace(/^\//, '') + dir + '/' + i + '/index.html',
        layout: 'memos',
        data: {
          title: (cfg.title || '微语'),
          layout: 'memos',
          comments: false,
          // 侧栏沿用全局配置（与第 1 页 source/memos/index.md 一致）：
          // 这里若写 aside: false，第 2 页起会突然变宽，翻页时版面会跳
          // 分页条认这三个字段（与 hexo-pagination 产出的 page 对象同形）
          current: i,
          total: total,
          base: base,
          memos_page: i
        }
      });
    }
    return pages;
  });
}

module.exports = registerMemosPager;
