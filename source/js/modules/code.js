'use strict';
/* ============================================================
 * code.js — 代码块标题栏 + 超长折叠（对标 blog.anheyu.com 的 md-editor 代码块）
 *
 * Hexo 的 highlight 结构是 figure.highlight > table > td.gutter + td.code，
 * 这里只在 figure 顶部注入一条标题栏：折叠箭头 + 大写语言名 + 复制按钮。
 * 表格结构一律不动（把 pre 包 div 会拆散单元格布局）。
 *
 * 两种折叠互不干扰：
 *   is-closed    点标题栏箭头 —— 整块收起，只留标题栏（手动、记住状态在 DOM 上）
 *   has-expand   行数超过 10 行 —— 默认只露前 10 行（空行也计入），
 *                底部盖一层渐变遮罩 + 「展开全部 N 行」按钮；
 *                点开后按钮变「收起代码」，可反复切换
 *
 * 复制：只取 .code pre 的文本，绝不带进行号。
 * ============================================================ */
 (function () {
  /* 超过这么多行就折叠（空行也算一行：Hexo 的 highlight 会给空行也输出一个
   * <span class="line"></span>，数 span 正好相等）。 */
  var LIMIT_LINES = 10;
  var LANG = {
    py: 'PYTHON', python: 'PYTHON', js: 'JAVASCRIPT', javascript: 'JAVASCRIPT',
    ts: 'TYPESCRIPT', typescript: 'TYPESCRIPT', jsx: 'JSX', tsx: 'TSX',
    sh: 'BASH', bash: 'BASH', shell: 'SHELL', zsh: 'SHELL',
    yml: 'YAML', yaml: 'YAML', md: 'MARKDOWN', markdown: 'MARKDOWN',
    plain: 'TEXT', plaintext: 'TEXT', text: 'TEXT', txt: 'TEXT',
    json: 'JSON', html: 'HTML', xml: 'XML', css: 'CSS', scss: 'SCSS',
    c: 'C', cpp: 'C++', cs: 'C#', java: 'JAVA', go: 'GO', rs: 'RUST',
    php: 'PHP', rb: 'RUBY', sql: 'SQL', diff: 'DIFF', ini: 'INI', toml: 'TOML'
  };

  function langOf(fig) {
    var m = (fig.className || '').match(/highlight\s+([A-Za-z0-9+#-]+)/);
    var raw = m ? m[1].toLowerCase() : 'code';
    return LANG[raw] || raw.toUpperCase();
  }

  function fallbackCopy(text, done) {
    var ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.cssText = 'position:fixed;top:-1000px;opacity:0';
    document.body.appendChild(ta);
    ta.select();
    try { document.execCommand('copy'); done(); } catch (e) { /* 静默失败 */ }
    document.body.removeChild(ta);
  }

  function build(fig) {
    var bar = document.createElement('div');
    bar.className = 'highlight-tools';

    var toggle = document.createElement('span');
    toggle.className = 'code-toggle';
    toggle.setAttribute('role', 'button');
    toggle.setAttribute('tabindex', '0');
    toggle.setAttribute('aria-label', '折叠代码');
    toggle.innerHTML = '<i class="ri-arrow-down-s-line"></i>';

    var lang = document.createElement('span');
    lang.className = 'code-lang';
    lang.textContent = langOf(fig);

    var copy = document.createElement('button');
    copy.type = 'button';
    copy.className = 'copy-button';
    copy.setAttribute('aria-label', '复制代码');
    copy.innerHTML = '<i class="ri-file-copy-line"></i>';

    bar.appendChild(toggle);
    bar.appendChild(lang);
    bar.appendChild(copy);
    fig.insertBefore(bar, fig.firstChild);

    function flip() {
      var closed = fig.classList.toggle('is-closed');
      toggle.setAttribute('aria-label', closed ? '展开代码' : '折叠代码');
    }
    toggle.addEventListener('click', flip);
    toggle.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); flip(); }
    });

    copy.addEventListener('click', function () {
      var pre = fig.querySelector('.code pre') || fig.querySelector('pre');
      var text = pre ? pre.textContent.replace(/\n$/, '') : '';
      if (!text) return;
      var ok = function () {
        copy.classList.add('is-done');
        copy.innerHTML = '<i class="ri-check-line"></i>';
        setTimeout(function () {
          copy.classList.remove('is-done');
          copy.innerHTML = '<i class="ri-file-copy-line"></i>';
        }, 1600);
      };
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(ok, function () { fallbackCopy(text, ok); });
      } else {
        fallbackCopy(text, ok);
      }
    });
  }

  /* ---------- 超长折叠 ----------
   * 判定按行数，不按像素高度：不同字体/字号下行高会有 1~2px 出入，
   * 用高度阈值会出现「本该 10 行却露了 9 行半」。
   *
   * 行数不能数 textContent 的换行 —— Hexo highlight 用 <br> 分行，
   * textContent 里没有 \n，数出来永远是 1 行。改数 .gutter 里的行号 span。
   *
   * 裁切高度也是量出来的：取第 10 行（含空行）的底边相对 figure 顶部的距离，
   * 写进 --code-fold-h，CSS 用它 + 遮罩高度算 max-height。这样换字号、
   * 换字体都不会错位。字体没就绪时行高偏小，所以 init 后再在
   * document.fonts.ready 里补算一次。 */
  function measureFold(fig) {
    var gutterLines = fig.querySelectorAll('.gutter .line');
    var codeLines = fig.querySelectorAll('.code .line');
    var lines = gutterLines.length || codeLines.length;
    if (lines <= LIMIT_LINES) return 0;

    var tenth = codeLines[LIMIT_LINES - 1] || gutterLines[LIMIT_LINES - 1];
    if (!tenth) return 0;
    var offset = tenth.getBoundingClientRect().bottom - fig.getBoundingClientRect().top;
    // 只算到第 10 行的底边；遮罩那 72px 由 CSS 再加（--code-fade-h），
    // 这样渐变完全落在第 10 行之下，前 10 行一个字都不会被雾化。
    fig.style.setProperty('--code-fold-h', Math.ceil(offset) + 'px');
    return lines;
  }

  function buildExpand(fig) {
    var table = fig.querySelector('table');
    if (!table || !table.offsetHeight) return;

    var lines = measureFold(fig);
    if (!lines) return;
    if (fig.querySelector('.code-expand-btn')) return;   // 已建过，上面只更新了高度

    var btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'code-expand-btn';
    btn.setAttribute('aria-expanded', 'false');

    function paint(open) {
      if (open) {
        btn.innerHTML = '<span class="code-expand-inner"><i class="ri-arrow-up-double-line"></i>收起代码</span>';
        btn.setAttribute('aria-label', '收起代码');
      } else {
        btn.innerHTML = '<span class="code-expand-inner"><i class="ri-arrow-down-double-line"></i>展开全部' +
          (lines ? ' ' + lines + ' 行' : '') + '</span>';
        btn.setAttribute('aria-label', '展开全部代码');
      }
    }
    paint(false);

    btn.addEventListener('click', function () {
      var open = fig.classList.toggle('expand-done');
      btn.setAttribute('aria-expanded', open ? 'true' : 'false');
      paint(open);
      // 收起时如果代码块顶部已经滚出视口，拉回标题栏，避免用户看到半截
      if (!open) {
        var top = fig.getBoundingClientRect().top;
        if (top < 0) fig.scrollIntoView({ block: 'start', behavior: 'smooth' });
      }
    });

    fig.classList.add('has-expand');
    fig.appendChild(btn);
  }

  function measureAll() {
    var figs = document.querySelectorAll('figure.highlight:not(.is-closed)');
    Array.prototype.forEach.call(figs, buildExpand);
  }

  function init() {
    var figs = document.querySelectorAll('figure.highlight');
    Array.prototype.forEach.call(figs, function (fig) {
      if (fig.querySelector('.highlight-tools')) return;
      build(fig);
    });
    measureAll();

    // 字体就绪后重量一次（可能从「未超限」变成「超限」）
    if (document.fonts && document.fonts.ready && document.fonts.ready.then) {
      document.fonts.ready.then(measureAll);
    }
    // 视口变宽/变窄会改行数（长行折行），重新判定
    var t;
    window.addEventListener('resize', function () {
      clearTimeout(t);
      t = setTimeout(measureAll, 200);
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
