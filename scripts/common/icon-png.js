'use strict';

/* ============================================================
 * icon-png.js — 构建期生成 PWA 图标（纯 JS 光栅化，无图像库依赖）
 *
 * 为什么要自己画：
 *   manifest 的 install 提示要求 192 / 512 的 PNG，而主题里只有 SVG。
 *   装 sharp 只为生成两张图标太重；这里用 pngjs（本站已有，且是
 *   jpeg-js / qrcode 的伴生依赖）直接写像素，构建期一次性生成。
 *
 * 画什么：
 *   底：logo-M.svg 的同一条三段渐变（#A78BFA → #5B57F2 → #06B6D4，斜向）；
 *   字：logo-M.svg 里那个 M 多边形，等比缩放进安全区，填白色。
 *   小尺寸下白字压渐变蓝绿比「彩字压浅底」清楚得多，这也是图标和
 *   网页 logo 该有的差异 —— 网页有 27px 空间写字，桌面图标只有 48px。
 *
 * 抗锯齿：4× 超采样 + 盒式降采样（预乘 alpha 平均），边缘不会毛刺。
 * ============================================================ */

const { PNG } = require('pngjs');

const SS = 4; // 超采样倍数

/* logo-M.svg 的多边形顶点（viewBox 2 4 20 18 内的坐标） */
const POLY = [
  [3, 21], [3, 5], [9, 5], [12, 12], [15, 5], [21, 5],
  [21, 21], [17, 21], [17, 11], [13.6, 17], [10.4, 17], [7, 11], [7, 21]
];

/* 多边形包围盒：x 3–21（宽 18），y 5–21（高 16） */
const BOX = { x0: 3, y0: 5, w: 18, h: 16, cx: 12, cy: 13 };

const STOPS = [
  [0, [167, 139, 250]],   // #A78BFA
  [0.48, [91, 87, 242]],  // #5B57F2
  [1, [6, 182, 212]]      // #06B6D4
];

function gradColor(t) {
  if (t <= 0) return STOPS[0][1];
  if (t >= 1) return STOPS[STOPS.length - 1][1];
  for (let i = 1; i < STOPS.length; i++) {
    const [p1, c1] = STOPS[i];
    const [p0, c0] = STOPS[i - 1];
    if (t <= p1) {
      const k = (t - p0) / (p1 - p0 || 1);
      return [
        Math.round(c0[0] + (c1[0] - c0[0]) * k),
        Math.round(c0[1] + (c1[1] - c0[1]) * k),
        Math.round(c0[2] + (c1[2] - c0[2]) * k)
      ];
    }
  }
  return STOPS[STOPS.length - 1][1];
}

function inRoundedRect(x, y, size, r) {
  if (x < 0 || y < 0 || x >= size || y >= size) return false;
  const cx = x < r ? r : (x > size - r ? size - r : x);
  const cy = y < r ? r : (y > size - r ? size - r : y);
  const dx = x - cx;
  const dy = y - cy;
  return dx * dx + dy * dy <= r * r;
}

/* 扫描线求交点：返回该行所有边交点的 x 坐标（已排序） */
function crossingsAt(y, pts) {
  const xs = [];
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i];
    const b = pts[(i + 1) % pts.length];
    if ((a[1] <= y && b[1] > y) || (b[1] <= y && a[1] > y)) {
      const t = (y - a[1]) / (b[1] - a[1]);
      xs.push(a[0] + (b[0] - a[0]) * t);
    }
  }
  xs.sort((m, n) => m - n);
  return xs;
}

/**
 * @param {number} size  输出边长（px）
 * @param {object} opt   { maskable: boolean }
 * @returns {{width:number,height:number,data:Buffer}}
 */
function renderIcon(size, opt) {
  const maskable = !!(opt && opt.maskable);
  const S = size * SS;
  const buf = Buffer.alloc(S * S * 4); // RGBA 超采样画布

  /* --- 1. 底 --- */
  const radius = maskable ? 0 : Math.round(S * 0.225);
  for (let y = 0; y < S; y++) {
    for (let x = 0; x < S; x++) {
      if (!maskable && !inRoundedRect(x + 0.5, y + 0.5, S, radius)) continue;
      const t = ((x / S) + (y / S)) / 2;
      const c = gradColor(t);
      const i = (y * S + x) * 4;
      buf[i] = c[0];
      buf[i + 1] = c[1];
      buf[i + 2] = c[2];
      buf[i + 3] = 255;
    }
  }

  /* --- 2. M 字 --- */
  /* any：占 62% 边长；maskable：平台会裁成圆形，四边形内切于 80% 直径，
     边长上限是 0.8/√2 ≈ 0.566，取 0.5 留出余量 */
  const box = S * (maskable ? 0.5 : 0.62);
  const scale = box / BOX.w;
  const ox = S / 2 - BOX.cx * scale;
  const oy = S / 2 - BOX.cy * scale;

  const pts = POLY.map(([x, y]) => [x * scale + ox, y * scale + oy]);
  const minY = Math.max(0, Math.floor(BOX.y0 * scale + oy) - 1);
  const maxY = Math.min(S - 1, Math.ceil((BOX.y0 + BOX.h) * scale + oy) + 1);

  for (let y = minY; y <= maxY; y++) {
    const xs = crossingsAt(y + 0.5, pts);
    for (let k = 0; k + 1 < xs.length; k += 2) {
      const from = Math.max(0, Math.ceil(xs[k] - 0.5));
      const to = Math.min(S - 1, Math.floor(xs[k + 1] - 0.5));
      for (let x = from; x <= to; x++) {
        const i = (y * S + x) * 4;
        buf[i] = 255;
        buf[i + 1] = 255;
        buf[i + 2] = 255;
        buf[i + 3] = 255;
      }
    }
  }

  /* --- 3. 降采样（预乘 alpha 后平均，边缘才干净） --- */
  const out = Buffer.alloc(size * size * 4);
  const n = SS * SS;
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      let pr = 0, pg = 0, pb = 0, pa = 0;
      for (let dy = 0; dy < SS; dy++) {
        for (let dx = 0; dx < SS; dx++) {
          const i = (((y * SS + dy) * S) + (x * SS + dx)) * 4;
          const a = buf[i + 3];
          pr += buf[i] * a;
          pg += buf[i + 1] * a;
          pb += buf[i + 2] * a;
          pa += a;
        }
      }
      const o = (y * size + x) * 4;
      if (pa === 0) {
        out[o] = out[o + 1] = out[o + 2] = out[o + 3] = 0;
      } else {
        out[o] = Math.round(pr / pa);
        out[o + 1] = Math.round(pg / pa);
        out[o + 2] = Math.round(pb / pa);
        out[o + 3] = Math.round(pa / n);
      }
    }
  }

  return { width: size, height: size, data: out };
}

function iconPng(size, opt) {
  const img = renderIcon(size, opt);
  const png = new PNG({ width: img.width, height: img.height });
  img.data.copy(png.data);
  return PNG.sync.write(png, { colorType: 6, deflateLevel: 9 });
}

module.exports = { renderIcon, iconPng };
