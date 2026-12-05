'use strict';

function registerPostLinks(hexo) {
  // 导航条的「随机文章」用：只吐文章链接，体积远小于搜索索引
  hexo.extend.generator.register('mint_post_links', function (locals) {
    const root = hexo.config.root || '/';
    const links = [];
    locals.posts.sort('-date').forEach(function (post) {
      if (!post || !post.path) return;
      links.push(root + String(post.path).replace(/^\/+/, ''));
    });
    return { path: 'post-links.json', data: JSON.stringify(links) };
  });
}

module.exports = registerPostLinks;
