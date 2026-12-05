'use strict';

/* ============================================================
 * tag-guard.js — 绕开 Hexo 标签扫描的前缀误判
 *
 * Hexo 在 Markdown 之前先扫一遍 Nunjucks 标签，判断某个标签是不是块级，
 * 用的是一句很粗的 `str.includes('end' + 标签名)`。于是同一篇里只要有
 * `{% endbtns %}` / `{% endsitegroup %}` / `{% endvideos %}`，
 * 里面的 `endbtn` / `endsite` / `endvideo` 就会把行内的 `{% btn %}`、
 * `{% site %}`、`{% video %}` 误判成块级标签：
 * 从那个标签开始到文末的 Markdown 全部被保护起来，不参与渲染，
 * 表现是标题退成字面的 `### 25 · …`、段落挤成一行。
 *
 * 名字不能改（要认 AnZhiYu 的老文章），所以给三个行内标签各配了一个
 * 不会撞前缀的别名（button / sitecard / movie，同一个渲染函数），
 * 渲染前把撞车的那几处换过去。只换块级闭合标签真的存在的文章，
 * 而且跳过 ``` / ~~~ 围栏里的示例代码 —— 那些是要展示给读者看的原文。
 * ============================================================ */

const GUARDS = [
  { closer: 'endbtns', hit: /{%\s*btn(?=[\s%])/, all: /{%\s*btn(?=[\s%])/g, to: '{% button' },
  { closer: 'endsitegroup', hit: /{%\s*site(?=[\s%])/, all: /{%\s*site(?=[\s%])/g, to: '{% sitecard' },
  { closer: 'endvideos', hit: /{%\s*video(?=[\s%])/, all: /{%\s*video(?=[\s%])/g, to: '{% movie' }
];

function rewrite(content) {
  const lines = String(content).split('\n');
  let fence = null;

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const m = line.match(/^\s*(`{3,}|~{3,})/);
    if (m) {
      if (!fence) fence = m[1];
      else if (m[1][0] === fence[0] && m[1].length >= fence.length) fence = null;
      continue;
    }
    if (fence) continue;

    GUARDS.forEach(function (g) {
      if (content.indexOf(g.closer) === -1) return;
      if (g.hit.test(line)) lines[i] = lines[i].replace(g.all, g.to);
    });
  }

  return lines.join('\n');
}

module.exports = function registerTagGuard(hexo) {
  hexo.extend.filter.register('before_post_render', function (data) {
    if (!data || typeof data.content !== 'string') return data;
    const next = rewrite(data.content);
    if (next !== data.content) data.content = next;
    return data;
  });
};
