'use strict';

/* 正文图片构建期增强（P1）
 *
 * 只做两件不改写视觉的事：
 *   1. 给 <img> 补 loading / decoding：首张用 eager（LCP），其余 lazy。
 *   2. 本地图片读真实宽高写进 width/height；远程图只加懒加载属性，
 *      不在构建期发起网络请求（几百张外链会把 generate 拖到分钟级）。
 *
 * 为什么放构建期而不是前端 JS：
 *   前端补属性时图片可能已经开始下载，懒加载来不及；宽高更是必须在
 *   浏览器布局前就存在，否则 CLS 已经发生。
 *
 * 宽高解析只依赖 Node 内置 fs，不引 sharp / image-size —— 主题当前没有
 * 这两个依赖，为了两个数字引入原生模块不值得。支持 PNG/JPEG/GIF/WebP/SVG。
 */

const fs = require('fs');
const path = require('path');

const IMG_TAG = /<img\b[^>]*>/gi;
const ATTR = (name) => new RegExp('\\s' + name + '\\s*=', 'i');

/* ---------- 尺寸解析：只读文件头，不解码整张图 ---------- */

function pngSize(buf) {
  if (buf.length < 24 || buf.toString('ascii', 1, 4) !== 'PNG') return null;
  return { w: buf.readUInt32BE(16), h: buf.readUInt32BE(20) };
}

function gifSize(buf) {
  if (buf.length < 10 || buf.toString('ascii', 0, 3) !== 'GIF') return null;
  return { w: buf.readUInt16LE(6), h: buf.readUInt16LE(8) };
}

function jpegSize(buf) {
  if (buf.length < 4 || buf[0] !== 0xff || buf[1] !== 0xd8) return null;
  let off = 2;
  while (off + 9 < buf.length) {
    if (buf[off] !== 0xff) { off++; continue; }
    let marker = buf[off + 1];
    while (marker === 0xff) marker = buf[++off + 1];
    if (marker === 0xd8 || marker === 0xd9 || marker === 0x01 || (marker >= 0xd0 && marker <= 0xd7)) {
      off += 2;
      continue;
    }
    if (off + 4 > buf.length) return null;
    const len = buf.readUInt16BE(off + 2);
    if (len < 2) return null;
    /* SOF0..SOF3 / SOF5..SOF7 / SOF9..SOF11 / SOF13..SOF15 */
    const sof = (marker >= 0xc0 && marker <= 0xc3) ||
      (marker >= 0xc5 && marker <= 0xc7) ||
      (marker >= 0xc9 && marker <= 0xcb) ||
      (marker >= 0xcd && marker <= 0xcf);
    if (sof && len >= 7) {
      return { w: buf.readUInt16BE(off + 7), h: buf.readUInt16BE(off + 5) };
    }
    off += 2 + len;
  }
  return null;
}

function webpSize(buf) {
  if (buf.length < 16 || buf.toString('ascii', 0, 4) !== 'RIFF' ||
      buf.toString('ascii', 8, 12) !== 'WEBP') return null;
  const kind = buf.toString('ascii', 12, 16);
  if (kind === 'VP8X' && buf.length >= 30) {
    return {
      w: 1 + buf.readUIntLE(24, 3),
      h: 1 + buf.readUIntLE(27, 3)
    };
  }
  if (kind === 'VP8 ' && buf.length >= 30) {
    return { w: buf.readUInt16LE(26) & 0x3fff, h: buf.readUInt16LE(28) & 0x3fff };
  }
  if (kind === 'VP8L' && buf.length >= 25) {
    const bits = buf.readUInt32LE(21);
    return { w: (bits & 0x3fff) + 1, h: ((bits >> 14) & 0x3fff) + 1 };
  }
  return null;
}

