'use strict';

/* 封面主色 · 构建前预热
 *
 * 为什么需要预热：模板 helper 必须同步返回（EJS 不能 await），
 * 而 WebP / AVIF / 外链图只能靠 sharp + fetch 的异步路径解码。
 * 所以在 before_generate 阶段把「全站用到的封面」批量算一遍写进缓存，
 * 渲染时 helper 只做一次同步查表。
 *
 * 缓存键是封面 URL，值带 sig（本地文件的 mtime+size）：
 *   - 本地换图 → sig 变 → 只重算那一张
 *   - 外链图永远复用缓存（没有可靠的失效信号），删 .mint-cache 即重置
 *
 * 并发 6：够快，又不会把 200 张图的带宽/内存同时压满。 */

const fs = require('fs');
const path = require('path');
const { mainColorOfAsync, fetchImageBuffer } = require('../common/cover-color');

const CONCURRENCY = 6;

function cacheFile(hexo) {
  return path.join(hexo.base_dir, '.mint-cache', 'cover-colors.json');
}

function readCache(hexo) {
  if (hexo.__mintCoverCache) return hexo.__mintCoverCache;
  let map = {};
  try {
    const raw = JSON.parse(fs.readFileSync(cacheFile(hexo), 'utf8'));
    if (raw && raw.v === 2 && raw.map) map = raw.map;
  } catch (e) { /* 首次构建没有缓存 */ }
  hexo.__mintCoverCache = map;
  return map;
}

function writeCache(hexo) {
  const map = hexo.__mintCoverCache;
  if (!map) return;
  try {
    const file = cacheFile(hexo);
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, JSON.stringify({ v: 2, map }), 'utf8');
  } catch (e) {
    hexo.log.debug('[mint] cover color cache write failed: %s', e.message);
  }
}

/* 把封面 URL 解析到磁盘文件。图可能在三个位置：
 * 文章资源目录 / source/ / 主题 source/（主题自带默认封面）。 */
function resolveFile(hexo, url) {
  let rel = url.split('?')[0].split('#')[0];
  try { rel = decodeURIComponent(rel); } catch (e) { /* 保留原样 */ }
  rel = rel.replace(/^\/+/, '');
  const candidates = [
    path.join(hexo.source_dir, rel),
    path.join(hexo.theme_dir, 'source', rel),
    path.join(hexo.public_dir, rel),
  ];
  for (const c of candidates) {
    try {
      if (fs.statSync(c).isFile()) return c;
    } catch (e) { /* 下一个 */ }
  }
  return null;
}

function sigOf(file) {
  try {
    const st = fs.statSync(file);
    return `${st.mtimeMs}|${st.size}`;
  } catch (e) {
    return null;
  }
}

async function warm(hexo) {
  const map = readCache(hexo);
  const posts = hexo.locals.get('posts');
  if (!posts || typeof posts.toArray !== 'function') return;

  const coverHelper = hexo.extend.helper.get('mint_cover');
  const jobs = [];

  for (const post of posts.toArray()) {
    let ci = null;
    try {
      ci = coverHelper ? coverHelper.call({}, post, 'aside') : null;
    } catch (e) { ci = null; }
    if (!ci || ci.type !== 'img' || !ci.value) continue;
    const url = ci.value;
    if (!url || jobUrlExists(hexo, url)) continue;
    jobs.push({ post, url });
  }

  if (!jobs.length) return;

  const started = Date.now();
  let done = 0;
  let failed = 0;

  const worker = async () => {
    for (;;) {
      const job = jobs.shift();
      if (!job) return;
      const { url } = job;
      const isRemote = /^(https?:)?\/\//i.test(url);
      let key = null;
      let input = null;

      if (isRemote) {
        key = 'remote:' + url;
      } else {
        const file = resolveFile(hexo, url);
        if (!file) { failed++; continue; }
        const sig = sigOf(file);
        if (!sig) { failed++; continue; }
        key = 'local:' + url + '|' + sig;
        input = file;
      }

      if (map[key]) { done++; continue; }

      try {
        if (isRemote) input = await fetchImageBuffer(url.startsWith('//') ? 'https:' + url : url);
        if (!input) { failed++; continue; }
        const got = await mainColorOfAsync(input);
        if (got) {
          map[key] = { bg: got.bg, fg: got.fg, raw: got.raw };
          done++;
        } else {
          failed++;
        }
      } catch (e) {
        failed++;
        hexo.log.debug('[mint] cover color failed for %s: %s', url, e.message);
      }
    }
  };

  await Promise.all(Array.from({ length: Math.min(CONCURRENCY, jobs.length) }, worker));
  writeCache(hexo);
  hexo.log.info('[mint] cover colors: %d resolved, %d skipped, %dms', done, failed, Date.now() - started);
}

/* 判断这张图是否已经有可用缓存（含本地文件 sig 变化的判断）。
 * 本地文件要重新 stat 一次才能知道有没有换图。 */
function jobUrlExists(hexo, url) {
  const map = readCache(hexo);
  const isRemote = /^(https?:)?\/\//i.test(url);
  if (isRemote) return !!map['remote:' + url];
  const file = resolveFile(hexo, url);
  if (!file) return false;
  const sig = sigOf(file);
  return !!(sig && map['local:' + url + '|' + sig]);
}

module.exports = function registerCoverColorWarm(hexo) {
  hexo.extend.filter.register('before_generate', () => warm(hexo), 9);
};

module.exports.readCache = readCache;
module.exports.resolveFile = resolveFile;
module.exports.sigOf = sigOf;
