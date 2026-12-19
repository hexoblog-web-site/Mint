/* ============================================================
 * banner.js — 首页幻灯片（home-center-banner）
 *
 * 行为与原站一致：
 *   · 左右箭头切换 / 点指示点直接跳 / 自动轮播（间隔读 #home-center 的 data-interval）
 *   · 鼠标移入暂停，移出继续；切到后台标签页暂停
 *   · 切换时同步左下角标题与跳转链接（原站也是只换标题，不换整块）
 *   · 主题色从封面图自动提取：简化 MMCQ 量化出色板，自适应选出主色 + 辅色，
 *     收敛到柔和明快的一组配色；提取失败时保留模板里写的兜底色板
 * ============================================================ */
(function () {
  var root = document.getElementById('home-center');
  if (!root) return;

  var items = Array.prototype.slice.call(root.querySelectorAll('.home-center-banner-item'));
  if (!items.length) return;

  var dots = Array.prototype.slice.call(root.querySelectorAll('.home-center-indicator'));
  var titleLink = root.querySelector('.home-center-title > a');
  var tagEl = root.querySelector('.home-center-title-tag-text');
  var tint = document.getElementById('home_top_tint');
  var bannerStage = root.querySelector('.home-center-banner');
  var prevBtn = root.querySelector('.home-center-banner-arrow.prev');
  var nextBtn = root.querySelector('.home-center-banner-arrow.next');
  var authorCard = document.querySelector('.mint-sidebar .card-widget.card-info');

  // 侧栏作者卡渐变底色与顶部色带共用当前幻灯片主色（--ac-main 可过渡，见 author-card.css）
  function syncAuthorCard(color) {
    if (color && authorCard) authorCard.style.setProperty('--ac-main', color);
  }

  var interval = parseInt(root.getAttribute('data-interval') || '0', 10) || 0;
  var current = 0;
  var timer = null;
  var hovering = false;

  /* 封面取色：改进中位切分量化（MMCQ，Color Thief 同思路）
     1) 按 banner 实际显示比例裁剪采样，跳过透明 / 近白 / 近黑（大字与描边）
     2) 颜色空间最长轴反复切分出多个色块，每块平均色 + 感知评分排序
     3) 感知评分 = 面积^0.45 × 饱和度贴合度 × 亮度贴合度（Vibrant 思路）
     4) 权重最高作主色；其余色块按“色相距离 × 面积”挑辅色，太近就旋转色相
     5) 柔和化按封面明暗连续自适应；灰度封面保留灰调，不强行染色
     参数从 .home-center 的 data-* 读，对应主题配置 home_banner.color_extract */
  function clampNum(v, def, min, max) {
    var n = parseFloat(v);
    if (!isFinite(n)) n = def;
    return Math.min(Math.max(n, min), max);
  }
  var extractCfg = {
    enable: root.getAttribute('data-extract') !== 'false',
    maxColors: Math.round(clampNum(root.getAttribute('data-max-colors'), 6, 2, 12)),
    minSat: clampNum(root.getAttribute('data-min-sat'), 0.26, 0, 1),
    maxSat: clampNum(root.getAttribute('data-max-sat'), 0.46, 0, 1)
  };
  if (extractCfg.maxSat < extractCfg.minSat) {
    var swapSat = extractCfg.minSat;
    extractCfg.minSat = extractCfg.maxSat;
    extractCfg.maxSat = swapSat;
  }

  function rgbToHsl(r, g, b) {
    r /= 255; g /= 255; b /= 255;
    var max = Math.max(r, g, b), min = Math.min(r, g, b), h = 0, s = 0;
    var l = (max + min) / 2;
    if (max !== min) {
      var d = max - min;
      s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
      if (max === r) h = (g - b) / d + (g < b ? 6 : 0);
      else if (max === g) h = (b - r) / d + 2;
      else h = (r - g) / d + 4;
      h /= 6;
    }
    return [h, s, l];
  }

  function hslToHex(h, s, l) {
    function f(n) {
      var k = (n + h * 12) % 12;
      var a = s * Math.min(l, 1 - l);
      return Math.round(255 * (l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1))));
    }
    return '#' + [f(0), f(8), f(4)].map(function (v) {
      return ('0' + v.toString(16)).slice(-2);
    }).join('').toUpperCase();
  }

  // 复用同一个离屏 canvas：5 张封面连续提色时少建 5 个节点
  var sampleCanvas = document.createElement('canvas');
  var sampleCtx = sampleCanvas.getContext('2d', { willReadFrequently: true });

  function samplePixels(img, ratio) {
    if (!sampleCtx) return null;
    var size = 60;
    sampleCanvas.width = sampleCanvas.height = size;
    var w = img.naturalWidth || img.width, h = img.naturalHeight || img.height;
    if (!w || !h) return null;
    // 与 object-fit:cover 一致：按 banner 当前宽高比裁中间那条，而不是正方形
    ratio = ratio > 0.5 ? ratio : 3;
    var sx = 0, sy = 0, sw = w, sh = h;
    if (w / h > ratio) {
      sw = Math.round(h * ratio);
      sx = Math.round((w - sw) / 2);
    } else {
      sh = Math.round(w / ratio);
      sy = Math.round((h - sh) / 2);
    }
    sampleCtx.clearRect(0, 0, size, size);
    sampleCtx.drawImage(img, sx, sy, sw, sh, 0, 0, size, size);
    var data = sampleCtx.getImageData(0, 0, size, size).data;

    function collect(lo, hi) {
      var pixels = [], sumL = 0, sumS = 0;
      for (var i = 0; i < data.length; i += 4) {
        if (data[i + 3] < 128) continue;
        var r = data[i], g = data[i + 1], b = data[i + 2];
        if (Math.max(r, g, b) > hi || Math.min(r, g, b) < lo) continue;
        var hsl = rgbToHsl(r, g, b);
        sumL += hsl[2]; sumS += hsl[1];
        pixels.push([r, g, b]);
      }
      return pixels.length
        ? { pixels: pixels, avgL: sumL / pixels.length, avgS: sumS / pixels.length }
        : null;
    }

    // 常规阈值排除大字与描边；白底/黑底封面有效像素太少时放宽阈值再看
    var sample = collect(12, 248);
    if (!sample || sample.pixels.length < 60) {
      var loose = collect(2, 254);
      if (loose && (!sample || loose.pixels.length > sample.pixels.length)) sample = loose;
    }
    return sample;
  }

  function colorRange(colors) {
    var mn = [255, 255, 255], mx = [0, 0, 0];
    colors.forEach(function (c) {
      for (var k = 0; k < 3; k++) {
        if (c[k] < mn[k]) mn[k] = c[k];
        if (c[k] > mx[k]) mx[k] = c[k];
      }
    });
    return [mx[0] - mn[0], mx[1] - mn[1], mx[2] - mn[2]];
  }

  function medianCut(pixels, maxColors) {
    var boxes = [{ colors: pixels }];
    while (boxes.length < maxColors) {
      var idx = -1, best = -1, range = null;
      for (var i = 0; i < boxes.length; i++) {
        if (boxes[i].colors.length < 2) continue;
        var r = colorRange(boxes[i].colors);
        var score = Math.max(r[0], 1) * Math.max(r[1], 1) * Math.max(r[2], 1) * boxes[i].colors.length;
        if (score > best) { best = score; idx = i; range = r; }
      }
      if (idx < 0) break;
      var axis = range[0] >= range[1] && range[0] >= range[2] ? 0 : (range[1] >= range[2] ? 1 : 2);
      var sorted = boxes[idx].colors.slice().sort(function (a, b) { return a[axis] - b[axis]; });
      var mid = Math.floor(sorted.length / 2);
      boxes.splice(idx, 1,
        { colors: sorted.slice(0, mid) },
        { colors: sorted.slice(mid) }
      );
    }
    return boxes.map(function (box) {
      var r = 0, g = 0, b = 0;
      box.colors.forEach(function (c) { r += c[0]; g += c[1]; b += c[2]; });
      var n = box.colors.length;
      var hsl = rgbToHsl(r / n, g / n, b / n);
      // Vibrant 式感知评分（借鉴 node-vibrant / Material Palette）：
      // 面积开方压平，再乘饱和度与亮度的“贴合度”，避开死灰和刺眼色。
      var population = Math.pow(n, 0.45);
      var satFit = 1 - Math.min(Math.abs(hsl[1] - 0.55) / 0.55, 1);
      var lumFit = 1 - Math.min(Math.abs(hsl[2] - 0.5) / 0.5, 1);
      return {
        hsl: hsl,
        population: n,
        weight: population * (0.35 + 0.65 * satFit) * (0.3 + 0.7 * lumFit)
      };
    }).sort(function (a, b) { return b.weight - a.weight; });
  }

  function soften(hsl, avgL, avgS, isAccent) {
    // 封面本身几乎没有彩色（黑白/灰阶）时保留灰调，不强行染上一层色
    var colorful = avgS >= 0.10 && hsl[1] >= 0.06;
    if (!colorful) {
      var grayL = Math.min(Math.max((isAccent ? 0.60 : 0.54) + (hsl[2] - avgL) * 0.12, 0.46), 0.66);
      return hslToHex(hsl[0], 0, grayL);
    }
    var s = Math.min(Math.max(hsl[1], extractCfg.minSat), extractCfg.maxSat);
    // 连续亮度映射：越暗的封面主题色越亮，越亮的略压一档，白标题始终站得住
    var targetL = 0.555 + (0.42 - avgL) * 0.22;
    targetL = Math.min(Math.max(targetL, 0.48), 0.62);
    var l = targetL + (hsl[2] - avgL) * 0.18;
    l = Math.min(Math.max(l, 0.46), 0.66);
    if (isAccent) {
      s = Math.min(Math.max(s * 0.85, extractCfg.minSat), extractCfg.maxSat);
      l = Math.min(l + 0.08, 0.72);
    }
    return hslToHex(hsl[0], s, l);
  }

  function extractCoverColors(img, ratio) {
    if (!extractCfg.enable) return null;
    try {
      var sample = samplePixels(img, ratio);
      if (!sample) return null;
      var palette = medianCut(sample.pixels, extractCfg.maxColors);
      if (!palette.length) return null;
      var primary = palette[0];
      var accent = null, bestHue = 0, bestScore = -1;
      for (var i = 1; i < palette.length; i++) {
        var d = Math.abs(primary.hsl[0] - palette[i].hsl[0]);
        d = Math.min(d, 1 - d) * 2; // 环形色相距离 0..1
        var score = d * Math.pow(palette[i].population / primary.population, 0.25);
        if (score > bestScore) { bestScore = score; bestHue = d; accent = palette[i]; }
      }
      // 判断“太近”要看色相距离本身，不能拿加权分当阈值
      if (!accent || bestHue < 0.12) {
        accent = { hsl: [(primary.hsl[0] + 0.09) % 1, primary.hsl[1], primary.hsl[2]] };
      }
      return {
        main: soften(primary.hsl, sample.avgL, sample.avgS, false),
        accent: soften(accent.hsl, sample.avgL, sample.avgS, true)
      };
    } catch (e) {
      return null;
    }
  }

  function applyCoverColors() {
    items.forEach(function (item, i) {
      var img = item.querySelector('.home-center-cover-img.is-image img');
      if (!img) return;
      var apply = function () {
        if (img.dataset.error) return; // 破图已换成占位图，不再从占位图取色
        var ratio = item.clientWidth && item.clientHeight ? item.clientWidth / item.clientHeight : 3;
        var colors = extractCoverColors(img, ratio);
        if (!colors) return;
        var main = colors.main, accent = colors.accent;
        item.setAttribute('data-color', main);
        item.setAttribute('data-accent', accent);
        item.style.setProperty('--home-center-theme', main);
        item.style.setProperty('--home-center-theme-op', main + '23');
        item.style.setProperty('--home-center-theme-half', main + '80');
        item.style.setProperty('--home-center-theme-op-deep', main + 'dd');
        item.style.setProperty('--home-center-theme-2', accent);
        item.style.backgroundColor = main;
        if (i === current) {
          if (tint) tint.style.backgroundColor = main + '26';
          if (bannerStage) bannerStage.style.setProperty('--home-center-theme', main);
          if (bannerStage) bannerStage.style.setProperty('--home-center-theme-2', accent);
          syncAuthorCard(main);
        }
      };
      if (img.complete && img.naturalWidth) apply();
      else img.addEventListener('load', apply, { once: true });
    });
  }

  function go(next) {
    var total = items.length;
    next = ((next % total) + total) % total;
    if (next === current) return;

    items[current].classList.remove('active');
    dots.forEach(function (d) { d.classList.remove('active'); });
    current = next;
    items[current].classList.add('active');
    if (dots[current]) dots[current].classList.add('active');

    // 主题色联动：顶部色带 + 毛玻璃遮罩共用当前张颜色。
    // 遮罩写在 banner 舞台变量上而非每个 item，避免它跟 item 一起淡入淡出而慢半拍。
    var color = items[current].getAttribute('data-color') || '';
    var accent = items[current].getAttribute('data-accent') || '';
    if (color) {
      if (tint) tint.style.backgroundColor = color + '26';
      if (bannerStage) bannerStage.style.setProperty('--home-center-theme', color);
      if (bannerStage && accent) bannerStage.style.setProperty('--home-center-theme-2', accent);
      syncAuthorCard(color);
    }

    var title = items[current].getAttribute('data-title') || '';
    var link = items[current].getAttribute('data-link') || '#';
    if (titleLink) {
      titleLink.textContent = title;
      titleLink.setAttribute('title', title);
      titleLink.setAttribute('href', link);
    }
    // 分类模式下标签跟随当前文章所属分类
    var tag = items[current].getAttribute('data-tag') || '';
    if (tagEl && tag) tagEl.textContent = tag;
  }

  function stop() {
    if (timer) { clearInterval(timer); timer = null; }
  }

  function start() {
    stop();
    if (interval > 0 && items.length > 1 && !hovering && !document.hidden) {
      timer = setInterval(function () { go(current + 1); }, interval);
    }
  }

  if (prevBtn) prevBtn.addEventListener('click', function (e) { e.stopPropagation(); go(current - 1); start(); });
  if (nextBtn) nextBtn.addEventListener('click', function (e) { e.stopPropagation(); go(current + 1); start(); });

  dots.forEach(function (dot) {
    dot.addEventListener('click', function (e) {
      e.stopPropagation();
      go(parseInt(dot.getAttribute('data-index'), 10) || 0);
      start();
    });
    dot.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        go(parseInt(dot.getAttribute('data-index'), 10) || 0);
        start();
      }
    });
  });

  // 点整张幻灯片进文章（原站的 onclick 就是干这个的）
  items.forEach(function (item) {
    item.addEventListener('click', function (e) {
      if (e.target.closest('.home-center-banner-arrow, .home-center-indicator')) return;
      var link = item.getAttribute('data-link');
      if (link) location.href = link;
    });
  });

  root.addEventListener('mouseenter', function () { hovering = true; stop(); });
  root.addEventListener('mouseleave', function () { hovering = false; start(); });
  document.addEventListener('visibilitychange', function () {
    if (document.hidden) stop(); else start();
  });

  applyCoverColors();
  syncAuthorCard(items[current].getAttribute('data-color') || '');
  start();
})();
