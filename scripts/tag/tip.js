'use strict';

/* ============================================================
 * {% tip %} 单行提示条
 *
 *   {% tip info %}正文{% endtip %}
 *   {% tip warning %}正文{% endtip %}
 *   {% tip %}不给参数就是 default{% endtip %}
 *
 * 视觉照搬 AnZhiYu 的 tip.styl：实色渐变底 + 白字 + 左上角一枚浮出边角的
 * 圆形图标徽章（-12px 偏移，2.5px 描边把它和背景切干净）。这一版比 note
 * 重得多、也比 note 醒目，适合放「一句话的结论」。
 *
 * 12 种语气与 AnZhiYu 一一对应：default / info / success / warning /
 * error / bolt / ban / home / sync / cogs / key / bell。
 * 唯一的替换：AnZhiYu 用自定义字体 anzhiyufont 的码点画图标，
 * 这里换成 remixicon 的类名，图标语义保持一致。
 * ============================================================ */

const makeTagRenderer = require('../common/tag-render');
const { escapeHTML } = require('hexo-util');

const ICONS = {
  default: 'ri-sticky-note-line',
  info: 'ri-information-line',
  success: 'ri-checkbox-circle-line',
  warning: 'ri-error-warning-line',
  error: 'ri-close-circle-line',
  bolt: 'ri-flashlight-line',
  ban: 'ri-forbid-line',
  home: 'ri-home-4-line',
  sync: 'ri-refresh-line',
  cogs: 'ri-settings-3-line',
  key: 'ri-key-line',
  bell: 'ri-notification-3-line'
};

/* 兼容写法：老的 Butterfly / 我的旧文档里用过这些名字 */
const ALIAS = {
  primary: 'info',
  danger: 'error',
  red: 'error',
  green: 'success',
  yellow: 'warning',
  orange: 'warning',
  blue: 'info'
};

module.exports = function registerTip(hexo) {
  const renderMd = makeTagRenderer(hexo);

  hexo.extend.tag.register('tip', function (args, content) {
    const list = (args || []).map(function (s) {
      return String(s).replace(/^['"]+|['"]+$/g, '').trim();
    }).filter(Boolean);

    let type = '';
    let noIcon = false;
    for (let i = 0; i < list.length; i++) {
      const low = list[i].toLowerCase();
      if (low === 'no-icon' || low === 'noicon') { noIcon = true; continue; }
      if (!type && (ICONS[low] || ALIAS[low])) { type = ALIAS[low] || low; }
    }
    if (!type) type = 'default';

    const body = renderMd(content);
    if (!body) return '';

    const badge = noIcon ? '' :
      '<i class="mint-tip__badge ' + escapeHTML(ICONS[type]) + '" aria-hidden="true"></i>';

    return '<div class="tip tip--' + type + (noIcon ? ' tip--plain' : '') + '">' +
      badge + body + '</div>\n';
  }, { ends: true });
};
