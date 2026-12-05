'use strict';

/* 友链数据 · 模板接口层
 * 只做「取数 + 归一化」，渲染全部交给 layout/includes/widget/flink.ejs。
 *
 * 数据源优先级（对齐 Butterfly flink.pug 的 if/else 分支，再补一层 mint 旧配置兜底）：
 *   1. page.flink_url —— BF 在前端 fetch 这个 JSON；Mint 改成构建期读取，
 *      因为静态站没必要为此多一次请求 + 一次重排，也避免 JS 关闭时页面全空。
 *      只支持站内路径（相对 source/），远程地址请先落到本地。
 *   2. site.data.link  —— source/_data/link.yml，BF 的标准位置。
 *   3. theme.links.groups —— mint 早先自己的一套（{name, items:[{url,desc}]}），保留兼容。
 *
 * 用法：<%- include('includes/widget/flink') %>，模板内部调用 mint_flinks()。
 */

const fs = require('fs');
const path = require('path');
const { themeConfig } = require('../common/utils');
const { normalizeGroups } = require('../common/flink');

function siteData(hexo, env) {
  if (env.site && env.site.data) return env.site.data;
  if (typeof hexo.locals.get === 'function') return hexo.locals.get('data') || {};
  return {};
}

/* 从 source/ 读 JSON：page.flink_url 语义 */
function readJsonSource(hexo, url) {
  const raw = String(url).trim();
  if (!raw) return null;
  if (/^(?:https?:)?\/\//i.test(raw)) {
    hexo.log.warn('[mint] flink_url 只支持站内 JSON（构建期读取），已忽略远程地址：%s', raw);
    return null;
  }
  const rel = raw.replace(/^\/+/, '');
  const bases = [
    path.join(hexo.source_dir || '', rel),
    path.join(hexo.source_dir || '', '_data', rel),
    path.join(hexo.base_dir || '', rel),
  ];
  for (const file of bases) {
    try {
      if (fs.existsSync(file) && fs.statSync(file).isFile()) {
        return JSON.parse(fs.readFileSync(file, 'utf8'));
      }
    } catch (e) {
      hexo.log.warn('[mint] 友链 JSON 解析失败 %s：%s', file, e.message);
      return null;
    }
  }
  hexo.log.warn('[mint] 友链 JSON 未找到：%s（相对 source/ 解析）', raw);
  return null;
}

function registerFlinkHelper(hexo) {
  hexo.extend.helper.register('mint_flinks', function (options) {
    const o = options || {};
    const env = this || {};
    const cfg = themeConfig(hexo).links || {};
    const data = siteData(hexo, env);

    let source = null;
    if (o.url) source = readJsonSource(hexo, o.url);
    if (!source && data.link) source = data.link;
    if (!source && Array.isArray(cfg.groups)) source = cfg.groups;

    const random = o.random === undefined || o.random === null ? !!cfg.random : !!o.random;
    return normalizeGroups(source, { random });
  });
}

module.exports = registerFlinkHelper;
module.exports.readJsonSource = readJsonSource;
