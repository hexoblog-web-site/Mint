'use strict';

const { stripHtml, countWords, markdownToPlain, firstSentences } = require('../common/utils');

function registerContentHelpers(hexo) {
  hexo.extend.helper.register('mint_strip', stripHtml);

  hexo.extend.helper.register('mint_wordcount', function (content) {
    return countWords(content);
  });

  // 全站总字数：侧栏「网站统计」用。263 篇文章逐篇数一遍要几秒，
  // 而侧栏会在每个页面渲染一次 —— 这里按 hexo 进程做一次记忆化，
  // 否则构建时间会从 20s 涨到 60s 以上。
  let totalWordsCache = null;
  hexo.extend.helper.register('mint_total_words', function () {
    if (totalWordsCache !== null) return totalWordsCache;
    let sum = 0;
    hexo.locals.get('posts').forEach((post) => {
      sum += countWords(post.content || '');
    });
    totalWordsCache = sum;
    return sum;
  });

  hexo.extend.helper.register('mint_reading_time', function (content) {
    return Math.max(1, Math.ceil(countWords(content) / 300));
  });

  hexo.extend.helper.register('mint_excerpt', function (post, len) {
    const max = Number(len) || 120;
    let text = stripHtml(post && (post.excerpt || post.description || ''));
    if (!text && post) text = stripHtml(post.content || post._content || '');
    return text.length > max ? text.slice(0, max) + '…' : text;
  });

  /* 分享海报用的摘要：从 markdown 原文抽正文，剥掉代码 / 公式 / 表格，
   * 并尽量停在句末。优先用 front-matter 的 description（作者写的更准）。 */
  hexo.extend.helper.register('mint_plain_excerpt', function (post, len) {
    const max = Number(len) || 130;
    const desc = post && post.description ? markdownToPlain(post.description) : '';
    if (desc) return firstSentences(desc, max);
    const src = post && (post._content || post.content || '');
    return firstSentences(markdownToPlain(src), max);
  });
}

module.exports = registerContentHelpers;
