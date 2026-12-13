'use strict';
/* ============================================================
 * dialog.js — 文章页三按钮弹窗（赞赏 / 订阅 / 分享）
 *
 * 零依赖。DOM 由 post.ejs 服务端渲染，这里只做四件事：
 *   1. 开合（点按钮开、点遮罩 / × / ESC 关）
 *   2. 开时锁滚动、把焦点移进面板；关时还原焦点，键盘用户不会丢失位置
 *   3. 复制（订阅地址 / 分享链接），优先 clipboard，降级 execCommand
 *   4. 分享链接按当前 URL 现算，平台地址在 shareTarget() 里拼
 *
 * 为什么要管焦点：弹窗是 role="dialog" aria-modal="true"，
 * 不把焦点移进去的话，屏幕阅读器还会读到背后的正文。
 * ============================================================ */
(function () {
  var OPEN_CLASS = 'mint-modal-open';
  var modals = Array.prototype.slice.call(document.querySelectorAll('.mint-modal'));
  if (!modals.length) return;

  var lastFocus = null;

  function open(name) {
    var modal = modals.filter(function (m) { return m.getAttribute('data-modal') === name; })[0];
    if (!modal) return;
    lastFocus = document.activeElement;

    // 同一时间只留一个弹窗
    modals.forEach(function (m) { if (m !== modal) m.hidden = true; });
    modal.hidden = false;
    if (window.mintLockScroll) window.mintLockScroll();
    document.body.classList.add(OPEN_CLASS);

    // 分享链接每次打开都按当前地址刷新（站内跳转后仍准确）
    if (name === 'share') {
      var input = modal.querySelector('[data-share-url]');
      if (input) input.value = location.href;
      setHint(modal, '微信不支持网页直接跳转，点「微信」会复制链接，去聊天窗口粘贴即可');
      // 海报在弹窗里直接显示，绘制交给 poster.js（它监听这个事件，避免耦合）
      document.dispatchEvent(new CustomEvent('mint:share-open'));
    }

    // 焦点落在面板本身（不是第一个按钮）：屏幕阅读器会把整个 dialog 内容读一遍，
    // 键盘 Tab 再往下走才是关闭按钮与具体操作。
    var panel = modal.querySelector('.mint-modal__panel');
    if (panel) {
      if (!panel.hasAttribute('tabindex')) panel.setAttribute('tabindex', '-1');
      setTimeout(function () { try { panel.focus({ preventScroll: true }); } catch (e) { } }, 30);
    }
  }

  function close(modal) {
    if (!modal) return;
    modal.hidden = true;
    if (!modals.some(function (m) { return !m.hidden; })) {
      document.body.classList.remove(OPEN_CLASS);
    }
    // 触发按钮可能已经跟着上一个弹窗一起被隐藏（如海报→返回分享），
    // 这种情况下把焦点还给它只会落到 body，不如直接放弃。
    if (lastFocus && lastFocus.focus && lastFocus.offsetParent !== null) {
      try { lastFocus.focus({ preventScroll: true }); } catch (e) { }
    }
    lastFocus = null;
  }

  function closeAll() {
    modals.forEach(function (m) { m.hidden = true; });
    document.body.classList.remove(OPEN_CLASS);
  }

  /* ---------- 开关事件 ---------- */
  Array.prototype.forEach.call(document.querySelectorAll('[data-modal-open]'), function (btn) {
    btn.addEventListener('click', function (e) {
      e.preventDefault();
      open(btn.getAttribute('data-modal-open'));
    });
  });

  modals.forEach(function (modal) {
    Array.prototype.forEach.call(modal.querySelectorAll('[data-modal-close]'), function (el) {
      el.addEventListener('click', function () { close(modal); });
    });
  });

  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' || e.key === 'Esc') {
      var opened = modals.filter(function (m) { return !m.hidden; })[0];
      if (opened) { close(opened); }
    }
  });

  /* ---------- 复制 ---------- */
  function fallbackCopy(text) {
    var ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.cssText = 'position:fixed;top:-1000px;opacity:0';
    document.body.appendChild(ta);
    ta.select();
    var ok = false;
    try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
    document.body.removeChild(ta);
    return ok;
  }

  function markDone(btn, text) {
    var label = btn.querySelector('span');
    var icon = btn.querySelector('i');
    var oldText = label ? label.textContent : '';
    var oldIcon = icon ? icon.className : '';
    btn.classList.add('is-done');
    if (label) label.textContent = text || '已复制';
    if (icon) icon.className = 'ri-check-line';
    setTimeout(function () {
      btn.classList.remove('is-done');
      if (label) label.textContent = oldText;
      if (icon) icon.className = oldIcon;
    }, 1800);
  }

  function copyText(text, btn, doneText) {
    if (!text) return;
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(
        function () { markDone(btn, doneText); },
        function () { if (fallbackCopy(text)) markDone(btn, doneText); }
      );
      return;
    }
    if (fallbackCopy(text)) markDone(btn, doneText);
  }

  // 订阅地址复制
  Array.prototype.forEach.call(document.querySelectorAll('[data-copy]'), function (btn) {
    btn.addEventListener('click', function () {
      copyText(btn.getAttribute('data-copy'), btn);
    });
  });

  // 分享链接复制
  Array.prototype.forEach.call(document.querySelectorAll('[data-copy-link]'), function (btn) {
    btn.addEventListener('click', function () { copyText(location.href, btn); });
  });

  /* ---------- 分享平台 ---------- */
  function setHint(modal, text) {
    var hint = modal.querySelector('[data-share-hint]');
    if (hint) hint.textContent = text;
  }

  var enc = encodeURIComponent;
  function shareTarget(net) {
    var u = enc(location.href);
    var t = enc(document.title);
    switch (net) {
      case 'weibo':
        return 'https://service.weibo.com/share/share.php?url=' + u + '&title=' + t;
      case 'qq':
        return 'https://connect.qq.com/widget/shareqq/index.html?url=' + u + '&title=' + t;
      case 'x':
        return 'https://twitter.com/intent/tweet?url=' + u + '&text=' + t;
      case 'telegram':
        return 'https://t.me/share/url?url=' + u + '&text=' + t;
      case 'mail':
        return 'mailto:?subject=' + t + '&body=' + u;
      default:
        return '';
    }
  }

  Array.prototype.forEach.call(document.querySelectorAll('[data-share]'), function (el) {
    var net = el.getAttribute('data-share');
    var modal = el.closest('.mint-modal');

    if (net === 'wechat') {
      // 微信没有网页分享入口，退化成「复制链接 + 提示」
      el.addEventListener('click', function () {
        var url = location.href;
        var done = function () {
          markDone(el, '已复制');
          setHint(modal, '链接已复制，打开微信粘贴给好友或群聊即可');
        };
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(url).then(done, function () {
            if (fallbackCopy(url)) done();
          });
        } else if (fallbackCopy(url)) {
          done();
        }
      });
      return;
    }

    var href = shareTarget(net);
    if (href) el.setAttribute('href', href);

    // 桌面端用弹窗打开，移动端交给系统（否则会顶掉当前页）
    el.addEventListener('click', function (e) {
      if (net === 'mail') return;              // mailto: 让浏览器自己处理
      if (window.matchMedia('(max-width: 768px)').matches) return;
      e.preventDefault();
      window.open(href, 'share-' + net, 'width=720,height=560,noopener,noreferrer');
    });
  });

  /* ---------- 对外接口 ----------
   * poster.js 需要在「打开海报弹窗」时再绘图，而不是每次进文章都画一遍。
   * 直接复用这里的 open()，弹窗互斥、锁滚动、焦点处理都不会出现两套逻辑。 */
  window.MintModal = { open: open, close: close, closeAll: closeAll };
})();
