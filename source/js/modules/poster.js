'use strict';
/* ============================================================
 * poster.js — 文章分享海报（Canvas 2D，零依赖）
 *
 * 版式参考 blog.vtheme.cn 的图文卡：配图 / 标题 / 摘要 / 站点标识 + 二维码，
 * 整张卡是白底，落在 Aurora 浅渐变上，读起来像一张杂志卡片。
 *
 * 为什么不再用「深色底 + 封面铺满」：
 *   本站封面多是 Manim 的黑底渲染帧，深图叠深底之后整张海报是一片黑，
 *   用户的原话是「啥也没有」。白卡能把黑底封面框出来，边界一目了然。
 *
 * 为什么自己画而不用 html2canvas：
 *   截图库体积 ~50KB，且依赖 DOM 内联样式还原，字体/阴影/渐变经常跑偏；
 *   海报是固定版式，按坐标画更准、更快、更可控。
 *
 * 二维码不走前端库：点阵在构建期由 scripts/helpers/qr.js 算好，
 * 以 base64 塞在 data-qr 里，这里只负责解码 + 落格。
 *
 * 画布：逻辑尺寸 750×1200，2 倍输出 1500×2400，微信里不糊。
 * 输出：转为 <img> 展示 —— canvas 在手机上不能长按保存，img 可以。
 * ============================================================ */
