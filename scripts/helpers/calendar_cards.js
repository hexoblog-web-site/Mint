'use strict';

/* ============================================================
 * calendar_cards.js — 日历三件套的配置出口
 *   mint_calendar_card()   ③ 日期卡
 *   mint_countdown_card()  ④ 倒计时卡
 *   mint_archive_card()    ⑤ 岁月日历
 *
 * 与博主卡同一条规则：
 *   sidebar.widgets 决定「有哪张、什么顺序」；
 *   xxx.enable 决定「此刻显不显示」；
 *   卡内元素不设开关 —— 这三张也都是排好的版式：
 *     · 日期卡：周次贴顶 / 日期在垂直中线 / 公历农历钉底，四行绝对定位，
 *       抽掉哪一行，剩下的位置不会自己补上，只会留一块空；
 *     · 倒计时卡：右栏三条进度各 2rem，刚好铺满 100px，少一条就空 2rem；
 *     · 岁月日历：年份条与月份页共用同一个 index 平移，少一页就错位。
 *   所以配置里只有「写什么」，没有「要不要」。
 *
 * 想改某一行文字，改 format；想让某一行不出现，把它设成空字符串。
 * 这是「内容」而非「开关」：空值只是没写字，不是把版式拆掉。
 * ============================================================ */

const MONTHS_CN = ['一月', '二月', '三月', '四月', '五月', '六月',
  '七月', '八月', '九月', '十月', '十一月', '十二月'];
const MONTHS_EN = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
  'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const MONTHS_NUM = ['01', '02', '03', '04', '05', '06',
  '07', '08', '09', '10', '11', '12'];

const DEFAULT_CALENDAR = {
  enable: true,
  weekStart: 'sunday',
  format: {
    /* 占位符：{week} {weekday} {year} {month} {day} {dayOfYear}
       {ganzhi} {animal} {lunarYear} {lunarMonth} {lunarDay} {lunar} */
    week: '第{week}周 {weekday}',
    solar: '{year}年{month}月 第{dayOfYear}天',
    lunar: '{ganzhi}{animal}年 {lunarMonth}{lunarDay}'
  }
};

const DEFAULT_COUNTDOWN = {
  enable: true,
  title: '距离春节',
  /* spring_festival = 自动取下一个春节（农历表算，不必每年手改）
     也可以写死：2026-12-31 / 2026-12-31 08:00 */
  target: 'spring_festival',
  labels: { year: '本年', month: '本月', week: '本周' }
};

const DEFAULT_ARCHIVE = {
  enable: true,
  monthStyle: 'cn',
  countUnit: '篇',
  maxYears: 0                       // 0 = 全部年份
};

function str(value) {
  return String(value == null ? '' : value).trim();
}

/* YAML 会把 `target: 2027-01-01` 直接解析成 Date 对象（不是字符串），
   直接 String() 会变成「Fri Jan 01 2027 08:00:00 GMT+0800」这种给浏览器
   解析不了的串。这里按 UTC 还原成写的时候的样子：
     2027-01-01          → 2027-01-01
     2027-01-01 08:00    → 2027-01-01 08:00
   真正带时区偏移的写法才会被改成对应时间，普通日期不受影响。 */
function dateText(value) {
  if (!(value instanceof Date) || isNaN(value.getTime())) return str(value);
  const p = function (n) { return (n < 10 ? '0' : '') + n; };
  const day = value.getUTCFullYear() + '-' + p(value.getUTCMonth() + 1) + '-' + p(value.getUTCDate());
  const hh = value.getUTCHours();
  const mm = value.getUTCMinutes();
  if (!hh && !mm && !value.getUTCSeconds()) return day;
  return day + ' ' + p(hh) + ':' + p(mm);
}

function obj(value) {
  return value && typeof value === 'object' && !Array.isArray(value) ? value : {};
}

/* enable 只认显式的 false —— yml 里漏写、写成空值都当「开」，
   免得一句注释把整张卡关掉还找不到原因 */
function enabled(raw) {
  return raw.enable !== false;
}

function formatOf(raw, defaults) {
  const given = obj(raw.format);
  const out = {};
  Object.keys(defaults).forEach(function (key) {
    /* 键没写 → 用默认；写了但留空 '' → 明确不要这一行 */
    out[key] = Object.prototype.hasOwnProperty.call(given, key)
      ? str(given[key])
      : defaults[key];
  });
  return out;
}

/* 日期卡 */
function calendarCard() {
  const raw = obj((this.theme || {}).timecard);
  const weekStart = str(raw.week_start).toLowerCase() === 'monday' ? 'monday' : 'sunday';
  return {
    enable: enabled(raw),
    weekStart: weekStart,
    weekStartIndex: weekStart === 'monday' ? 1 : 0,   // 0 = 周日，1 = 周一
    format: formatOf(raw, DEFAULT_CALENDAR.format)
  };
}

/* 倒计时卡 */
function countdownCard() {
  const raw = obj(this.theme && this.theme.countdown);
  const labels = obj(raw.labels);
  return {
    enable: enabled(raw),
    title: str(raw.title) || DEFAULT_COUNTDOWN.title,
    target: dateText(raw.target) || DEFAULT_COUNTDOWN.target,
    labels: {
      year: str(labels.year) || DEFAULT_COUNTDOWN.labels.year,
      month: str(labels.month) || DEFAULT_COUNTDOWN.labels.month,
      week: str(labels.week) || DEFAULT_COUNTDOWN.labels.week
    }
  };
}

/* 岁月日历 */
function archiveCard() {
  const raw = obj(this.theme && this.theme.archive_calendar);
  const style = str(raw.month_style).toLowerCase();
  const monthStyle = (style === 'en' || style === 'num') ? style : 'cn';
  const months = monthStyle === 'en' ? MONTHS_EN
    : (monthStyle === 'num' ? MONTHS_NUM : MONTHS_CN);
  const max = Number(raw.max_years);
  return {
    enable: enabled(raw),
    monthStyle: monthStyle,
    months: months,
    /* count_unit 允许留空：留空 = 月份后面只显示数字 */
    countUnit: Object.prototype.hasOwnProperty.call(raw, 'count_unit')
      ? str(raw.count_unit)
      : DEFAULT_ARCHIVE.countUnit,
    maxYears: Number.isFinite(max) && max > 0 ? Math.floor(max) : 0
  };
}

function register(hexo) {
  hexo.extend.helper.register('mint_calendar_card', calendarCard);
  hexo.extend.helper.register('mint_countdown_card', countdownCard);
  hexo.extend.helper.register('mint_archive_card', archiveCard);
}

module.exports = register;
module.exports.calendarCard = calendarCard;
module.exports.countdownCard = countdownCard;
module.exports.archiveCard = archiveCard;
