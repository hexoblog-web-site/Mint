'use strict';
/* ============================================================
 * post_lightbox.js — 正文图片放大（缩放 / 拖拽 / 组内切换）
 *
 * 为什么自己写而不是装 fancybox：
 *   只要「一张图 + 一个遮罩 + 几个按钮」，fancybox 要额外 40KB，而且它
 *   默认的工具栏、缩略图条和 Mint 的克制风格不搭。
 *
 * 交互：
 *   · 点击图片打开；同组图片可 ← / → 或两侧按钮切换（只收正文内、
 *     没被 <a> 包住、不是 emoji、不是 1px 追踪图的）
 *   · 滚轮 / 双指捏合缩放（以指针位置为锚点），双击 1× ↔ 2.5×
 *   · 放大后可拖拽平移；超出边界会被拉回，不会把图甩出屏幕
 *   · Esc 关闭；+ / - 缩放；0 复位；方向键切换
 *   · 切换时复位缩放，并预取左右两张
 *
 * 取图用 currentSrc：命中 srcset 时它才是浏览器真正加载的那张。
 * ============================================================ */
(function () {
  var doc = document;
  var root = doc.documentElement;

  var box = null;
  var stage = null;
  var imgEl = null;
  var capEl = null;
  var cntEl = null;
  var btnPrev = null;
  var btnNext = null;

  var items = [];        // [{ src, alt }]
  var index = -1;
  var opener = null;

  var MIN_SCALE = 1;
  var MAX_SCALE = 5;
  var scale = 1;
  var tx = 0;
  var ty = 0;

  var pointers = new Map();
  var panStart = null;
  var pinchStart = null;
  var moved = 0;

  /* ---------- 结构 ---------- */
  function ensureBox() {
    if (box) return;
    box = doc.createElement('div');
    box.className = 'mint-lightbox mint-lightbox--post';
    box.setAttribute('role', 'dialog');
    box.setAttribute('aria-modal', 'true');
    box.setAttribute('aria-label', '图片预览（Esc 关闭，左右方向键切换）');
    box.tabIndex = -1;
    box.innerHTML =
      '<button class="mint-lightbox__nav mint-lightbox__nav--prev" type="button" aria-label="上一张">' +
        '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 5l-7 7 7 7"/></svg>' +
      '</button>' +
      '<div class="mint-lightbox__stage">' +
        '<img class="mint-lightbox__img" alt="" draggable="false">' +
      '</div>' +
      '<button class="mint-lightbox__nav mint-lightbox__nav--next" type="button" aria-label="下一张">' +
        '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 5l7 7-7 7"/></svg>' +
      '</button>' +
      '<div class="mint-lightbox__bar">' +
        '<figcaption class="mint-lightbox__caption"></figcaption>' +
        '<span class="mint-lightbox__counter" aria-live="polite"></span>' +
        '<div class="mint-lightbox__tools">' +
          '<button class="mint-lightbox__tool" type="button" data-lb="out" aria-label="缩小">−</button>' +
          '<button class="mint-lightbox__tool" type="button" data-lb="reset" aria-label="实际大小">1:1</button>' +
          '<button class="mint-lightbox__tool" type="button" data-lb="in" aria-label="放大">+</button>' +
          '<button class="mint-lightbox__close" type="button" aria-label="关闭">' +
            '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>' +
          '</button>' +
        '</div>' +
      '</div>';

    doc.body.appendChild(box);
    stage = box.querySelector('.mint-lightbox__stage');
    imgEl = box.querySelector('.mint-lightbox__img');
    capEl = box.querySelector('.mint-lightbox__caption');
    cntEl = box.querySelector('.mint-lightbox__counter');
    btnPrev = box.querySelector('.mint-lightbox__nav--prev');
    btnNext = box.querySelector('.mint-lightbox__nav--next');

    box.addEventListener('click', function (e) {
      if (e.target === box || e.target === stage) closeBox();
    });
    box.querySelector('.mint-lightbox__close').addEventListener('click', function (e) {
      e.stopPropagation();
      closeBox();
    });
    btnPrev.addEventListener('click', function (e) { e.stopPropagation(); go(index - 1); });
    btnNext.addEventListener('click', function (e) { e.stopPropagation(); go(index + 1); });

    Array.prototype.forEach.call(box.querySelectorAll('[data-lb]'), function (btn) {
      btn.addEventListener('click', function (e) {
        e.stopPropagation();
        var act = btn.getAttribute('data-lb');
        if (act === 'in') zoomAround(scale * 1.4);
        else if (act === 'out') zoomAround(scale / 1.4);
        else resetZoom();
      });
    });

    imgEl.addEventListener('click', function (e) {
      /* 拖拽结束后的 click 不该复位缩放 */
      if (moved > 8) return;
      e.stopPropagation();
      if (scale > 1.02) resetZoom();
      else zoomAt(e.clientX, e.clientY, 2.5);
    });
    imgEl.addEventListener('dblclick', function (e) { e.preventDefault(); });

    stage.addEventListener('wheel', onWheel, { passive: false });
    stage.addEventListener('pointerdown', onPointerDown);
    stage.addEventListener('pointermove', onPointerMove);
    stage.addEventListener('pointerup', onPointerUp);
    stage.addEventListener('pointercancel', onPointerUp);

    doc.addEventListener('keydown', onKeyDown);
  }

  /* ---------- 缩放与位移 ---------- */
  function apply(animate) {
    if (!imgEl) return;
    imgEl.style.transition = animate ? 'transform .2s cubic-bezier(.2, .7, .3, 1)' : 'none';
    imgEl.style.transform = 'translate3d(' + tx + 'px,' + ty + 'px,0) scale(' + scale + ')';
    box.classList.toggle('is-zoomed', scale > 1.02);
  }

  function clampPan() {
    if (!imgEl || scale <= 1) { tx = 0; ty = 0; return; }
    var w = imgEl.offsetWidth * scale;
    var h = imgEl.offsetHeight * scale;
    var maxX = Math.max(0, (w - stage.clientWidth) / 2);
    var maxY = Math.max(0, (h - stage.clientHeight) / 2);
    tx = Math.min(maxX, Math.max(-maxX, tx));
    ty = Math.min(maxY, Math.max(-maxY, ty));
  }

  function zoomAround(next) {
    var rect = stage.getBoundingClientRect();
    zoomAt(rect.left + rect.width / 2, rect.top + rect.height / 2, next);
  }

  function zoomAt(clientX, clientY, next) {
    if (!imgEl) return;
    next = Math.min(MAX_SCALE, Math.max(MIN_SCALE, next));
    if (Math.abs(next - scale) < 0.001) return;

    var rect = imgEl.getBoundingClientRect();
    /* transform-origin 是 0 0，rect 已经含 translate+scale；
       base = 元素未变换时的左上角（视口坐标），据此把指针位置钉住 */
    var baseX = rect.left - tx;
    var baseY = rect.top - ty;
    var ratio = next / scale;

    tx = (clientX - baseX) * (1 - ratio) + tx * ratio;
    ty = (clientY - baseY) * (1 - ratio) + ty * ratio;
    scale = next;
    if (scale <= 1.001) { scale = 1; tx = 0; ty = 0; }
    clampPan();
    apply(true);
  }

  function resetZoom() {
    scale = 1; tx = 0; ty = 0;
    apply(true);
  }

  function onWheel(e) {
    if (!imgEl) return;
    e.preventDefault();
    var factor = e.deltaY < 0 ? 1.12 : 1 / 1.12;
    zoomAt(e.clientX, e.clientY, scale * factor);
  }

  /* ---------- 拖拽 / 双指 ---------- */
  function onPointerDown(e) {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    moved = 0;
    try { stage.setPointerCapture(e.pointerId); } catch (err) { /* 老浏览器 */ }

    if (pointers.size === 2) {
      var pts = Array.from(pointers.values());
      pinchStart = {
        dist: Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y),
        scale: scale
      };
      panStart = null;
    } else if (scale > 1) {
      panStart = { x: e.clientX, y: e.clientY, tx: tx, ty: ty };
      stage.classList.add('is-panning');
    }
  }

  function onPointerMove(e) {
    if (!pointers.has(e.pointerId)) return;
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    moved += Math.abs(e.movementX || 0) + Math.abs(e.movementY || 0);

    if (pointers.size === 2 && pinchStart) {
      var pts = Array.from(pointers.values());
      var dist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
      if (pinchStart.dist > 0) {
        var next = Math.min(MAX_SCALE, Math.max(MIN_SCALE, pinchStart.scale * (dist / pinchStart.dist)));
        var mid = { x: (pts[0].x + pts[1].x) / 2, y: (pts[0].y + pts[1].y) / 2 };
        var rect = imgEl.getBoundingClientRect();
        var baseX = rect.left - tx;
        var baseY = rect.top - ty;
        var ratio = next / scale;
        tx = (mid.x - baseX) * (1 - ratio) + tx * ratio;
        ty = (mid.y - baseY) * (1 - ratio) + ty * ratio;
        scale = next;
        if (scale <= 1.001) { scale = 1; tx = 0; ty = 0; }
        clampPan();
        apply(false);
      }
      return;
    }

    if (panStart) {
      tx = panStart.tx + (e.clientX - panStart.x);
      ty = panStart.ty + (e.clientY - panStart.y);
      clampPan();
      apply(false);
    }
  }

  function onPointerUp(e) {
    pointers.delete(e.pointerId);
    try { stage.releasePointerCapture(e.pointerId); } catch (err) { /* noop */ }
    if (pointers.size < 2) pinchStart = null;
    if (pointers.size === 0) {
      panStart = null;
      stage.classList.remove('is-panning');
      apply(true);
    }
  }

  /* ---------- 开合与切换 ---------- */
  function go(next) {
    if (!items.length) return;
    index = (next + items.length) % items.length;
    var it = items[index];
    resetZoom();
    imgEl.src = it.src;
    imgEl.alt = it.alt || '';
    capEl.textContent = it.alt || '';
    capEl.hidden = !it.alt;
    cntEl.textContent = items.length > 1 ? (index + 1) + ' / ' + items.length : '';
    box.classList.toggle('is-single', items.length < 2);
    prefetchNeighbors();
  }

  function prefetchNeighbors() {
    if (items.length < 2) return;
    [index - 1, index + 1].forEach(function (i) {
      var it = items[(i + items.length) % items.length];
      if (!it) return;
      var pre = new Image();
      pre.src = it.src;
    });
  }

  function openBox(i, from) {
    ensureBox();
    index = i;
    box.classList.add('is-open');
    root.classList.add('mint-lightbox-open');
    opener = from || null;
    go(index);
    box.focus();
  }

  function closeBox() {
    if (!box || !box.classList.contains('is-open')) return;
    box.classList.remove('is-open');
    root.classList.remove('mint-lightbox-open');
    imgEl.removeAttribute('src');
    resetZoom();
    if (opener && typeof opener.focus === 'function') opener.focus();
    opener = null;
  }

  function onKeyDown(e) {
    if (!box || !box.classList.contains('is-open')) return;
    if (e.key === 'Escape' || e.key === 'Esc') { e.preventDefault(); closeBox(); }
    else if (e.key === 'ArrowLeft') { e.preventDefault(); go(index - 1); }
    else if (e.key === 'ArrowRight') { e.preventDefault(); go(index + 1); }
    else if (e.key === '+' || e.key === '=') { e.preventDefault(); zoomAround(scale * 1.3); }
    else if (e.key === '-' || e.key === '_') { e.preventDefault(); zoomAround(scale / 1.3); }
    else if (e.key === '0') { e.preventDefault(); resetZoom(); }
  }

  /* ---------- 绑定正文图片 ---------- */
  function eligible(img) {
    if (img.classList.contains('nolightbox')) return false;
    if (img.classList.contains('emoji')) return false;
    if (img.closest('a')) return false;               // 作者有意做跳转
    if (img.naturalWidth > 0 && img.naturalWidth < 80) return false;
    return true;                                      // 还没加载完（naturalWidth 0）也收
  }

  function bind() {
    var rootEl = doc.getElementById('article-container');
    if (!rootEl) return;
    var imgs = Array.prototype.filter.call(rootEl.querySelectorAll('img'), eligible);
    if (!imgs.length) return;

    items = imgs.map(function (img) {
      img.dataset.mintLb = '1';
      img.classList.add('mint-zoomable');
      return { src: img.currentSrc || img.src, alt: img.alt || '' };
    });

    imgs.forEach(function (img) {
      if (img.dataset.mintLbBound === '1') return;      // 热刷新不重复绑
      img.dataset.mintLbBound = '1';
      img.addEventListener('click', function (e) {
        e.preventDefault();
        var cur = img.currentSrc || img.src;
        var idx = 0;
        for (var k = 0; k < items.length; k++) {
          if (items[k].src === cur) { idx = k; break; }
        }
        openBox(idx, img);
      });
    });
  }

  if (doc.readyState === 'loading') {
    doc.addEventListener('DOMContentLoaded', bind);
  } else {
    bind();
  }

  /* 供将来局部刷新复用（本主题暂未装 Pjax，留接口） */
  window.MintPostLightbox = { refresh: bind, close: closeBox, open: openBox };
})();
