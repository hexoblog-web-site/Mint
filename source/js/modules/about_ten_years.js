/* 关于页十年之约：按 start / target 与浏览器当前时间实时计算进度、同行时长、剩余时间与里程碑。
   构建期 EJS 已输出一份兜底值；这里在浏览器端覆盖，并每分钟校正一次。 */
(function () {
  'use strict';

  var body = document.querySelector('.az-ten-body');
  if (!body || body.dataset.tenReady) return;

  var start = body.getAttribute('data-ten-start');
  var target = body.getAttribute('data-ten-target');
  if (!start || !target) return;

  function beijingDate() {
    return new Date(Date.now() + 8 * 3600 * 1000).toISOString().slice(0, 10);
  }

  function dateParts(from, to) {
    var d1 = new Date(String(from) + 'T00:00:00+08:00');
    var d2 = new Date(String(to) + 'T00:00:00+08:00');
    if (isNaN(d1.getTime()) || isNaN(d2.getTime())) return { years: 0, months: 0 };
    var sign = d2 >= d1 ? 1 : -1;
    if (sign < 0) { var tmp = d1; d1 = d2; d2 = tmp; }
    var years = d2.getUTCFullYear() - d1.getUTCFullYear();
    var months = d2.getUTCMonth() - d1.getUTCMonth();
    if (d2.getUTCDate() < d1.getUTCDate()) months--;
    if (months < 0) { years--; months += 12; }
    return { years: sign * years, months: sign * months };
  }

  function duration(p) {
    return p.years + ' 年 ' + p.months + ' 个月';
  }

  function setStat(key, value) {
    var el = body.querySelector('[data-ten-stat="' + key + '"] strong');
    if (el) el.textContent = value;
  }

  function update() {
    var now = beijingDate();
    var startMs = new Date(start + 'T00:00:00+08:00').getTime();
    var targetMs = new Date(target + 'T00:00:00+08:00').getTime();
    if (isNaN(startMs) || isNaN(targetMs)) return;

    var clampDate = now > target ? target : now;
    var totalMs = Math.max(0, targetMs - startMs);
    var elapsedMs = Math.max(0, Math.min(totalMs, Date.now() - startMs));
    var percent = totalMs ? (elapsedMs / totalMs * 100) : 0;
    var percentText = percent.toFixed(1) + '%';
    var elapsedText = duration(dateParts(start, clampDate));
    var remainText = duration(dateParts(clampDate, target));

    body.style.setProperty('--az-ten-progress', percentText);

    var bar = body.querySelector('.az-ten-progress');
    if (bar) bar.setAttribute('aria-label', '十年之约进度 ' + percentText);

    var badge = body.querySelector('[data-ten-badge]');
    if (badge) badge.textContent = '已同行 ' + elapsedText;

    setStat('elapsed', elapsedText);
    setStat('progress', Math.round(percent) + '%');
    setStat('remaining', remainText);

    var offsets = [];
    try {
      var raw = body.getAttribute('data-ten-offsets') || '';
      offsets = JSON.parse(decodeURIComponent(raw));
    } catch (e) { offsets = []; }
    if (!Array.isArray(offsets) || !offsets.length) {
      try {
        var legacy = JSON.parse(decodeURIComponent(body.getAttribute('data-ten-milestones') || ''));
        var sy = Number(start.slice(0, 4));
        offsets = (legacy || []).map(function (m) {
          var text = typeof m === 'string' ? m : (m && m.text) || '';
          return /^\d{4}$/.test(text) ? (Number(text) - sy) : 0;
        });
      } catch (e) { offsets = []; }
    }
    if (!Array.isArray(offsets) || !offsets.length) offsets = [0];

    var startYear = Number(start.slice(0, 4));
    var targetYear = Number(target.slice(0, 4));
    var currentYear = Number(now.slice(0, 4));
    var labels = offsets.map(function (v) { return Number(v) || 0; })
      .filter(function (v, i, arr) { return arr.indexOf(v) === i; })
      .sort(function (a, b) { return a - b; })
      .map(function (offset) {
        var year = startYear + offset;
        return { text: offset === 0 ? '启程' : String(year), year: year, done: offset === 0 || year <= currentYear };
      });
    if (!labels.length || labels[labels.length - 1].year !== targetYear) {
      labels.push({ text: String(targetYear), year: targetYear, done: targetYear <= currentYear });
    }

    var items = body.querySelectorAll('.az-ten-milestone-item');
    Array.prototype.forEach.call(items, function (el, i) {
      var label = labels[i];
      if (!label) return;
      el.textContent = '';
      var dot = document.createElement('div');
      dot.className = 'az-ten-milestone-dot';
      el.appendChild(dot);
      el.appendChild(document.createTextNode(label.text));
      el.classList.toggle('is-done', label.done);
    });

    body.dataset.tenReady = '1';
  }

  update();
  setInterval(update, 60 * 1000);
})();
