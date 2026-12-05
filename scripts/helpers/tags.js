'use strict';

/* 标签数据归一化 —— 纯数据层，不产出任何 HTML，不碰 DOM / 类名 / CSS。
 * 对齐 Butterfly 5.7.2 scripts/helpers/page.js::cloudTags 的 options 语义：
 *   source / limit / orderby / order，其中 limit=0 表示全部（BF 同语义）。
 * 两处有意与 Butterfly 不同：
 *   1) BF 是「先 limit 后 sort」，limit=9 拿到的并非热度 Top9；
 *      这里改为「先 filter → sort → limit」，截断的是排序后的前 N 个。
 *   2) 不做 orderby:'random' 默认随机，也不做字号映射 / 随机色 / 内联 style
 *      —— 那些属于样式层，mint 的视觉与结构保持原样。
 * 返回过滤排序后的原始 tag 对象数组，模板渲染表达式无需改动。
 */
function registerTags(hexo) {
  hexo.extend.helper.register('mint_tags', function (options) {
    const o = options || {};
    const env = this || {};
    // 区分「没传 source」与「传了 source 但为空」：后者必须返回 []，
    // 否则无标签的文章会错误回退到全站标签（post.tags 常为 undefined）。
    let src = Object.prototype.hasOwnProperty.call(o, 'source')
      ? o.source
      : (env.site && env.site.tags) || hexo.locals.get('tags');
    if (!src) return [];

    let list;
    if (Array.isArray(src)) list = src.slice();
    else if (typeof src.toArray === 'function') list = src.toArray();
    else if (typeof src.forEach === 'function') { list = []; src.forEach(t => list.push(t)); }
    else return [];

    // 对齐 BF card_tags.pug 的 `if site.tags.length` 兜底：过滤空标签
    list = list.filter(t => t && t.name != null && String(t.name).length > 0);

    const rawLimit = (o.limit === undefined || o.limit === null)
      ? (o.count === undefined || o.count === null ? 0 : o.count)
      : o.limit;
    const limit = Math.max(0, Number(rawLimit) || 0);
    const orderby = o.orderby || '';
    const order = Number(o.order === undefined ? -1 : o.order);
    const countOf = t => Number(t.length || (t.posts && t.posts.length) || 0);

    // 先排序
    if (orderby === 'random') {
      for (let i = list.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        const tmp = list[i]; list[i] = list[j]; list[j] = tmp;
      }
    } else if (orderby === 'name' || orderby === 'length') {
      const dir = order >= 0 ? 1 : -1;
      list.sort((a, b) => {
        if (orderby === 'name') {
          const av = String(a.name), bv = String(b.name);
          return av < bv ? -dir : av > bv ? dir : 0;
        }
        return (countOf(a) - countOf(b)) * dir;
      });
    }
    // 再截断（修正 BF 的先 limit 后 sort）
    if (limit > 0) list = list.slice(0, limit);
    return list;
  });
}

module.exports = registerTags;
