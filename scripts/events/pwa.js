'use strict';

/* ============================================================
 * pwa.js — PWA：manifest / service worker / 图标
 *
 * 三样东西全部在构建期生成，不引入 hexo-pwa 之类的插件：
 *   /manifest.json          → 安装到桌面、定义图标与主题色
 *   /sw.js                  → 离线可读 + 静态资源本地缓存
 *   /icons/icon-*.png       → 192 / 512 / 180(apple-touch) / maskable
 *
 * 缓存策略（这一版最要紧的决策）：
 *   文档（导航请求）走 network-first —— 站点是静态的，HTML 必须是最新的，
 *     缓存只在断网时兜底，绝不会出现「访问到三天前的首页」；
 *   静态资源走 stale-while-revalidate —— 它们本身带 ?v=内容哈希（head.ejs 的
 *     mint_bundle_v / mint_asset_v），内容一变 URL 就变，所以缓存永远不会串版本，
 *     放心先给缓存、后台再刷新。
 *
 * 版本号用构建时间：每次部署换一个 cache 名，activate 时删掉所有旧的
 * mint-* 缓存。代价是每次部署后访客要重新下载一次他访问到的资源，
 * 换来的是「旧缓存永远不可能残留」——静态博客的更新频率下，这笔账是划算的。
 *
 * 图标不引第三方图像库：scripts/common/icon-png.js 直接画像素（pngjs 写文件）。
 * 站点没装 pngjs 时自动降级为 SVG 图标，manifest 仍然有效，只是部分浏览器
 * 不弹安装提示 —— 不会让构建失败。
 * ============================================================ */

const fs = require('fs');
const path = require('path');

const THEME_VERSION = (function () {
  try {
    return require('../../package.json').version || '0';
  } catch (e) {
    return '0';
  }
})();

function cacheDir(hexo) {
  return path.join(hexo.base_dir, '.mint-cache', 'pwa');
}

/* 图标按期重新生成：主题版本变了才重画（改了 M 标的顶点或渐变）。
   单张 512 要跑 400 万像素，不值得每次 generate 都算一遍。 */
function iconBuffer(hexo, size, maskable) {
  const name = 'icon-' + size + (maskable ? '-maskable' : '') + '.png';
  const dir = cacheDir(hexo);
  const file = path.join(dir, name);
  const sigFile = path.join(dir, name + '.sig');
  const sig = THEME_VERSION + '|' + size + '|' + (maskable ? 'm' : 'a');

  try {
    if (fs.readFileSync(sigFile, 'utf8') === sig) return fs.readFileSync(file);
  } catch (e) { /* 首次构建或缓存被清 */ }

  let buf;
  try {
    const { iconPng } = require('../common/icon-png');
    buf = iconPng(size, { maskable: maskable });
  } catch (e) {
    hexo.log.warn('[mint] 生成 PWA 图标失败（缺 pngjs？）：%s', e.message);
    return null;
  }

  try {
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(file, buf);
    fs.writeFileSync(sigFile, sig);
  } catch (e) { /* 缓存写不进去不影响本次构建 */ }

  return buf;
}

