'use strict';

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

function registerAssetHelpers(hexo) {
  // 静态资源版本号：取主题 source 下文件内容的 md5 前 8 位。
  // head.ejs / scripts.ejs 用它给 CSS/JS 的 URL 加 ?v=，文件内容变了 URL 才变，
  // 既破了浏览器启发式缓存，又不牺牲未改动资源的长缓存。
  // 按路径记忆化：一个 helper 会被 400+ 页面各调用十几次，不能每次都读磁盘。
  const assetVersionCache = Object.create(null);
  hexo.extend.helper.register('mint_asset_v', function (rel) {
    const key = String(rel || '').replace(/^[\\/]+/, '');
    if (assetVersionCache[key]) return assetVersionCache[key];
    let v = '1';
    try {
      const file = path.join(hexo.theme_dir, 'source', key);
      v = crypto.createHash('md5').update(fs.readFileSync(file)).digest('hex').slice(0, 8);
    } catch (e) {
      // 文件不存在 / 路径异常时退回固定值，模板渲染不受影响
    }
    assetVersionCache[key] = v;
    return v;
  });
}

module.exports = registerAssetHelpers;
