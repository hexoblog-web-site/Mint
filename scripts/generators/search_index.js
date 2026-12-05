'use strict';

const { stripHtml, themeConfig } = require('../common/utils');
const { mintCoverOf } = require('../common/resolver');

function registerSearchIndex(hexo) {
  // 本地搜索索引：自带 generator，不需要 hexo-generator-search
  hexo.extend.generator.register('mint_search_index', function (locals) {
    const cfg = themeConfig(hexo);
    if (cfg.features && cfg.features.local_search === false) return;

    const root = hexo.config.root || '/';
    const excerptLen = Number((cfg.search && cfg.search.excerpt_length) || 120);
    const items = [];

    const collect = function (entry) {
      if (!entry || !entry.path) return;
      const text = stripHtml(entry.content || entry._content || '');
      let date = '';
      try {
        if (entry.date) date = new Date(entry.date).toISOString().slice(0, 10);
      } catch (e) {
        date = '';
      }
      const coverInfo = mintCoverOf(hexo, entry, 'index');
      let cover = coverInfo.type === 'img' ? coverInfo.value : '';
      if (cover) cover = root + String(cover).replace(/^\/+/, '');
      items.push({
        title: String(entry.title || '未命名'),
        url: root + String(entry.path).replace(/^\/+/, ''),
        date: date,
        cover: cover,
        tags: (entry.tags && typeof entry.tags.toArray === 'function') ? entry.tags.toArray().map(function (t) { return t.name; }) : [],
        excerpt: text.slice(0, excerptLen),
        text: text.slice(0, 2000)
      });
    };

    if (locals.posts && typeof locals.posts.forEach === 'function') locals.posts.forEach(collect);
    if (locals.pages && typeof locals.pages.forEach === 'function') locals.pages.forEach(collect);

    return { path: 'search.json', data: JSON.stringify({ items: items }) };
  });
}

module.exports = registerSearchIndex;
