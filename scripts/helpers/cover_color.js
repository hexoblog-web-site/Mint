'use strict';

/* 封面主色 · 模板接口（同步查表）
 *
 * 目标站（blog.zhheo.com）的相关推荐卡 hover 时整卡染成「封面图提取出的颜色」：
 *   <div style="--heo-related-color:#dc6cac"> … :hover{background:var(--heo-related-color)}
 * 这里复刻同一思路，但取色放在构建期：
 *   events/cover_colors.js 在 before_generate 阶段用 sharp 批量算出所有封面的主色，
 *   写进 .mint-cache/cover-colors.json；本文件只做同步查表。
 * （静态站不该在浏览器里逐张读 canvas —— 要等图下载、有 CORS 限制、还会闪一帧。）
 *
 * 取值优先级：
 *   1. 预热缓存里的封面主色
 *   2. 缓存未命中时用 jpeg-js / pngjs 同步兜底（本地 jpg/png）
 *   3. front matter 的 main_color
 *   4. 都不行返回 null，模板不加变量，CSS 里 var(--rel-bg, var(--accent)) 回落品牌色
 */

const fs = require('fs');
const path = require('path');
const { mainColorOf } = require('../common/cover-color');

const MAX_SYNC_BYTES = 8 * 1024 * 1024;

function cacheFile(hexo) {
  return path.join(hexo.base_dir, '.mint-cache', 'cover-colors.json');
}

function loadCache(hexo) {
  if (hexo.__mintCoverCache) return hexo.__mintCoverCache;
  let map = {};
  try {
    const raw = JSON.parse(fs.readFileSync(cacheFile(hexo), 'utf8'));
    if (raw && raw.v === 2 && raw.map) map = raw.map;
  } catch (e) { /* 没预热过 */ }
  hexo.__mintCoverCache = map;
  return map;
}

function saveCache(hexo) {
  const map = hexo.__mintCoverCache;
  if (!map || !hexo.__mintCoverDirty) return;
  try {
    const file = cacheFile(hexo);
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, JSON.stringify({ v: 2, map }), 'utf8');
    hexo.__mintCoverDirty = false;
  } catch (e) {
    hexo.log.debug('[mint] cover color cache write failed: %s', e.message);
  }
}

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

function normalizeHex(v) {
  if (typeof v !== 'string') return null;
  const m = v.trim().match(/^#?([0-9a-f]{6})$/i) || v.trim().match(/^#?([0-9a-f]{3})$/i);
  if (!m) return null;
  let h = m[1];
  if (h.length === 3) h = h.split('').map((c) => c + c).join('');
  return '#' + h.toUpperCase();
}

function coverUrlOf(hexo, post) {
  const cover = hexo.extend.helper.get('mint_cover');
  if (!cover) return null;
  try {
    const ci = cover.call({}, post, 'aside');
    return ci && ci.type === 'img' && ci.value ? ci.value : null;
  } catch (e) {
    return null;
  }
}

function colorOfPost(hexo, post) {
  if (!post) return null;

  const url = coverUrlOf(hexo, post);
  if (url) {
    const isRemote = /^(https?:)?\/\//i.test(url);
    const map = loadCache(hexo);

    if (isRemote) {
      const hit = map['remote:' + url];
      if (hit) return { bg: hit.bg, fg: hit.fg, src: 'cover' };
    } else {
      const file = resolveFile(hexo, url);
      if (file) {
        let sig = null;
        try {
          const st = fs.statSync(file);
          sig = `${st.mtimeMs}|${st.size}`;
        } catch (e) { sig = null; }

        if (sig) {
          const hit = map['local:' + url + '|' + sig];
          if (hit) return { bg: hit.bg, fg: hit.fg, src: 'cover' };

          // 没预热过（例如只跑了一次局部渲染）：同步兜底，只认 jpg/png
          const ext = path.extname(file).toLowerCase();
          if ((ext === '.jpg' || ext === '.jpeg' || ext === '.png') && fs.statSync(file).size <= MAX_SYNC_BYTES) {
            try {
              const got = mainColorOf(file);
              if (got) {
                map['local:' + url + '|' + sig] = { bg: got.bg, fg: got.fg, raw: got.raw };
                hexo.__mintCoverDirty = true;
                return { bg: got.bg, fg: got.fg, src: 'cover-sync' };
              }
            } catch (e) {
              hexo.log.debug('[mint] sync cover color failed for %s: %s', file, e.message);
            }
          }
        }
      }
    }
  }

  const manual = normalizeHex(post.main_color);
  if (manual) return { bg: manual, fg: '#FFFFFF', src: 'front-matter' };

  return null;
}

function registerCoverColorHelpers(hexo) {
  hexo.extend.helper.register('mint_cover_color', function (post) {
    return colorOfPost(hexo, post);
  });

  /* 直接吐出内联 style 串，省得模板里写三元判断。
   * 用 CSS 变量而不是写死 background-color：hover 规则在 CSS 里，
   * 变量只负责「这张卡是哪个颜色」。 */
  hexo.extend.helper.register('mint_cover_color_vars', function (post) {
    const c = colorOfPost(hexo, post);
    if (!c) return '';
    return `--rel-bg:${c.bg};--rel-fg:${c.fg}`;
  });

  hexo.on('generateAfter', () => saveCache(hexo));
}

module.exports = registerCoverColorHelpers;
module.exports.colorOfPost = colorOfPost;