function svgSize(buf) {
  const s = buf.toString('utf8', 0, Math.min(buf.length, 8192));
  const w = /\bwidth\s*=\s*["']([\d.]+)(?:px)?["']/i.exec(s);
  const h = /\bheight\s*=\s*["']([\d.]+)(?:px)?["']/i.exec(s);
  if (w && h) return { w: Math.round(+w[1]), h: Math.round(+h[1]) };
  const vb = /\bviewBox\s*=\s*["']\s*[-\d.]+\s+[-\d.]+\s+([\d.]+)\s+([\d.]+)/i.exec(s);
  if (vb) return { w: Math.round(+vb[1]), h: Math.round(+vb[2]) };
  return null;
}

function readSize(file) {
  try {
    const fd = fs.openSync(file, 'r');
    const buf = Buffer.alloc(65536);
    const n = fs.readSync(fd, buf, 0, buf.length, 0);
    fs.closeSync(fd);
    const head = buf.subarray(0, n);
    return pngSize(head) || jpegSize(head) || gifSize(head) || webpSize(head) || svgSize(head);
  } catch (err) {
    return null;
  }
}

/* ---------- 本地路径解析 ---------- */

function makeResolver(hexo) {
  const roots = [
    hexo.source_dir && path.resolve(hexo.source_dir),
    hexo.base_dir && path.resolve(hexo.base_dir, 'source'),
    hexo.base_dir && hexo.config.theme &&
      path.resolve(hexo.base_dir, 'themes', String(hexo.config.theme), 'source'),
    hexo.base_dir && path.resolve(hexo.base_dir, 'public')
  ].filter(Boolean);
  const cache = new Map();
  return function resolve(src) {
    if (cache.has(src)) return cache.get(src);
    let out = null;
    /* /images/a.webp、images/a.webp、../images/a.webp 都试；
       .. 只按字面拼，不允许逃出站点目录 */
    const rel = src.replace(/^\/+/, '').split(/[?#]/)[0];
    if (rel && !/^[a-z]+:/i.test(rel) && !rel.startsWith('..')) {
      for (const root of roots) {
        const file = path.resolve(root, rel);
        if (!file.startsWith(root + path.sep)) continue;
        try {
          if (!fs.statSync(file).isFile()) continue;
        } catch (err) { continue; }
        const size = readSize(file);
        if (size) { out = size; break; }
      }
    }
    cache.set(src, out);
    return out;
  };
}

/* ---------- 过滤器 ---------- */

function registerImageEnhance(hexo) {
  const resolveSize = makeResolver(hexo);

  hexo.extend.filter.register('after_post_render', function (data) {
    if (!data || typeof data.content !== 'string' || data.content.indexOf('<img') < 0) {
      return data;
    }
    let firstEager = false;
    data.content = data.content.replace(IMG_TAG, function (tag) {
      if (/\b(?:nolightbox|no-lightbox|emoji|tk-owo-emotion)\b/i.test(tag)) return tag;

      const m = /\ssrc\s*=\s*["']([^"']+)["']/i.exec(tag);
      if (!m) return tag;
      const src = m[1];
      if (/^(?:data:|blob:)/i.test(src)) return tag;

      let out = tag;
      /* 标签插件自己已经写了 loading 的保留原值；裸 <img> 第一张 eager（LCP），
         其余 lazy。decoding 缺失时统一补 async。 */
      if (!/\sloading\s*=/i.test(out)) {
        out = out.replace(/^<img/i, '<img loading="' +
          (firstEager ? 'lazy' : 'eager') + '"');
      }
      if (!/\sdecoding\s*=/i.test(out)) {
        out = out.replace(/^<img/i, '<img decoding="async"');
      }
      firstEager = true;

      /* 尺寸只在没有 width / height 时补；有 style="zoom:150%" 也不冲突 */
      if (ATTR('width').test(out) || ATTR('height').test(out)) return out;
      const size = resolveSize(src);
      if (size && size.w > 0 && size.h > 0) {
        out = out.replace(/^<img/i, '<img width="' + size.w + '" height="' + size.h + '"');
      }
      return out;
    });
    return data;
  });
}

module.exports = registerImageEnhance;
