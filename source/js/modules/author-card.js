/* ============================================================
 * author-card.js — 侧栏作者卡问候气泡（1:1 复刻安知鱼主题交互）
 *
 * 来源：anzhiyu-theme source/js/utils.js
 *   · sayhi()              → 按当前时段写入默认问候语
 *   · changeSayHelloText() → 点击气泡随机切换 author_status.skills 里的文案
 * 数据：主题 _config.yml 的 author_status.skills，模板写在
 *       #author-info__sayhi 的 data-skills 属性上（JSON 数组）。
 * ============================================================ */
(function () {
  var el = document.getElementById('author-info__sayhi');
  if (!el) return;

  var skills = [];
  try {
    var parsed = JSON.parse(el.getAttribute('data-skills') || '[]');
    if (Array.isArray(parsed)) skills = parsed.filter(function (s) { return typeof s === 'string' && s.trim(); });
  } catch (e) { skills = []; }

  /* 安知鱼 sayhi()：五段小时区间，边界与原文一致 */
  function greetingFor(hour) {
    if (hour >= 0 && hour <= 5) return '睡个好觉，保证精力充沛';
    if (hour > 5 && hour <= 10) return '一日之计在于晨';
    if (hour > 10 && hour <= 14) return '吃饱了才有力气干活';
    if (hour > 14 && hour <= 18) return '集中精力，攻克难关';
    if (hour > 18 && hour <= 24) return '不要太劳累了，早睡更健康';
    return '';
  }

  var initial = greetingFor(new Date().getHours());
  if (initial) el.textContent = initial;

  /* 安知鱼 changeSayHelloText()：一条直接展示，多条随机换一条不同的 */
  function changeSayHelloText() {
    if (!skills.length) return;
    if (skills.length === 1) {
      el.textContent = skills[0];
      return;
    }
    var last = el.textContent;
    var next = last;
    var guard = 0;
    while (next === last && guard++ < 20) {
      next = skills[Math.floor(Math.random() * skills.length)];
    }
    el.textContent = next;
  }

  el.addEventListener('click', changeSayHelloText);
  el.addEventListener('keydown', function (e) {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      changeSayHelloText();
    }
  });
})();
