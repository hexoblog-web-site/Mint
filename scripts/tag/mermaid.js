'use strict';

/* mermaid 标签 —— 流程图 / 时序图 / 甘特图
 *
 *   {% mermaid %}
 *   graph LR
 *     A[写 Markdown] --> B[hexo g] --> C[静态站]
 *   {% endmermaid %}
 *
 * 输出只有一段 <pre class="mermaid">，真正画图在前端：
 *   · 库（约 1MB）只有页面里出现 .mermaid 时才加载，其它页零成本；
 *   · 正文里存一份 data-src，切深浅色时用它重画，图不会停在旧主题的配色上。
 *
 * 为什么不预渲染成 SVG：mermaid 要跑浏览器排版才能算尺寸，构建期做这件事
 * 得引 puppeteer（几百 MB）。静态站里「用的时候再下载 1MB」更划算。
 */

function esc(s) {
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

module.exports = function registerMermaid(hexo) {
  hexo.extend.tag.register('mermaid', function (args, content) {
    const code = String(content || '').replace(/^\s*\n+|\n+\s*$/g, '');
    if (!code) return '';
    return '<div class="mint-diagram">' +
      '<pre class="mermaid" data-src="' + esc(code) + '">' + esc(code) + '</pre>' +
      '</div>\n';
  }, { ends: true });
};
