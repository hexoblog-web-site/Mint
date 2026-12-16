'use strict';

/* 正文上下文内链
 *
 * 读取 source/_data/internal_links.yml，在文章正文里把首次出现的术语
 * 包成指向对应教程的 <a>，给文章之间补上带语义锚文本的内链。
 *
 * 保护规则：
 *   1. 只处理 layout 为 post 的文章，即刻（essay_item）不动；
 *   2. 代码块、行内代码、已有链接、标题、script/style/注释内不插入；
 *   3. 英文术语按词边界匹配，避免把 Scene 匹配进 SceneClass 之类的标识符；
 *   4. 每篇文章最多 max_links 条，每个目标只插一次；正文已有该目标链接时跳过。
 */

const fs = require('fs');
const path = require('path');
const yaml = require('js-yaml');

const PROTECT = /(<pre\b[\s\S]*?<\/pre>|<code\b[\s\S]*?<\/code>|<a\b[\s\S]*?<\/a>|<h[1-6]\b[\s\S]*?<\/h[1-6]>|<script\b[\s\S]*?<\/script>|<style\b[\s\S]*?<\/style>|<textarea\b[\s\S]*?<\/textarea>|<!--[\s\S]*?-->)/gi;

function escapeReg(s) {
  return String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function termPattern(term) {
  const t = String(term || '').trim();
  if (!t) return null;
  const pre = /^[A-Za-z0-9_]/.test(t) ? '(?<![A-Za-z0-9_])' : '';
  const post = /[A-Za-z0-9_]$/.test(t) ? '(?![A-Za-z0-9_])' : '';
  return new RegExp(pre + escapeReg(t) + post);
}

function loadConfig(hexo) {
  const file = path.join(hexo.source_dir, '_data', 'internal_links.yml');
  if (!fs.existsSync(file)) return { maxLinks: 0, links: [] };
  let doc = {};
  try {
    doc = yaml.load(fs.readFileSync(file, 'utf8')) || {};
  } catch (err) {
    hexo.log.warn('[mint] internal_links.yml 解析失败：' + err.message);
    return { maxLinks: 0, links: [] };
  }
  const maxLinks = Number(doc.max_links) > 0 ? Number(doc.max_links) : 4;
  const links = [];
  (doc.links || []).forEach(function (item) {
    if (!item || !item.target) return;
    const terms = (Array.isArray(item.terms) ? item.terms : [item.terms])
      .concat(item.title ? [item.title] : [])
      .map(function (s) { return String(s || '').trim(); })
      .filter(Boolean);
    const patterns = [];
    terms.forEach(function (t) {
      const re = termPattern(t);
      if (re && patterns.indexOf(re.source) < 0) patterns.push(re);
    });
    if (!patterns.length) return;
    links.push({
      target: String(item.target).trim(),
      title: String(item.title || '').trim(),
      patterns: patterns
    });
  });
  return { maxLinks: maxLinks, links: links };
}

function linkTextNodes(content, entry) {
  const parts = content.split(PROTECT);
  let done = false;
  for (let i = 0; i < parts.length && !done; i += 2) {
    const chunks = parts[i].split(/(<[^>]+>)/);
    for (let j = 0; j < chunks.length && !done; j += 2) {
      const text = chunks[j];
      if (!text) continue;
      for (let k = 0; k < entry.patterns.length; k++) {
        const m = entry.patterns[k].exec(text);
        if (!m || m.index < 0) continue;
        const anchor = '<a class="mint-il" href="' + entry.target + '"' +
          (entry.title ? ' title="' + entry.title.replace(/"/g, '&quot;') + '"' : '') +
          '>' + m[0] + '</a>';
        chunks[j] = text.slice(0, m.index) + anchor + text.slice(m.index + m[0].length);
        done = true;
        break;
      }
    }
    if (done) parts[i] = chunks.join('');
  }
  return done ? parts.join('') : null;
}

/* 上一次注入的锚点先剥掉再按当前词典重算：
   词典增删词条后，缓存的旧文章也能同步更新，不会重复嵌套。 */
const STRIP_RE = /<a class="mint-il" href="[^"]*"(?: title="[^"]*")?>([\s\S]*?)<\/a>/gi;

function applyLinks(content, cfg, selfPath) {
  let out = String(content || '').replace(STRIP_RE, '$1');
  let added = 0;
  for (let i = 0; i < cfg.links.length && added < cfg.maxLinks; i++) {
    const entry = cfg.links[i];
    if (entry.target === selfPath) continue;
    if (out.indexOf('href="' + entry.target + '"') >= 0) continue;
    const next = linkTextNodes(out, entry);
    if (next) {
      out = next;
      added++;
    }
  }
  return out;
}

function registerInternalLinks(hexo) {
  /* Hexo 会把渲染后的 content 缓存进 db.json，未改动的文章下次 generate 不会重跑
     after_post_render，所以不能挂在 after_post_render 上（旧文章会漏）。
     改为在 before_generate（priority 20，排在核心 render_post 的 10 之后）里
     直接处理所有文章：changed 的文章刚渲染完，cached 的文章拿 db 里的旧 HTML，
     统一剥离旧锚点后按当前词典重算，有变化才写回。 */
  hexo.extend.filter.register('before_generate', function () {
    const Post = hexo.model('Post');
    if (!Post) return;
    const cfg = loadConfig(hexo);
    if (!cfg.links.length) return;
    const posts = Post.toArray();
    const tasks = [];
    posts.forEach(function (post) {
      if (!post || typeof post.content !== 'string') return;
      const selfPath = '/' + String(post.path || '').replace(/^\/+/, '');
      const next = applyLinks(post.content, cfg, selfPath);
      if (next !== post.content) {
        post.content = next;
        if (typeof post.save === 'function') tasks.push(post.save());
      }
    });
    return Promise.all(tasks);
  }, 20);
}

module.exports = registerInternalLinks;
