'use strict';

/* 配置分层合并（对齐 butterfly 的 scripts/events/init.js）
 *   第 1 层：scripts/common/default_config.js   内置兜底默认
 *   第 2 层：themes/mint/_config.yml            主题默认配置
 *   第 3 层：站点根目录 _config.mint.yml        只写要覆盖的字段，优先级最高
 *
 * 注意 Hexo 的坑：一旦站点根目录存在 _config.<theme>.yml，Hexo 会用它「整体替换」
 * hexo.theme.config，主题目录下的 _config.yml 就不再生效。butterfly 的做法是把整份
 * 主题配置复制到站点根目录。这里改成主动读回主题 yml 再做增量 deepMerge：
 * 站点级文件只写要改的几行即可，主题 yml 保持唯一的默认来源，升级主题也不会丢配置。
 *
 * 另外把 comments.use 规范化成数组（"Twikoo,Waline" → ['Twikoo','Waline']），
 * 并处理 Disqus / Disqusjs 互斥。
 */
const { deepMerge } = require('hexo-util');
const fs = require('fs');
const path = require('path');
const yaml = require('js-yaml');
const defaultConfig = require('../common/default_config');

const SITE_FILE = '_config.mint.yml';

function readYaml(hexo, file, label) {
  if (!fs.existsSync(file)) return {};
  try {
    return yaml.load(fs.readFileSync(file, 'utf8')) || {};
  } catch (err) {
    hexo.log.error('[mint] ' + label + ' 解析失败：' + err.message);
    return {};
  }
}

function normalizeUse(hexo, config) {
  const comments = config && config.comments;
  if (!comments) return;
  if (!comments.use) { comments.use = []; return; }

  let use = comments.use;
  if (!Array.isArray(use)) {
    use = typeof use === 'string' ? use.split(',') : [use];
  }
  use = use.map(function (item) {
    if (typeof item !== 'string') return item;
    return item.trim().toLowerCase().replace(/\b[a-z]/g, function (s) {
      return s.toUpperCase();
    });
  }).filter(Boolean);

  if (use.indexOf('Disqus') > -1 && use.indexOf('Disqusjs') > -1) {
    hexo.log.warn('[mint] Disqus 与 Disqusjs 冲突，只保留第一个');
    use = [use[0]];
  }
  comments.use = use;
}

function registerConfigLayers(hexo) {
  hexo.extend.filter.register('before_generate', function () {
    const themeDir = hexo.theme_dir ||
      path.join(hexo.base_dir, 'themes', String(hexo.config.theme || 'mint'));
    const themeYml = readYaml(hexo, path.join(themeDir, '_config.yml'), 'themes/mint/_config.yml');
    const siteFile = path.join(hexo.base_dir, SITE_FILE);
    const site = readYaml(hexo, siteFile, SITE_FILE);
    if (fs.existsSync(siteFile)) {
      hexo.log.info('[mint] 已加载站点级配置 ' + SITE_FILE);
    }

    // hexo-util 的 deepMerge 只接 (target, source) 两个参数，多传会被忽略；
    // 所以逐层两两合并，顺序在后的层覆盖在前的层。
    var merged = {};
    [defaultConfig, themeYml, hexo.theme.config || {}, site].forEach(function (layer) {
      merged = deepMerge(merged, layer || {});
    });
    hexo.theme.config = merged;
    normalizeUse(hexo, hexo.theme.config);
    var use = hexo.theme.config.comments.use || [];
    hexo.log.info('[mint] 评论系统：' + (use.length ? use.join(', ') : '未启用'));
  }, 1);
}

module.exports = registerConfigLayers;
