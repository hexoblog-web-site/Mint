'use strict';
/* 从封面图提取主色。
 *
 * 两条解码路径：
 *   同步  jpeg-js / pngjs（纯 JS，任何 Node 都能跑，覆盖 jpg/png）
 *   异步  sharp（libvips，支持 webp / avif / gif / heic，也能直接吃 Buffer）
 * 构建前用异步路径把所有封面批量算一遍写进缓存（events/cover_colors.js），
 * 模板渲染时只查缓存；没预热的文章用同步路径兜底。
 *
 * 为什么不用「浏览器端 canvas 取色」：静态站每张卡都要等图下载完才能算，
 * 会先闪一帧原色再跳成主色，而且外链图有 CORS 限制。构建期做没有这个问题。 */

const fs = require('fs');
const path = require('path');

function decode(file) {
  const buf = fs.readFileSync(file);
  const ext = path.extname(file).toLowerCase();
  if (ext === '.png') {
    const { PNG } = require('pngjs');
    const png = PNG.sync.read(buf);
    return { data: png.data, width: png.width, height: png.height };
  }
  const jpeg = require('jpeg-js');
  const img = jpeg.decode(buf, { useTArray: true, maxMemoryUsageInMB: 512 });
  return { data: img.data, width: img.width, height: img.height };
}

/* 异步解码：输入可以是本地路径或 Buffer（外链图下载后传 Buffer）。
 * 先缩到 64px 再取原始像素 —— 取主色不需要原图分辨率，
 * 这一步就把 4000×3000 的相机原图压到 64×48，比同步路径快一个量级。 */
async function decodeAsync(input) {
  const sharp = require('sharp');
  const { data, info } = await sharp(input)
    .resize(64, 64, { fit: 'inside', withoutEnlargement: true })
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  return { data, width: info.width, height: info.height };
}

const srgbToLin = (c) => {
  const v = c / 255;
  return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
};
const relLum = (r, g, b) => 0.2126 * srgbToLin(r) + 0.7152 * srgbToLin(g) + 0.0722 * srgbToLin(b);
const contrastWhite = (r, g, b) => 1.05 / (relLum(r, g, b) + 0.05);

function rgbToHsl(r, g, b) {
  r /= 255; g /= 255; b /= 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b);
  const l = (max + min) / 2;
  let h = 0, s = 0;
  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    if (max === r) h = ((g - b) / d + (g < b ? 6 : 0)) / 6;
    else if (max === g) h = ((b - r) / d + 2) / 6;
    else h = ((r - g) / d + 4) / 6;
  }
  return [h, s, l];
}
function hslToRgb(h, s, l) {
  if (s === 0) { const v = Math.round(l * 255); return [v, v, v]; }
  const hue2rgb = (p, q, t) => {
    if (t < 0) t += 1;
    if (t > 1) t -= 1;
    if (t < 1 / 6) return p + (q - p) * 6 * t;
    if (t < 1 / 2) return q;
    if (t < 2 / 3) return p + (q - p) * (2 / 3 - t) * 6;
    return p;
  };
  const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
  const p = 2 * l - q;
  return [
    Math.round(hue2rgb(p, q, h + 1 / 3) * 255),
    Math.round(hue2rgb(p, q, h) * 255),
    Math.round(hue2rgb(p, q, h - 1 / 3) * 255),
  ];
}
const hex = (r, g, b) =>
  '#' + [r, g, b].map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');

/* 主色提取，四步：
 * 1) 每 4~5px 采样一次，大图也只处理几千个点
 * 2) 先用四条边估算「背景色」——封面图（尤其截图类）往往是满版底色 + 中间主体，
 *    不剔背景的话，一张米白底 + 彩色图形的图会取出米白，hover 变成一坨米色。
 *    与背景色的 RGB 距离 < 46 的像素视为背景，丢弃。
 * 3) 剩下像素里丢掉近黑 / 近白 / 极低饱和（灰度文字、阴影），
 *    再量化到每通道 5 级做直方图，按「面积 × 饱和度²」评分取最高桶。
 * 4) 该桶内像素求平均，比取单点更稳。
 * 兜底：剔背景后有效像素太少（>85% 被剔）或全是灰度 → 退回整图平均色。 */