(function () {
  var stage = document.querySelector('[data-poster-stage]');
  var metaEl = document.querySelector('[data-poster-meta]');
  if (!stage || !metaEl) return;

  var canvas = stage.querySelector('.poster-canvas');
  var imgOut = stage.querySelector('[data-poster-img]');
  var loading = stage.querySelector('[data-poster-loading]');
  var saveBtn = document.querySelector('[data-poster-save]');

  var W = 750, H = 1200, DPR = 2;
  var FONT = '"PingFang SC", "Microsoft YaHei", "Hiragino Sans GB", system-ui, sans-serif';

  /* 版式骨架：卡片内缩 40px，正文左右再留 44px。
   * 图片 670×377 正好 16:9；页脚 176px 高（分隔线 + logo 行 + 二维码）。 */
  var CARD = { x: 40, y: 40, w: 670, h: 1120, r: 30 };
  var PAD = 44;
  var BX = CARD.x + PAD;              // 84
  var BW = CARD.w - PAD * 2;           // 582
  var IH = Math.round(CARD.w * 9 / 16); // 377
  var SEP_Y = CARD.y + CARD.h - 176;   // 984

  var INK = '#161A2E';        // 标题
  var INK_SUB = '#5E6685';    // 摘要
  var INK_MUTE = '#8B93B0';   // 日期 / 副标题
  var LINE = '#EBEDF6';

  var done = false;         // 已生成过就不再重画
  var busy = false;
  var dataUrl = '';

  /* ---------- 元数据 ---------- */
  function readMeta() {
    var d = metaEl.dataset;
    var cat = d.cat || '';
    // Hexo 给没分类的文章打 uncategorized，别把它当标签印在海报上
    if (/^(uncategorized|未分类)$/i.test(cat.trim())) cat = '';
    return {
      title: d.title || document.title,
      excerpt: d.excerpt || '',
      author: d.author || '',
      site: d.site || location.hostname,
      date: d.date || '',
      cat: cat,
      cover: d.cover || '',
      url: d.url || location.href,
      qr: d.qr || '',
      qrSize: parseInt(d.qrSize, 10) || 0
    };
  }

  /* ---------- 工具 ---------- */
  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  /* 只有上边两角是圆的 —— 配图下缘要平接正文 */
  function topRounded(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x, y + h);
    ctx.lineTo(x, y + r);
    ctx.arcTo(x, y, x + r, y, r);
    ctx.lineTo(x + w - r, y);
    ctx.arcTo(x + w, y, x + w, y + r, r);
    ctx.lineTo(x + w, y + h);
    ctx.closePath();
  }

  // 中文按字符断行，英文/数字按词断行（否则 URL、英文术语会被拦腰切开）
  function tokenize(text) {
    var out = [];
    var buf = '';
    for (var i = 0; i < text.length; i++) {
      var ch = text[i];
      if (ch.charCodeAt(0) > 0x2e80 || ch === ' ') {
        if (buf) { out.push(buf); buf = ''; }
        out.push(ch);
      } else {
        buf += ch;
      }
    }
    if (buf) out.push(buf);
    return out;
  }

  /* 中文避头尾：逐字断行很容易把「“」留在行尾、把「，”甩到行首，
   * 中文排版里这两件事都不允许。断完行再修一遍边界，代价可以忽略。 */
  var NO_START = '。，、；：？！）］｝〕〉》」』】”’·…％‰';
  var NO_END = '（［｛〔〈《「『【“‘';

  function balanceCJK(lines) {
    for (var i = 0; i < lines.length - 1; i++) {
      var a = lines[i];
      var b = lines[i + 1];
      if (!a || !b) continue;

      // 行尾是开引号 / 开括号 → 挪到下一行开头
      var last = a.charAt(a.length - 1);
      if (NO_END.indexOf(last) >= 0) {
        lines[i] = a.slice(0, -1);
        lines[i + 1] = last + b;
        a = lines[i];
        b = lines[i + 1];
      }
      // 下一行开头是收尾标点 → 收到本行末尾（允许轻微超宽，比甩单字好看）
      var first = b.charAt(0);
      if (NO_START.indexOf(first) >= 0) {
        lines[i] = a + first;
        lines[i + 1] = b.slice(1);
      }
    }
    return lines.filter(function (l) { return l.length; });
  }

  function wrapText(ctx, text, maxW) {
    var lines = [];
    var cur = '';
    tokenize(text).forEach(function (tk) {
      var test = cur + tk;
      if (ctx.measureText(test).width > maxW && cur) {
        lines.push(cur.replace(/\s+$/, ''));
        cur = tk === ' ' ? '' : tk;
      } else {
        cur = test;
      }
    });
    if (cur.trim()) lines.push(cur.replace(/\s+$/, ''));
    return balanceCJK(lines.length ? lines : ['']);
  }

  function ellipsis(ctx, line, maxW) {
    var s = line;
    while (s.length && ctx.measureText(s + '…').width > maxW) s = s.slice(0, -1);
    return s + '…';
  }

  // base64 → 每模块 1px 的离屏画布，再整体缩放，避免逐格 fillRect 留缝
  function qrBitmap(b64, size) {
    var bin = atob(b64);
    var c = document.createElement('canvas');
    c.width = size; c.height = size;
    var ctx = c.getContext('2d');
    var data = ctx.createImageData(size, size);
    for (var i = 0; i < size * size; i++) {
      var bit = (bin.charCodeAt(i >> 3) >> (7 - (i & 7))) & 1;
      var o = i * 4;
      var v = bit ? 20 : 255;     // 不用纯黑，和卡片墨色同一支
      data.data[o] = v;
      data.data[o + 1] = v;
      data.data[o + 2] = bit ? 46 : 255;
      data.data[o + 3] = 255;
    }
    ctx.putImageData(data, 0, 0);
    return c;
  }

  /* ---------- 背景：极浅的 Aurora 渐变 + 两团光晕 ---------- */
  function paintBackdrop(ctx) {
    var g = ctx.createLinearGradient(0, 0, W, H);
    g.addColorStop(0, '#F4F5FC');
    g.addColorStop(0.5, '#EFF1FA');
    g.addColorStop(1, '#F6F1F8');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);

    var glows = [
      [-40, -60, 620, '91,87,242', 0.16],
      [W + 60, H + 40, 620, '240,80,140', 0.13],
      [W * 0.5, H * 0.34, 520, '6,182,212', 0.07]
    ];
    glows.forEach(function (p) {
      var rg = ctx.createRadialGradient(p[0], p[1], 0, p[0], p[1], p[2]);
      rg.addColorStop(0, 'rgba(' + p[3] + ',' + p[4] + ')');
      rg.addColorStop(1, 'rgba(' + p[3] + ',0)');
      ctx.fillStyle = rg;
      ctx.fillRect(0, 0, W, H);
    });
  }

  /* ---------- 卡片壳 ---------- */
  function paintCard(ctx) {
    ctx.save();
    ctx.shadowColor = 'rgba(24, 28, 66, .16)';
    ctx.shadowBlur = 44;
    ctx.shadowOffsetY = 16;
    ctx.fillStyle = '#FFFFFF';
    roundRect(ctx, CARD.x, CARD.y, CARD.w, CARD.h, CARD.r);
    ctx.fill();
    ctx.restore();

    // 1px 内描边：白卡压在浅底上，没有这层边会「糊掉」
    roundRect(ctx, CARD.x + .5, CARD.y + .5, CARD.w - 1, CARD.h - 1, CARD.r);
    ctx.strokeStyle = 'rgba(28, 32, 74, .07)';
    ctx.lineWidth = 1;
    ctx.stroke();
  }

  /* ---------- 配图 ---------- */
  function paintHero(ctx, image, title) {
    var x = CARD.x, y = CARD.y, w = CARD.w, h = IH;

    ctx.save();
    topRounded(ctx, x, y, w, h, CARD.r);
    ctx.clip();

    if (image) {
      // object-fit: cover 的手动实现
      var ir = image.width / image.height;
      var cr = w / h;
      var sw, sh, sx, sy;
      if (ir > cr) {
        sh = image.height; sw = sh * cr;
        sx = (image.width - sw) / 2; sy = 0;
      } else {
        sw = image.width; sh = sw / cr;
        sx = 0; sy = (image.height - sh) / 2;
      }
      ctx.fillStyle = '#0E1128';
      ctx.fillRect(x, y, w, h);
      ctx.drawImage(image, sx, sy, sw, sh, x, y, w, h);
    } else {
      // 无封面：品牌渐变 + 标题首字水印，看起来是设计过的，不像漏了图
      var g = ctx.createLinearGradient(x, y, x + w, y + h);
      g.addColorStop(0, '#5B57F2');
      g.addColorStop(0.55, '#8B5CF6');
      g.addColorStop(1, '#F0508C');
      ctx.fillStyle = g;
      ctx.fillRect(x, y, w, h);

      var rg = ctx.createRadialGradient(x + w * .78, y + h * .18, 0, x + w * .78, y + h * .18, 420);
      rg.addColorStop(0, 'rgba(255,255,255,.42)');
      rg.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = rg;
      ctx.fillRect(x, y, w, h);

      var ch = (title || 'M').trim().charAt(0);
      ctx.font = '700 200px ' + FONT;
      ctx.fillStyle = 'rgba(255, 255, 255, .22)';
      ctx.textAlign = 'center';
      ctx.fillText(ch, x + w / 2, y + h / 2 + 72);
      ctx.textAlign = 'left';
    }

    // 图片底部压一层极淡的过渡，正文压上去时不会「硬切」
    var fade = ctx.createLinearGradient(0, y + h - 70, 0, y + h);
    fade.addColorStop(0, 'rgba(255,255,255,0)');
    fade.addColorStop(1, 'rgba(255,255,255,.10)');
    ctx.fillStyle = fade;
    ctx.fillRect(x, y + h - 70, w, 70);

    ctx.restore();
  }

  /* ---------- 正文 ---------- */
  function paintContent(ctx, m) {
    /* 1. 量标题：优先按大字号排，超过 2 行就降一档，最小 30px */
    var sizes = [42, 38, 34, 30];
    var chosen = null;
    for (var i = 0; i < sizes.length; i++) {
      ctx.font = '700 ' + sizes[i] + 'px ' + FONT;
      var ls = wrapText(ctx, m.title, BW);
      if (ls.length <= 2 || i === sizes.length - 1) {
        chosen = { size: sizes[i], lines: ls, lh: Math.round(sizes[i] * 1.34) };
        break;
      }
    }
    var tLines = chosen.lines.slice(0, 3);
    if (chosen.lines.length > 3) tLines[2] = ellipsis(ctx, tLines[2], BW);

    /* 2. 量摘要：24px / 行高 42，最多 5 行 */
    var exFont = 24, exLH = 42, exMax = 5;
    var exLines = [];
    if (m.excerpt) {
      ctx.font = '400 ' + exFont + 'px ' + FONT;
      exLines = wrapText(ctx, m.excerpt, BW);
      if (exLines.length > exMax) {
        exLines = exLines.slice(0, exMax);
        exLines[exMax - 1] = ellipsis(ctx, exLines[exMax - 1], BW);
      }
    }

    /* 3. 整块垂直居中于「配图下缘 → 分隔线」之间。
       标题两行 + 五行摘要也不挤；标题一行时不会在顶部留一个大洞。 */
    var META_H = 40, GAP_META = 30, GAP_TITLE = 24;
    var hasMeta = !!(m.cat || m.date);
    var blockH = (hasMeta ? META_H + GAP_META : 0)
      + tLines.length * chosen.lh
      + (exLines.length ? GAP_TITLE + exLines.length * exLH : 0);

    var top = CARD.y + IH + 34;
    var bottom = SEP_Y - 34;
    var y = top + Math.max(0, Math.round((bottom - top - blockH) / 2));

    /* 4. 元信息行：分类胶囊 + 日期 */
    if (hasMeta) {
      ctx.textAlign = 'left';
      var x = BX;
      if (m.cat) {
        ctx.font = '600 20px ' + FONT;
        var cw = Math.ceil(ctx.measureText(m.cat).width) + 36;
        ctx.fillStyle = '#EFEEFE';
        roundRect(ctx, x, y, cw, META_H, META_H / 2);
        ctx.fill();
        ctx.fillStyle = '#5B57F2';
        ctx.fillText(m.cat, x + 18, y + 27);
        x += cw + 16;
      }
      if (m.date) {
        ctx.font = '400 19px ' + FONT;
        ctx.fillStyle = INK_MUTE;
        ctx.fillText(m.date, x, y + 26);
      }
      y += META_H + GAP_META;
    }

    /* 5. 标题 */
    ctx.textAlign = 'left';
    ctx.font = '700 ' + chosen.size + 'px ' + FONT;
    ctx.fillStyle = INK;
    tLines.forEach(function (ln, idx) {
      ctx.fillText(ln, BX, y + Math.round(chosen.size * 1.02) + idx * chosen.lh);
    });
    y += tLines.length * chosen.lh;

    /* 6. 摘要 */
    if (exLines.length) {
      y += GAP_TITLE;
      ctx.font = '400 ' + exFont + 'px ' + FONT;
      ctx.fillStyle = INK_SUB;
      exLines.forEach(function (ln, idx) {
        ctx.fillText(ln, BX, y + Math.round(exFont * 1.02) + idx * exLH);
      });
    }

    paintFooter(ctx, m);
  }

  /* ---------- 页脚：站点标识 + 二维码 ---------- */
  function paintFooter(ctx, m) {
    ctx.fillStyle = LINE;
    ctx.fillRect(BX, SEP_Y, BW, 1);

    var qrSize = 148;
    var qrX = BX + BW - qrSize;
    var qrY = SEP_Y + Math.round((176 - qrSize) / 2);

    // 二维码（白底 + 极淡描边，确保任何背景下都能扫）
    ctx.fillStyle = '#FFFFFF';
    roundRect(ctx, qrX - 6, qrY - 6, qrSize + 12, qrSize + 12, 12);
    ctx.fill();
    ctx.strokeStyle = 'rgba(28, 32, 74, .08)';
    ctx.lineWidth = 1;
    ctx.stroke();

    if (m.qr && m.qrSize) {
      var bmp = qrBitmap(m.qr, m.qrSize);
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(bmp, qrX, qrY, qrSize, qrSize);
      ctx.imageSmoothingEnabled = true;
    }

    // 站点标识：品牌渐变方块 + 首字
    var mark = 60;
    var my = SEP_Y + Math.round((176 - mark) / 2);
    var g = ctx.createLinearGradient(BX, my, BX + mark, my + mark);
    g.addColorStop(0, '#5B57F2');
    g.addColorStop(0.6, '#8B5CF6');
    g.addColorStop(1, '#F0508C');
    ctx.fillStyle = g;
    roundRect(ctx, BX, my, mark, mark, 18);
    ctx.fill();

    ctx.textAlign = 'center';
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '700 30px ' + FONT;
    ctx.fillText((m.site || 'M').trim().charAt(0), BX + mark / 2, my + 40);
    ctx.textAlign = 'left';

    // 站点名 + 说明
    var tx = BX + mark + 18;
    var maxNameW = qrX - 16 - tx;
    ctx.fillStyle = INK;
    ctx.font = '700 25px ' + FONT;
    var name = m.site || '';
    if (ctx.measureText(name).width > maxNameW) {
      while (name.length && ctx.measureText(name + '…').width > maxNameW) name = name.slice(0, -1);
      name += '…';
    }
    ctx.fillText(name, tx, my + 25);

    ctx.fillStyle = INK_MUTE;
    ctx.font = '400 19px ' + FONT;
    ctx.fillText('扫码阅读全文', tx, my + 55);
  }

  /* ---------- 主流程 ---------- */
  function render() {
    if (busy) return;
    busy = true;
    if (loading) loading.hidden = false;

    var m = readMeta();
    canvas.width = W * DPR;
    canvas.height = H * DPR;
    var ctx = canvas.getContext('2d');

    var paint = function (image) {
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.scale(DPR, DPR);
      ctx.textBaseline = 'alphabetic';
      ctx.textAlign = 'left';
      paintBackdrop(ctx);
      paintCard(ctx);
      paintHero(ctx, image, m.title);
      paintContent(ctx, m);
    };

    var output = function (image) {
      paint(image);
      var url = '';
      try {
        url = canvas.toDataURL('image/png');
      } catch (e) {
        // 跨域封面会污染画布、toDataURL 抛 SecurityError：去掉封面重画一次
        url = '';
      }
      if (!url && image) {
        paint(null);
        try { url = canvas.toDataURL('image/png'); } catch (e2) { url = ''; }
      }
      dataUrl = url;
      if (url && imgOut) {
        imgOut.src = url;
        imgOut.hidden = false;
      }
      if (loading) loading.hidden = true;
      busy = false;
      done = true;
    };

    if (!m.cover) { output(null); return; }

    var im = new Image();
    var sameOrigin = /^(data:|blob:|\/)/i.test(m.cover) ||
      (location.origin && m.cover.indexOf(location.origin) === 0);
    if (!sameOrigin) im.crossOrigin = 'anonymous';
    im.onload = function () { output(im); };
    im.onerror = function () { output(null); };
    im.src = m.cover;
  }

  function ensure() {
    if (done || busy) return;
    // 字体就绪后再量文字宽度，否则行数会算错（等宽/中文字重差异）
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(render, render);
    } else {
      render();
    }
  }

  /* ---------- 保存 ---------- */
  function save() {
    if (!dataUrl) return;
    var name = (readMeta().title || 'poster').replace(/[\\/:*?"<>|\s]+/g, '-').slice(0, 40);
    var a = document.createElement('a');
    a.href = dataUrl;
    a.download = name + '.png';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  }

  /* ---------- 事件 ----------
   * 海报直接铺在分享弹窗里，没有「点缩微封面 → 再开大图」这一步。
   * 绘制时机由 dialog.js 抛出的 mint:share-open 触发，两个模块不互相 require。 */
  document.addEventListener('mint:share-open', ensure);
  if (saveBtn) saveBtn.addEventListener('click', save);

  // 直接带 #share 进来（从外部链接跳转）时也要出图
  if (location.hash === '#share') {
    if (window.MintModal) window.MintModal.open('share');
    ensure();
  }
})();
