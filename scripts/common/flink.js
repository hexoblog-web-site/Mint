'use strict';

/* 友链数据归一化 —— 纯函数层，只吐数据，不产出任何 HTML / 类名 / 内联样式。
 *
 * 数据契约以 Butterfly 5.7.2 layout/includes/page/flink.pug 为准：
 *   groups[]  { class_name, class_desc, flink_style, link_list[] }
 *   item      { name, link, avatar, descr }
 * 同时兼容本站 source/_data/link.yml 里实际存在的 AnZhiYu 扩展字段：
 *   group   { flink_style: flexcard | anzhiyu | telescopic, hundredSuffix, lost_contact }
 *   item    { siteshot, color: vip | speed | <任意色值>, tag, recommend }
 * 以及 mint 自己早先的 theme.links.groups（{ name, items: [{ name, url, desc, avatar }] }）。
 *
 * 与 Butterfly 有意不同的三处（BF 的实现有缺陷，不照抄）：
 *   1) BF 的 random 用 lists.sort(() => Math.random() - 0.5)，比较函数不稳定，
 *      洗牌结果有偏、且不同 V8 版本可能直接抛「排序比较不一致」；这里用 Fisher-Yates。
 *   2) BF 前端分支的锚点是 str.replace(/[\p{P}\p{S}]/gu, '-')，连打标点会得到 "a---b"；
 *      这里折叠连续横线并去掉首尾。
 *   3) BF 不校验条目，缺 link 的空行会渲染出一个点了没反应的卡片；这里直接丢掉。
 */

function toStr(v) {
  return v === null || v === undefined ? '' : String(v);
}

/* 组标题锚点：中文保留，标点 / 符号 / 空白换 '-'，连续横线折叠。
 * 注意 \p{P} 不含空格（空格属 \p{Z}），BF 的 replace(/[\p{P}\p{S}]/gu,'-') 会留下
 * 带空格的 id（"A B"），URL 里不好用，这里一并吃掉。 */
function flinkAnchor(name) {
  const s = toStr(name).replace(/[\p{P}\p{S}\s]+/gu, '-').replace(/^-+|-+$/g, '');
  return s || '';
}

/* 稳定洗牌：Fisher-Yates，就地修改副本 */
function shuffle(list) {
  const arr = list.slice();
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const tmp = arr[i]; arr[i] = arr[j]; arr[j] = tmp;
  }
  return arr;
}

/* 头像尺寸后缀（AnZhiYu 的 hundredSuffix，如 "?x-oss-process=..." / "!100"）。
 * 只拼在远程地址上：本地 /uploads 路径拼后缀会 404。 */
function withSuffix(url, suffix) {
  const s = toStr(url);
  if (!s || !suffix) return s;
  if (!/^(?:https?:)?\/\//i.test(s)) return s;
  return s + suffix;
}

/* 徽章：AnZhiYu 的 color 同时承担「徽章类型」与「自定义色值」两种语义 ——
 * vip / speed 是预设样式，其余值（含 #fff、red）当作背景色 */
function tagOf(item) {
  const text = toStr(item.tag).trim();
  if (text) {
    const color = toStr(item.color).trim();
    if (color === 'vip') return { text, kind: 'vip', color: '' };
    if (color === 'speed') return { text, kind: 'speed', color: '' };
    if (color) return { text, kind: 'custom', color };
    return { text, kind: 'plain', color: '' };
  }
  if (item.recommend) return { text: '推荐', kind: 'plain', color: '' };
  return null;
}

function normalizeItem(raw, groupSuffix) {
  if (!raw || typeof raw !== 'object') return null;
  const url = toStr(raw.link || raw.url).trim();
  const name = toStr(raw.name).trim();
  if (!url || !name) return null;
  return {
    name,
    url,
    avatar: withSuffix(raw.avatar, groupSuffix),
    descr: toStr(raw.descr || raw.desc).trim(),
    siteshot: withSuffix(raw.siteshot, groupSuffix),
    tag: tagOf(raw),
    lostContact: !!raw.lost_contact || !!raw.lostContact,
  };
}

/* 版式：flexcard = 16:9 截图卡；其余（anzhiyu / telescopic / 空）走横条卡。
 * telescopic 在 AnZhiYu 里是「大截图 + 头像 + 文案」的第三种排版，这里归到截图卡。 */
function normalizeStyle(raw) {
  const s = toStr(raw).trim();
  if (s === 'flexcard' || s === 'telescopic') return 'card';
  return 'list';
}

function normalizeGroup(raw, index, options) {
  if (!raw || typeof raw !== 'object') return null;
  const o = options || {};
  const name = toStr(raw.class_name || raw.name).trim();
  const desc = toStr(raw.class_desc || raw.desc).trim();
  const suffix = toStr(raw.hundredSuffix || raw.hundred_suffix);
  const rawList = Array.isArray(raw.link_list) ? raw.link_list
    : Array.isArray(raw.items) ? raw.items
      : Array.isArray(raw.links) ? raw.links
        : [];

  let items = rawList.map(it => normalizeItem(it, suffix)).filter(Boolean);
  if (o.random) items = shuffle(items);
  if (!items.length) return null;

  // 无组名时给兜底锚点：base 不带 'flink-' 前缀，否则会拼成 flink-flink-group-1
  const base = flinkAnchor(name) || ('group-' + (index + 1));
  return {
    name,
    desc,
    anchor: 'flink-' + base,
    style: normalizeStyle(raw.flink_style || raw.style),
    lostContact: !!raw.lost_contact,
    count: items.length,
    items,
  };
}

/* 主入口：任意来源 → 统一 groups[]
 * 支持三种输入形态：
 *   A. BF 原生数组：[{ class_name, link_list }]
 *   B. AnZhiYu 单组对象：{ link_list: [...] }（source/flink_count.json 就是这种）
 *   C. 已经带 name 的单组对象：{ name, link_list }
 */
function normalizeGroups(input, options) {
  if (!input) return [];
  let list;
  if (Array.isArray(input)) list = input;
  else if (typeof input === 'object') {
    if (Array.isArray(input.link_list) || Array.isArray(input.items)) list = [input];
    else if (input.groups && Array.isArray(input.groups)) list = input.groups;
    else return [];
  } else return [];

  return list
    .map((g, i) => normalizeGroup(g, i, options))
    .filter(Boolean);
}

module.exports = {
  flinkAnchor,
  shuffle,
  normalizeGroups,
  normalizeGroup,
  normalizeItem,
  tagOf,
};
