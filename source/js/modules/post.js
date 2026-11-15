'use strict';
/* ============================================================
 * post.js — 文章页交互（零依赖）
 *   头图波形按钮：Web Speech API 朗读正文，可暂停 / 继续
 * ============================================================ */
(function () {
  var article = document.getElementById('article-container');
  var playBtns = Array.prototype.slice.call(document.querySelectorAll('[data-action="tts-play"]'));
  var synth = window.speechSynthesis;
  var hasTTS = !!synth && typeof window.SpeechSynthesisUtterance === 'function';

  function plainText() {
    if (!article) return '';
    return (article.innerText || article.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 5000);
  }

  function setUI(on) {
    playBtns.forEach(function (btn) {
      btn.classList.toggle('is-playing', on);
      var i = btn.querySelector('.ri-play-fill, .ri-pause-fill');
      if (i) i.className = on ? 'ri-pause-fill' : 'ri-play-fill';
    });
  }

  function stop() {
    if (synth) synth.cancel();
    setUI(false);
  }

  function toggleTTS() {
    if (!hasTTS) return;
    if (synth.speaking) {
      if (synth.paused) { synth.resume(); setUI(true); }
      else { synth.pause(); setUI(false); }
      return;
    }
    var utter = new SpeechSynthesisUtterance(plainText());
    utter.lang = document.documentElement.lang || 'zh-CN';
    utter.rate = 1;
    utter.onend = stop;
    utter.onerror = stop;
    setUI(true);
    synth.speak(utter);
  }

  playBtns.forEach(function (btn) { btn.addEventListener('click', toggleTTS); });
  window.addEventListener('pagehide', function () { if (synth) synth.cancel(); });

  /* 三按钮（赞赏 / 订阅 / 分享）已交给 js/modules/dialog.js 处理：
     按钮上是 data-modal-open，不再是内联动作，这里不再重复绑定分享。 */
})();
