'use strict';

/* ============================================================
 * qr.js — 构建期生成二维码矩阵
 *
 * 为什么在构建期做：
 *   分享海报要用二维码，但前端引一个 QR 库（qrcode 浏览器包 ~20KB）
 *   只为画 33×33 个黑方块，不划算。二维码内容就是文章固定 URL，
 *   生成站点时就知道，所以直接算成位图数据塞进 DOM。
 *   零运行时依赖，零额外请求 —— 和 KaTeX 走的是同一条路。
 *
 * 输出：{ size: 33, data: '<base64>' }
 *   data 是 size*size 个比特（1=黑），按行优先、每字节高位在前。
 *   一个 33×33 的点阵压成 base64 只有 ~182 字符。
 * ============================================================ */

function registerQrHelper(hexo) {
  let QRCode = null;
  try {
    QRCode = require('qrcode');
  } catch (e) {
    // 依赖缺失时不阻塞构建，海报二维码降级为不显示
    hexo.log.warn('[mint] 未安装 qrcode，分享海报二维码将不可用');
  }

  const cache = Object.create(null);

  /* 生成（带缓存）：模板里同一个 URL 可能被海报和评论码各要一次，
     只算一遍。返回原始位图，供下面两个 helper 各自取用。 */
  function pack(key) {
    key = String(key || '');
    if (cache[key]) return cache[key];
    if (!QRCode || !key) {
      cache[key] = { size: 0, data: '' };
      return cache[key];
    }

    let qr;
    try {
      // M 级容错：约 15%，海报可能被截图压缩，够用且点阵不会太大
      qr = QRCode.create(key, { errorCorrectionLevel: 'M' });
    } catch (e) {
      cache[key] = { size: 0, data: '' };
      return cache[key];
    }

    const size = qr.modules.size;
    const bits = qr.modules.data;

    // 按位压成字节再 base64：33×33=1089 bit → 137 字节 → 184 字符。
    // 直接塞 0/1 字符串要 1452 字符，白占每页 1.2KB。
    const total = size * size;
    const bytes = Buffer.alloc(Math.ceil(total / 8));
    for (let i = 0; i < total; i++) {
      if (bits[i]) bytes[i >> 3] |= 128 >> (i & 7);
    }

    cache[key] = {
      size: size,
      data: bytes.toString('base64'),
      /* 位图只在这里留一份，qr_svg 要用 —— base64 那版是给 canvas 海报的 */
      bits: Array.prototype.slice.call(bits),
      modulesSize: size
    };
    return cache[key];
  }

  /* qr_pack：给 canvas 用的位图（分享海报，前端逐点绘制） */
  hexo.extend.helper.register('qr_pack', function (url) {
    const p = pack(url);
    return { size: p.size, data: p.data };
  });

  /* qr_svg：直接输出一段内联 SVG。
   * 联系面板里的二维码不打算走 canvas（那要先有 <canvas> 再跑 JS 画一遍），
   * 构建期把黑格合并成 path 直接塞进 DOM，零脚本、零额外请求；
   * 每行合并连续黑块后一般 200~300 段，比逐格 1089 个 rect 小一个数量级。
   * fill="currentColor" 让它跟随文字色，深浅色主题都不用另配一份。 */
  hexo.extend.helper.register('qr_svg', function (url, opts) {
    const p = pack(url);
    if (!p.size) return '';
    const size = p.size;
    const bits = p.bits;
    const o = opts || {};
    const isDark = (x, y) => !!bits[y * size + x];

    let d = '';
    for (let y = 0; y < size; y++) {
      let x = 0;
      while (x < size) {
        if (!isDark(x, y)) { x++; continue; }
        const start = x;
        while (x < size && isDark(x, y)) x++;
        d += 'M' + start + ' ' + y + 'h' + (x - start) + 'v1h-' + (x - start) + 'z';
      }
    }

    const cls = o.class ? ' class="' + o.class + '"' : '';
    const label = o.label ? '<title>' + o.label + '</title>' : '';
    return '<svg' + cls + ' viewBox="0 0 ' + size + ' ' + size + '" '
      + 'shape-rendering="crispEdges" fill="currentColor" role="img" '
      + 'xmlns="http://www.w3.org/2000/svg" aria-hidden="true">'
      + label + '<path d="' + d + '"/></svg>';
  });
}

module.exports = registerQrHelper;
