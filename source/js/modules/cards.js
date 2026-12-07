/* ============================================================
 * cards.js — 侧栏卡片的数据与交互
 *   ① 做客卡片：社交图标展开
 *   ② 日期卡：ISO 周数 / 星期 / 年内第几天 / 农历 / 当月小月历
 *   ③ 春节卡：距离下一个春节 + 本年/本月/本周进度
 *   ④ 岁月日历：年份左右切换（数据由 Hexo 在构建时渲染进 DOM）
 * 农历用标准的 1900–2100 压缩表换算，不依赖任何第三方库或接口。
 * ============================================================ */
(function () {
  'use strict';

  /* ---------- 农历数据（1900–2100，每年 1 个 20 位二进制压缩值） ---------- */
  var LUNAR_INFO = [
    0x04bd8, 0x04ae0, 0x0a570, 0x054d5, 0x0d260, 0x0d950, 0x16554, 0x056a0, 0x09ad0, 0x055d2,
    0x04ae0, 0x0a5b6, 0x0a4d0, 0x0d250, 0x1d255, 0x0b540, 0x0d6a0, 0x0ada2, 0x095b0, 0x14977,
    0x04970, 0x0a4b0, 0x0b4b5, 0x06a50, 0x06d40, 0x1ab54, 0x02b60, 0x09570, 0x052f2, 0x04970,
    0x06566, 0x0d4a0, 0x0ea50, 0x06e95, 0x05ad0, 0x02b60, 0x186e3, 0x092e0, 0x1c8d7, 0x0c950,
    0x0d4a0, 0x1d8a6, 0x0b550, 0x056a0, 0x1a5b4, 0x025d0, 0x092d0, 0x0d2b2, 0x0a950, 0x0b557,
    0x06ca0, 0x0b550, 0x15355, 0x04da0, 0x0a5b0, 0x14573, 0x052b0, 0x0a9a8, 0x0e950, 0x06aa0,
    0x0aea6, 0x0ab50, 0x04b60, 0x0aae4, 0x0a570, 0x05260, 0x0f263, 0x0d950, 0x05b57, 0x056a0,
    0x096d0, 0x04dd5, 0x04ad0, 0x0a4d0, 0x0d4d4, 0x0d250, 0x0d558, 0x0b540, 0x0b6a0, 0x195a6,
    0x095b0, 0x049b0, 0x0a974, 0x0a4b0, 0x0b27a, 0x06a50, 0x06d40, 0x0af46, 0x0ab60, 0x09570,
    0x04af5, 0x04970, 0x064b0, 0x074a3, 0x0ea50, 0x06b58, 0x055c0, 0x0ab60, 0x096d5, 0x092e0,
    0x0c960, 0x0d954, 0x0d4a0, 0x0da50, 0x07552, 0x056a0, 0x0abb7, 0x025d0, 0x092d0, 0x0cab5,
    0x0a950, 0x0b4a0, 0x0baa4, 0x0ad50, 0x055d9, 0x04ba0, 0x0a5b0, 0x15176, 0x052b0, 0x0a930,
    0x07954, 0x06aa0, 0x0ad50, 0x05b52, 0x04b60, 0x0a6e6, 0x0a4e0, 0x0d260, 0x0ea65, 0x0d530,
    0x05aa0, 0x076a3, 0x096d0, 0x04afb, 0x04ad0, 0x0a4d0, 0x1d0b6, 0x0d250, 0x0d520, 0x0dd45,
    0x0b5a0, 0x056d0, 0x055b2, 0x049b0, 0x0a577, 0x0a4b0, 0x0aa50, 0x1b255, 0x06d20, 0x0ada0,
    0x14b63, 0x09370, 0x049f8, 0x04970, 0x064b0, 0x168a6, 0x0ea50, 0x06b20, 0x1a6c4, 0x0aae0,
    0x0a2e0, 0x0d2e3, 0x0c960, 0x0d557, 0x0d4a0, 0x0da50, 0x05d55, 0x056a0, 0x0a6d0, 0x055d4,
    0x052d0, 0x0a9b8, 0x0a950, 0x0b4a0, 0x0b6a6, 0x0ad50, 0x055a0, 0x0aba4, 0x0a5b0, 0x052b0,
    0x0b273, 0x06930, 0x07337, 0x06aa0, 0x0ad50, 0x14b55, 0x04b60, 0x0a570, 0x054e4, 0x0d160,
    0x0e968, 0x0d520, 0x0daa0, 0x16aa6, 0x056d0, 0x04ae0, 0x0a9d4, 0x0a2d0, 0x0d150, 0x0f252,
    0x0d520
  ];

  var MIN_YEAR = 1900;
  var DAY = 86400000;
  var BASE = Date.UTC(1900, 0, 31); // 农历 1900 年正月初一
  var MONTH_CN = ['正', '二', '三', '四', '五', '六', '七', '八', '九', '十', '冬', '腊'];
  var DAY_CN1 = ['日', '一', '二', '三', '四', '五', '六', '七', '八', '九', '十'];
  var DAY_CN2 = ['初', '十', '廿', '卅'];
  var GAN = ['甲', '乙', '丙', '丁', '戊', '己', '庚', '辛', '壬', '癸'];
  var ZHI = ['子', '丑', '寅', '卯', '辰', '巳', '午', '未', '申', '酉', '戌', '亥'];
  var ANIMAL = ['鼠', '牛', '虎', '兔', '龙', '蛇', '马', '羊', '猴', '鸡', '狗', '猪'];

  function info(y) { return LUNAR_INFO[y - MIN_YEAR]; }
  function leapMonth(y) { return info(y) & 0xf; }
  function leapDays(y) { return leapMonth(y) ? ((info(y) & 0x10000) ? 30 : 29) : 0; }
  function monthDays(y, m) { return (info(y) & (0x10000 >> m)) ? 30 : 29; }
  function yearDays(y) {
    var sum = 348;
    for (var i = 0x8000; i > 0x8; i >>= 1) { if (info(y) & i) sum += 1; }
    return sum + leapDays(y);
  }

  /** 农历某年正月初一对应的公历日期 */
  function springFestival(lunarYear) {
    var days = 0;
    for (var y = MIN_YEAR; y < lunarYear; y++) { days += yearDays(y); }
    return new Date(BASE + days * DAY);
  }

  /** 公历 → 农历 */
  function toLunar(date) {
    var y = date.getFullYear();
    var m = date.getMonth() + 1;
    var d = date.getDate();
    var offset = Math.round((Date.UTC(y, m - 1, d) - BASE) / DAY);
    var ly = MIN_YEAR;
    while (ly < 2101) {
      var t = yearDays(ly);
      if (offset < t) break;
      offset -= t;
      ly++;
    }
    var leap = leapMonth(ly);
    var months = [];
    for (var i = 1; i <= 12; i++) {
      months.push({ m: i, leap: false, len: monthDays(ly, i) });
      if (leap === i) months.push({ m: i, leap: true, len: leapDays(ly) });
    }
    var picked = months[months.length - 1];
    for (var k = 0; k < months.length; k++) {
      if (offset < months[k].len) { picked = months[k]; break; }
      offset -= months[k].len;
    }
    return { year: ly, month: picked.m, day: offset + 1, isLeap: picked.leap };
  }

  function ganZhi(y) {
    var o = (y - 4) % 60;
    if (o < 0) o += 60;
    return { ganZhi: GAN[o % 10] + ZHI[o % 12], animal: ANIMAL[o % 12] };
  }

  function cnMonth(m) { return (m === 1 ? '正' : MONTH_CN[m - 1]) + '月'; }

  function cnDay(d) {
    if (d === 10) return '初十';
    if (d === 20) return '二十';
    if (d === 30) return '三十';
    return DAY_CN2[Math.floor(d / 10)] + DAY_CN1[d % 10];
  }

  function isoWeek(date) {
    var t = new Date(date.getTime());
    t.setHours(0, 0, 0, 0);
    t.setDate(t.getDate() + 3 - ((t.getDay() + 6) % 7));
    var week1 = new Date(t.getFullYear(), 0, 4);
    return 1 + Math.round(((t - week1) / DAY - 3 + ((week1.getDay() + 6) % 7)) / 7);
  }

  function startOfDay(date) {
    var t = new Date(date.getTime());
    t.setHours(0, 0, 0, 0);
    return t;
  }

  /* ============================================================
   * ② 日期卡
   * ============================================================ */
  function renderCalendar(now) {
    var weekEl = document.getElementById('calendar-week');
    var dateEl = document.getElementById('calendar-date');
    var solarEl = document.getElementById('calendar-solar');
    var lunarEl = document.getElementById('calendar-lunar');
    var mainEl = document.getElementById('calendar-main');
    if (!weekEl || !mainEl) return;

    var y = now.getFullYear();
    var m = now.getMonth() + 1;
    var d = now.getDate();
    var weekNames = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];

    weekEl.textContent = '第' + isoWeek(now) + '周\u00a0' + weekNames[now.getDay()];

    dateEl.textContent = d;
    dateEl.style.fontSize = d < 10 ? '64px' : '48px';

    var dayOfYear = Math.floor((startOfDay(now) - new Date(y, 0, 1)) / DAY) + 1;
    solarEl.innerHTML = y + '年' + m + '月\u00a0第' + dayOfYear + '天';

    var lunar = toLunar(now);
    var gz = ganZhi(lunar.year);
    lunarEl.innerHTML = gz.ganZhi + gz.animal + '年\u00a0' + (lunar.isLeap ? '闰' : '') + cnMonth(lunar.month) + cnDay(lunar.day);

    // 当月小月历：表头 + 5~6 行
    var first = new Date(y, m - 1, 1).getDay();
    var total = new Date(y, m, 0).getDate();
    var rows = Math.ceil((first + total) / 7);
    var html = '<div class="calendar-rh">';
    for (var i = 0; i < 7; i++) {
      html += '<div class="calendar-d' + i + '"><a>' + DAY_CN1[i] + '</a></div>';
    }
    html += '</div>';
    var cell = 1;
    for (var r = 0; r < rows; r++) {
      html += '<div class="calendar-r' + r + '">';
      for (var c = 0; c < 7; c++) {
        var idx = r * 7 + c;
        html += '<div class="calendar-d' + c + '">';
        if (idx >= first && cell <= total) {
          html += '<a' + (cell === d ? ' class="now"' : '') + '>' + cell + '</a>';
          cell++;
        } else {
          html += '<a>\u00a0</a>';
        }
        html += '</div>';
      }
      html += '</div>';
    }
    mainEl.innerHTML = html;
  }

  /* ============================================================
   * ③ 春节倒计时
   * ============================================================ */
  function renderSchedule(now) {
    var daysEl = document.getElementById('schedule-days');
    if (!daysEl) return;

    // 下一个春节：先看今年的春节是否已过
    var y = now.getFullYear();
    var spring = springFestival(y);
    if (startOfDay(now) > spring) spring = springFestival(y + 1);

    daysEl.textContent = Math.round((startOfDay(spring) - startOfDay(now)) / DAY);
    document.getElementById('schedule-date').textContent =
      spring.getFullYear() + '-' +
      String(spring.getMonth() + 1).padStart(2, '0') + '-' +
      String(spring.getDate()).padStart(2, '0');

    // 本年 / 本月 / 本周的进度：起止都取整点边界，剩余天数按 floor
    var ranges = {
      year: [new Date(y, 0, 1), new Date(y + 1, 0, 1)],
      month: [new Date(y, now.getMonth(), 1), new Date(y, now.getMonth() + 1, 1)],
      week: [null, null]
    };
    var wd = (now.getDay() + 6) % 7; // 周一为 0
    var monday = startOfDay(new Date(now.getTime() - wd * DAY));
    ranges.week = [monday, new Date(monday.getTime() + 7 * DAY)];

    ['year', 'month', 'week'].forEach(function (key) {
      var start = ranges[key][0];
      var end = ranges[key][1];
      var totalDays = (end - start) / DAY;
      var passed = (now - start) / DAY;
      if (passed < 0) passed = 0;
      if (passed > totalDays) passed = totalDays;
      var pct = (passed / totalDays) * 100;

      var span = document.getElementById('p_span_' + key);
      var left = document.getElementById('p_left_' + key);
      var bar = document.getElementById('pBar_' + key);
      if (span) span.textContent = pct.toFixed(2) + '%';
      if (left) left.innerHTML = '还剩<a>' + Math.floor(totalDays - passed) + '</a>天';
      if (bar) {
        bar.max = totalDays;
        bar.value = passed;
      }
    });
  }

  /* ============================================================
   * ④ 岁月日历
   * ============================================================ */
  function initArchiveCalendar() {
    var root = document.querySelector('.card-archive-calendar');
    if (!root) return;

    var yearsEl = root.querySelector('.card-archive-calendar-years');
    var pagesEl = root.querySelector('.card-archive-calendar-pages');
    var items = yearsEl ? yearsEl.children : [];
    var pages = pagesEl ? pagesEl.children : [];
    var prev = root.querySelector('.card-archive-calendar-left');
    var next = root.querySelector('.card-archive-calendar-right');
    if (!yearsEl || !pagesEl || items.length < 2) return;

    var index = 0;
    function render() {
      var yw = items[0].offsetWidth || 100;
      var pw = (pages[0] ? pages[0].offsetWidth : 288) + 10; // 页宽 + 左右各 5px 外边距
      yearsEl.style.transform = 'translateX(' + (-index * yw) + 'px)';
      pagesEl.style.transform = 'translateX(' + (-index * pw) + 'px)';
      if (prev) prev.classList.toggle('no-event', index >= items.length - 1);
      if (next) next.classList.toggle('no-event', index <= 0);
    }

    function go(step) {
      var target = index + step;
      if (target < 0 || target > items.length - 1) return;
      index = target;
      render();
    }

    if (prev) prev.addEventListener('click', function () { go(1); });
    if (next) next.addEventListener('click', function () { go(-1); });
    render();
    window.addEventListener('resize', render);
  }

  /* ============================================================
   * ① 做客卡片：社交图标展开
   * ============================================================ */
  function initProfile() {
    var btn = document.querySelector('.card-author .more-info');
    var icons = document.querySelector('.card-author .social-icons');
    if (!btn || !icons) return;
    function toggle() { icons.classList.toggle('show'); }
    btn.addEventListener('click', function (e) {
      e.preventDefault();
      toggle();
    });
    btn.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        toggle();
      }
    });
  }

  function init() {
    var now = new Date();
    renderCalendar(now);
    renderSchedule(now);
    initArchiveCalendar();
    initProfile();

    // 每分钟校准一次；跨天时重画月历
    var lastDay = now.getDate();
    setInterval(function () {
      var t = new Date();
      renderSchedule(t);
      if (t.getDate() !== lastDay) {
        lastDay = t.getDate();
        renderCalendar(t);
      }
    }, 60000);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
