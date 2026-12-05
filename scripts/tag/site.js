'use strict';

/* ============================================================
 * {% site %} / {% sitegroup %} 站点卡片
 *
 *   {% sitegroup 常用站点 %}
 *   {% site Hexo, url=https://hexo.io/, screenshot=/images/hexo.png, avatar=/images/ico.png, description=静态博客框架 %}
 *   {% endsitegroup %}
 *
 * 参数写法与 AnZhiYu 完全一致：第一个位置参数是标题，之后全用命名参数
 * （`url=` / `screenshot=` / `avatar=` / `description=`）。
 * 为了不让 Mint 早期的位置写法失效，这里同时接受
 * `{% site 地址, 截图, 标题, 描述 %}` —— 位置上有冒号就当命名参数解析。
 *
 * 视觉照搬 site-card.styl：4 列网格、120px 封面、32px 圆头像、
 * 标题单行、描述两行，悬停时封面阴影扩散、标题变橙。
 * 截图留空时退成一块渐变 —— 与其挂破图，不如留一块干净的底色。
 * ============================================================ */

const { escapeHTML } = require('hexo-util');

function attr(s) {
  return String(s == null ? '' : s)
    .replace(/&/g, '&amp;').replace(/"/g, '&quot;')
    .replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function urlFor(hexo, u) {
  const v = String(u || '').trim();
  /* 已经是绝对地址（http/协议相对/data）就原样用，否则走 url_for 补前缀 */
  if (/^(?:https?:)?\/\//.test(v) || /^data:/.test(v)) return v;
  return require('hexo-util').url_for.call(hexo, v);
}

module.exports = function registerSite(hexo) {
  const siteTag = function (args) {
    /* AnZhiYu 用 ", " 切分；这里放宽成「逗号后可有可无空格」 */
    const list = String((args || []).join(' ')).split(/\s*,\s*/);
    const fields = { title: '', url: '', screenshot: '', avatar: '', description: '' };
    const positional = [];

    list.forEach(function (piece) {
      const s = String(piece || '').trim();
      if (!s) return;
      const m = s.match(/^(url|screenshot|avatar|description)\s*=\s*([\s\S]*)$/);
      if (m) fields[m[1]] = m[2].trim();
      else positional.push(s);
    });

    /* 位置写法兜底：先认标题，再认地址 / 截图 / 描述，缺什么补什么。
     * 命名参数与位置参数可以混着写，谁的活谁干，不互相顶掉。 */
    const looksUrl = function (v) { return /^(?:https?:)?\/\//.test(v) || /^\//.test(v); };
    const queue = positional.slice();

    if (queue.length) {
      const first = queue[0];
      if (looksUrl(first)) {
        if (!fields.url) { fields.url = first; queue.shift(); }
      } else if (!fields.title) {
        fields.title = first;
        queue.shift();
      }
    }
    while (queue.length) {
      const v = queue.shift();
      if (!fields.url && looksUrl(v)) { fields.url = v; continue; }
      if (!fields.screenshot && looksUrl(v)) { fields.screenshot = v; continue; }
      if (!fields.description) { fields.description = v; continue; }
      if (!fields.title) fields.title = v;
    }

    if (!fields.url && !fields.title) return '';
    fields.title = fields.title || fields.url;

    const cover = fields.screenshot
      ? '<img src="' + attr(urlFor(hexo, fields.screenshot)) + '" alt="" loading="lazy" decoding="async">'
      : '';
    const avatar = fields.avatar
      ? '<img class="flink-avatar" src="' + attr(urlFor(hexo, fields.avatar)) + '" alt="" loading="lazy" decoding="async">'
      : '';

    return '<a class="site-card" href="' + attr(urlFor(hexo, fields.url)) + '"' +
      ' target="_blank" rel="noopener"' +
      (fields.description ? ' data-title="' + attr(fields.description) + '"' : '') + '>' +
      '<div class="img' + (cover ? '' : ' img--empty') + '">' + cover + '</div>' +
      '<div class="info">' + avatar +
      '<span class="title">' + escapeHTML(fields.title) + '</span>' +
      (fields.description ? '<span class="desc">' + escapeHTML(fields.description) + '</span>' : '') +
      '</div></a>';
  };

  /* site 是行内标签。Hexo 在 Markdown 之前扫标签时用 `str.includes('end'+名字)`
   * 判断是不是块级标签 —— `{% endsitegroup %}` 里含 `endsite`，于是同一篇里的
   * `{% site %}` 会被误判成块级，吞掉后面的 Markdown（标题退成字面 ###）。
   * 名字改不动（要对得上 AnZhiYu 的老文章），就多注册一个不撞前缀的别名，
   * 由 scripts/common/tag-guard.js 在渲染前自动把撞车的那几处换过去。 */
  hexo.extend.tag.register('site', siteTag);
  hexo.extend.tag.register('sitecard', siteTag);


  hexo.extend.tag.register('sitegroup', function (args, content) {
    const title = String((args || []).join(' ')).trim();
    return '<div class="site-card-group">' +
      (title ? '<p class="p h2">' + escapeHTML(title) + '</p>' : '') +
      (content || '') + '</div>';
  }, { ends: true });
};
