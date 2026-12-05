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

  hexo.extend.helper.register('qr_pack', function (url) {
    const key = String(url || '');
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
      data: bytes.toString('base64')
    };
    return cache[key];
  });
}

module.exports = registerQrHelper;
