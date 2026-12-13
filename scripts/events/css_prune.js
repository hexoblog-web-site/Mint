'use strict';

/* CSS 源文件不进产物
 *
 * Hexo 会把主题 source/ 原样拷进 public/，于是 source/css 下的分文件会在
 * public/css 里多出一整套副本（约 40 个文件 / 2.3MB），而页面只引用
 * core / post / about / fclite / message / style 这几个打包产物。
 * 部署靠 git 推整棵树，每版都白推这 2MB。
 *
 * 两道关（都必要）：
 *   1. before_generate：把这些 .css 从 Asset 模型里摘掉，资源生成器不建路由
 *      —— 正常情况下它们根本不会被写出来。Warehouse 的 doc.remove() 是异步的，
 *      必须把 Promise 交回过滤器，否则生成器先读到资产。
 *   2. before_exit：落盘之后再过一遍 public/css，删掉仍然存在的源文件副本。
 *      theme.process() 重建 Asset 的时机受缓存影响，第 1 关偶尔会漏（headless
 *      一次生成里观察到过），这里兜底；hexo server 不退出，则跳过。
 *
 * 只处理 public/css 下的分文件，保留：
 *   - 顶层打包件（core/post/about/fclite/message/style）
 *   - vendor/fonts 下的字体（katex 的 url() 指向它，删了就 404）
 */

const fs = require('fs');
const path = require('path');

const KEEP_TOP = new Set([
  'core.css', 'post.css', 'about.css', 'fclite.css', 'message.css', 'style.css'
]);

/* 递归删掉 dir 下的 .css（顶层白名单除外），返回删除个数。 */
function sweep(dir, isTop) {
  let removed = 0;
  let entries;
  try {
    entries = fs.readdirSync(dir, { withFileTypes: true });
  } catch (e) {
    return 0;
  }
  for (const ent of entries) {
    const abs = path.join(dir, ent.name);
    if (ent.isDirectory()) {
      removed += sweep(abs, false);
      continue;
    }
    if (!ent.name.endsWith('.css')) continue;
    if (isTop && KEEP_TOP.has(ent.name)) continue;
    try {
      fs.unlinkSync(abs);
      removed += 1;
    } catch (e) { /* 文件被占用等情况忽略 */ }
  }
  return removed;
}

module.exports = function registerCssPrune(hexo) {
  hexo.extend.filter.register('before_generate', () => {
    const Asset = hexo.model('Asset');
    const ids = Asset.find({})
      .filter((doc) => {
        const id = String(doc._id || '').replace(/\\/g, '/');
        return id.includes('/source/css/') && /\.css$/i.test(id);
      })
      .map((doc) => doc._id);

    if (!ids.length) return;

    return Promise.all(ids.map((id) => {
      const doc = Asset.findById(id);
      return doc ? doc.remove() : null;
    }));
  }, 9);

  hexo.extend.filter.register('before_exit', () => {
    const cssDir = path.join(hexo.public_dir, 'css');
    if (!fs.existsSync(cssDir)) return;
    const n = sweep(cssDir, true);
    if (n) hexo.log.info('[mint] 清理 CSS 源文件副本：%d 个', n);
  }, 9);
};
