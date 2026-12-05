'use strict';

/* note 标签 —— 提示块
 *
 * 语法：
 *   {% note [type] [icon] [title] %}
 *   正文（markdown，正常解析）
 *   {% endnote %}
 *
 *   type   default | primary | info | success | warning | danger
 *          兼容 Butterfly 的颜色写法：blue / green / yellow / red / orange …
 *   icon   Remix 类名（ri-xxx）；写 no-icon 关闭图标；省略则按 type 取默认图标
 *   title  标题文字，省略则只有正文
 *
 * 例：
 *   {% note warning ri-alarm-warning-line 注意 %}
 *   这段代码会修改全局状态。
 *   {% endnote %}
 *
 * 正文交给 common/tag-render 走一遍 Markdown —— 见那个文件的注释：
 * Hexo 是「先 Markdown 后标签」，标签正文默认不排版，必须自己补这一步。
 */

const escapeHTML = require('hexo-util').escapeHTML;
const makeTagRenderer = require('../common/tag-render');

const TYPES = ['default', 'primary', 'info', 'success', 'warning', 'danger'];

/* Butterfly 用的是颜色名，迁移过来的文章不必逐篇改标签 */
const ALIAS = {
  blue: 'info', cyan: 'info', sky: 'info', teal: 'info',
  green: 'success', lime: 'success',
  yellow: 'warning', orange: 'warning', amber: 'warning',
  red: 'danger', pink: 'danger', purple: 'primary', violet: 'primary',
  grey: 'default', gray: 'default', white: 'default'
};

/* 外观变体：AnZhiYu 的 note 有 flat / simple / modern 三种，语义与颜色独立。
 * simple = 1px 描边 + 5px 类别色左条（无底色）
 * modern = 无边框 + 一档灰底，标题与图标用类别色
 * flat   = 只有 5px 左条 + 极浅底（最轻的一种）
 * 它们不是颜色，所以不能像 blue→info 那样折叠掉。 */
const STYLES = ['simple', 'modern', 'flat'];

const ICONS = {
  default: 'ri-sticky-note-line',
  primary: 'ri-hand-heart-line',
  info: 'ri-information-line',
  success: 'ri-checkbox-circle-line',
  warning: 'ri-error-warning-line',
  danger: 'ri-close-circle-line'
};

function unquote(s) {
  return String(s == null ? '' : s).replace(/^['"]+|['"]+$/g, '').trim();
}

module.exports = function registerNote(hexo) {
  const renderMd = makeTagRenderer(hexo);

  const noteTag = function (args, content) {
    const list = (args || []).map(unquote).filter(Boolean);

    let type = '';
    let style = '';
    let icon = null;   // null = 还没决定；'' = 明确不要图标
    let title = '';

    list.forEach(function (arg) {
      const low = arg.toLowerCase();
      if (!style && STYLES.indexOf(low) !== -1) {
        style = low;
        return;
      }
      if (!type && (TYPES.indexOf(low) !== -1 || ALIAS[low])) {
        type = ALIAS[low] || low;
        return;
      }
      if (icon === null && (low === 'no-icon' || low === 'noicon' || /^ri-[a-z0-9-]+$/i.test(arg))) {
        icon = (low === 'no-icon' || low === 'noicon') ? '' : arg;
        return;
      }
      /* 剩下的按顺序当标题：标题里可能有空格，所以多段拼回去 */
      title = title ? title + ' ' + arg : arg;
    });

    if (!type) type = 'default';
    if (icon === null) icon = ICONS[type] || ICONS.default;

    const body = renderMd(content);
    if (!body) return '';

    const iconHtml = icon
      ? '<i class="mint-note__icon ' + escapeHTML(icon) + '" aria-hidden="true"></i>'
      : '';
    const titleHtml = title
      ? '<p class="mint-note__title">' + escapeHTML(title) + '</p>'
      : '';

    return '<div class="mint-note mint-note--' + type +
      (style ? ' mint-note--' + style : '') +
      (icon ? '' : ' mint-note--plain') + '">' +
      iconHtml +
      '<div class="mint-note__main">' + titleHtml +
      '<div class="mint-note__body">' + body + '</div>' +
      '</div></div>\n';
  };
  /* subnote 是 Butterfly / AnZhiYu 共有的别名，同一个实现挂两个名字 */
  hexo.extend.tag.register('note', noteTag, { ends: true });
  hexo.extend.tag.register('subnote', noteTag, { ends: true });
};