function pickColor(img) {
  const { data, width, height } = img;
  const step = Math.max(1, Math.round(Math.min(width, height) / 150));
  const px = (x, y) => {
    const i = (y * width + x) * 4;
    return [data[i], data[i + 1], data[i + 2], data[i + 3]];
  };

  // --- 边缘背景色 ---
  let eR = 0, eG = 0, eB = 0, eN = 0;
  const bw = Math.max(2, Math.round(width * 0.06));
  const bh = Math.max(2, Math.round(height * 0.06));
  for (let x = 0; x < width; x += step) {
    for (const y of [0, 1, 2, height - 1, height - 2, height - 3]) {
      const p = px(x, y); if (p[3] < 128) continue; eR += p[0]; eG += p[1]; eB += p[2]; eN++;
    }
  }
  for (let y = 0; y < height; y += step) {
    for (const x of [0, 1, 2, width - 1, width - 2, width - 3]) {
      const p = px(x, y); if (p[3] < 128) continue; eR += p[0]; eG += p[1]; eB += p[2]; eN++;
    }
  }
  const edge = eN ? [eR / eN, eG / eN, eB / eN] : null;
  const EDGE_DIST = 46;

  const buckets = new Map();
  let allR = 0, allG = 0, allB = 0, allN = 0;
  let kept = 0, colored = 0;

  for (let y = 0; y < height; y += step) {
    for (let x = 0; x < width; x += step) {
      const [r, g, b, a] = px(x, y);
      if (a < 128) continue;
      allR += r; allG += g; allB += b; allN++;

      if (edge) {
        const d = Math.sqrt((r - edge[0]) ** 2 + (g - edge[1]) ** 2 + (b - edge[2]) ** 2);
        if (d < EDGE_DIST) continue;
      }
      kept++;

      const [, s, l] = rgbToHsl(r, g, b);
      if (l < 0.07 || l > 0.94) continue;
      if (s < 0.09) continue;
      colored++;

      const key = ((r >> 5) << 10) | ((g >> 5) << 5) | (b >> 5);
      let bk = buckets.get(key);
      if (!bk) { bk = { r: 0, g: 0, b: 0, n: 0, s: 0 }; buckets.set(key, bk); }
      bk.r += r; bk.g += g; bk.b += b; bk.n++; bk.s += s;
    }
  }

  // 只要还剩下彩色像素就用直方图结果 —— 不再拿「保留比例」当门槛：
  // 满版底色的封面（米白底 + 几个彩色图形）剔背景后只剩 10% 像素，
  // 一退回「全图平均」就又把背景色取回来了，hover 变成一坨米棕色。
  if (buckets.size && colored >= 8) {
    let best = null, bestScore = -1;
    for (const bk of buckets.values()) {
      const avgS = bk.s / bk.n;
      const score = Math.pow(bk.n, 0.72) * Math.pow(avgS, 1.1);
      if (score > bestScore) { bestScore = score; best = bk; }
    }
    return [Math.round(best.r / best.n), Math.round(best.g / best.n), Math.round(best.b / best.n)];
  }
  if (!allN) return null;
  return [Math.round(allR / allN), Math.round(allG / allN), Math.round(allB / allN)];
}

/* 把主色调成「可承载白字」的背景色：
 * 目标站直接 background: 主色 + 白字，浅封面（#dc6cac）上白字只有 3.4:1。
 * 这里保持色相，饱和度略提，只压亮度直到白字 ≥ 4.6:1，
 * 所以视觉上仍是「封面的颜色」，只是深了一档。 */
function readableBg(r, g, b) {
  let [h, s, l] = rgbToHsl(r, g, b);
  /* 近黑封面（黑白线稿、黑底文字图）取到的是像素噪声：
     #000100 的 l≈0、s=1，强拉饱和度会变成 #006600 纯绿。
     这类直接给中性深色，不再从噪声里造色相。 */
  if (l < 0.06) return [24, 26, 31];
  if (s < 0.22) s = 0.22;
  s = Math.min(1, s * 1.05);
  if (l < 0.20) l = 0.20;
  if (l > 0.70) l = 0.70;

  let out = hslToRgb(h, s, l);
  let guard = 0;
  while (contrastWhite(out[0], out[1], out[2]) < 4.6 && l > 0.04 && guard++ < 80) {
    l -= 0.012;
    out = hslToRgb(h, s, l);
  }
  return out;
}

function buildResult(picked) {
  const bg = readableBg(picked[0], picked[1], picked[2]);
  return {
    raw: hex(picked[0], picked[1], picked[2]),
    bg: hex(bg[0], bg[1], bg[2]),
    fg: '#FFFFFF',
    contrast: +contrastWhite(bg[0], bg[1], bg[2]).toFixed(2),
  };
}

/* 同步：只吃本地文件，只认 jpg/png。模板渲染时的兜底路径。 */
function mainColorOf(file) {
  const picked = pickColor(decode(file));
  return picked ? buildResult(picked) : null;
}

/* 异步：本地路径或 Buffer（webp/avif/gif 也行）。构建前批量预热走这条。 */
async function mainColorOfAsync(input) {
  const picked = pickColor(await decodeAsync(input));
  return picked ? buildResult(picked) : null;
}

/* 外链封面：下载成 Buffer 再交给 sharp。
 * 超时 / 非 2xx / 体积过大都直接放弃，让上层回落 main_color。 */
async function fetchImageBuffer(url, timeout = 8000) {
  if (typeof fetch !== 'function') return null;
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeout);
  try {
    const res = await fetch(url, {
      signal: ctrl.signal,
      redirect: 'follow',
      headers: { 'user-agent': 'Mozilla/5.0 (compatible; mint-cover-color/1.0)' },
    });
    if (!res.ok) return null;
    const len = Number(res.headers.get('content-length') || 0);
    if (len > 12 * 1024 * 1024) return null;
    const ab = await res.arrayBuffer();
    return ab.byteLength > 12 * 1024 * 1024 ? null : Buffer.from(ab);
  } catch (e) {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

module.exports = { mainColorOf, mainColorOfAsync, fetchImageBuffer, pickColor, readableBg, contrastWhite, hex };

if (require.main === module) {
  for (const f of process.argv.slice(2)) {
    const t = Date.now();
    const c = mainColorOf(f);
    console.log(path.basename(f).padEnd(22), JSON.stringify(c), `${Date.now() - t}ms`);
  }
}