function esc(s) {
  return String(s == null ? '' : s)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function resolveConfig(hexo) {
  const theme = hexo.theme.config || {};
  const site = hexo.config || {};
  const p = theme.pwa || {};
  if (p.enable !== true) return null;

  const root = site.root || '/';
  const rootSlash = root.endsWith('/') ? root : root + '/';
  const name = p.name || site.title || 'Hexo';
  const iconOverride = p.icon ? String(p.icon).trim() : '';

  return {
    root: rootSlash,
    name: name,
    shortName: String(p.short_name || name).slice(0, 12),
    description: p.description || site.description || '',
    display: p.display || 'standalone',
    themeColor: p.theme_color || '#425AEF',
    bgColor: p.background_color || '#F7F9FE',
    lang: p.lang || 'zh-CN',
    startUrl: p.start_url || rootSlash,
    scope: p.scope || rootSlash,
    sw: p.sw !== false,
    offlineText: p.offline_text || '当前离线',
    iconOverride: iconOverride
  };
}

function manifestOf(cfg, iconNames) {
  const icons = cfg.iconOverride
    ? [
        { src: cfg.iconOverride, sizes: '192x192', type: 'image/png', purpose: 'any' },
        { src: cfg.iconOverride, sizes: '512x512', type: 'image/png', purpose: 'any' }
      ]
    : iconNames.map(function (n) {
        return {
          src: cfg.root + n.path,
          sizes: n.size + 'x' + n.size,
          type: 'image/png',
          purpose: n.maskable ? 'maskable' : 'any'
        };
      });

  return {
    name: cfg.name,
    short_name: cfg.shortName,
    description: cfg.description,
    start_url: cfg.startUrl,
    scope: cfg.scope,
    display: cfg.display,
    background_color: cfg.bgColor,
    theme_color: cfg.themeColor,
    lang: cfg.lang,
    dir: 'ltr',
    icons: icons
  };
}

function swSource(cfg, version, iconPaths) {
  const offline = '<!doctype html><html lang="' + esc(cfg.lang) + '"><head><meta charset="utf-8">' +
    '<meta name="viewport" content="width=device-width,initial-scale=1">' +
    '<title>' + esc(cfg.offlineText) + ' · ' + esc(cfg.name) + '</title>' +
    '<style>html,body{height:100%;margin:0}body{display:flex;align-items:center;justify-content:center;' +
    'background:' + cfg.bgColor + ';color:#363636;font:16px/1.8 system-ui,-apple-system,"PingFang SC","Microsoft YaHei",sans-serif}' +
    'main{text-align:center;padding:24px}h1{margin:0 0 10px;font-size:20px;color:#1B1B1F}p{margin:0 0 18px;color:#63636A}' +
    'button{padding:9px 20px;border:1px solid #E3E8F7;border-radius:99px;background:#fff;color:#425AEF;' +
    'font:inherit;font-size:14px;cursor:pointer}</style></head><body><main>' +
    '<h1>' + esc(cfg.offlineText) + '</h1>' +
    '<p>网络恢复后刷新即可继续阅读。</p>' +
    '<button onclick="location.reload()">重新加载</button>' +
    '</main></body></html>';

  return '/* Mint PWA service worker · 构建期生成，勿手改 */\n' +
    'var VERSION = ' + JSON.stringify(version) + ';\n' +
    'var CACHE = "mint-" + VERSION;\n' +
    'var OFFLINE = ' + JSON.stringify(offline) + ';\n' +
    'var PRECACHE = ' + JSON.stringify(iconPaths) + ';\n' +
    '\n' +
    'self.addEventListener("install", function (e) {\n' +
    '  e.waitUntil((async function () {\n' +
    '    var c = await caches.open(CACHE);\n' +
    '    await Promise.all(PRECACHE.map(function (u) {\n' +
    '      return c.add(new Request(u, { cache: "reload" })).catch(function () {});\n' +
    '    }));\n' +
    '    await self.skipWaiting();\n' +
    '  })());\n' +
    '});\n' +
    '\n' +
    'self.addEventListener("activate", function (e) {\n' +
    '  e.waitUntil((async function () {\n' +
    '    var keys = await caches.keys();\n' +
    '    await Promise.all(keys.map(function (k) {\n' +
    '      if (k.indexOf("mint-") === 0 && k !== CACHE) return caches.delete(k);\n' +
    '    }));\n' +
    '    await self.clients.claim();\n' +
    '  })());\n' +
    '});\n' +
    '\n' +
    'function put(req, res) {\n' +
    '  if (!res || !res.ok || res.status !== 200) return res;\n' +
    '  var copy = res.clone();\n' +
    '  caches.open(CACHE).then(function (c) { c.put(req, copy); });\n' +
    '  return res;\n' +
    '}\n' +
    '\n' +
    'self.addEventListener("fetch", function (e) {\n' +
    '  var req = e.request;\n' +
    '  if (req.method !== "GET") return;\n' +
    '  var url = new URL(req.url);\n' +
    '  if (url.origin !== self.location.origin) return;\n' +
    '\n' +
    '  /* 文档：先网络，断网才吃缓存，最后落到内联的离线页 */\n' +
    '  if (req.mode === "navigate") {\n' +
    '    e.respondWith((async function () {\n' +
    '      try {\n' +
    '        return put(req, await fetch(req));\n' +
    '      } catch (err) {\n' +
    '        var hit = await caches.match(req);\n' +
    '        if (hit) return hit;\n' +
    '        var home = await caches.match(self.registration.scope);\n' +
    '        if (home) return home;\n' +
    '        return new Response(OFFLINE, { headers: { "Content-Type": "text/html; charset=utf-8" } });\n' +
    '      }\n' +
    '    })());\n' +
    '    return;\n' +
    '  }\n' +
    '\n' +
    '  /* 静态资源：先缓存，后台顺手刷新（URL 带内容哈希，不存在串版本） */\n' +
    '  if (/\\.(?:css|js|mjs|woff2?|ttf|otf|png|jpe?g|webp|avif|gif|svg|ico)$/i.test(url.pathname)) {\n' +
    '    e.respondWith((async function () {\n' +
    '      var c = await caches.open(CACHE);\n' +
    '      var hit = await c.match(req);\n' +
    '      var net = fetch(req).then(function (res) {\n' +
    '        if (res && res.ok) c.put(req, res.clone());\n' +
    '        return res;\n' +
    '      }).catch(function () { return null; });\n' +
    '      if (hit) return hit;\n' +
    '      var res = await net;\n' +
    '      return res || Response.error();\n' +
    '    })());\n' +
    '  }\n' +
    '});\n';
}

function pwaRoutes(hexo) {
  const cfg = resolveConfig(hexo);
  if (!cfg) return [];

  const routes = [];

  /* 图标：优先用配置里的自定义图标，否则构建期画 */
  const iconNames = [];
  if (!cfg.iconOverride) {
    const spec = [
      { size: 192, maskable: false },
      { size: 512, maskable: false },
      { size: 512, maskable: true }
    ];
    spec.forEach(function (s) {
      const buf = iconBuffer(hexo, s.size, s.maskable);
      if (!buf) return;
      const name = 'icons/icon-' + s.size + (s.maskable ? '-maskable' : '') + '.png';
      iconNames.push({ path: name, size: s.size, maskable: s.maskable });
      routes.push({ path: name, data: buf });
    });

    /* apple-touch-icon 要 180 且不能有透明圆角（iOS 会自己切），
       所以单独画一张 maskable 风格的 180 */
    const apple = iconBuffer(hexo, 180, true);
    if (apple) routes.push({ path: 'icons/apple-touch-icon.png', data: apple });
  }

  routes.push({
    path: 'manifest.json',
    data: JSON.stringify(manifestOf(cfg, iconNames), null, 2)
  });

  if (cfg.sw) {
    const version = String(Date.now());
    const precache = iconNames.map(function (n) { return cfg.root + n.path; });
    routes.push({ path: 'sw.js', data: swSource(cfg, version, precache) });
  }

  return routes;
}

module.exports = function registerPwa(hexo) {
  hexo.extend.generator.register('mint_pwa', function () {
    return pwaRoutes(hexo);
  });
};
