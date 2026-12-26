/* Habit tracking logic on YYYY-MM-DD date strings. Browser: window.Habits. Node: require('./habits.js'). */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.Habits = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  var DAY = 864e5;
  function toMs(d) { return Date.parse(d + 'T00:00:00Z'); }
  function fromMs(ms) { return new Date(ms).toISOString().slice(0, 10); }
  function addDays(d, n) { return fromMs(toMs(d) + n * DAY); }
  function local(dt) { dt = dt || new Date(); return dt.getFullYear() + '-' + ('0' + (dt.getMonth() + 1)).slice(-2) + '-' + ('0' + dt.getDate()).slice(-2); }
  function toggle(set, d) { var i = set.indexOf(d); if (i >= 0) set.splice(i, 1); else { set.push(d); set.sort(); } return set; }
  /** current streak counts back from today, or from yesterday if today is not done yet */
  function streaks(dates, today) {
    var has = {}; dates.forEach(function (d) { has[d] = 1; });
    var d = has[today] ? today : addDays(today, -1), cur = 0; while (has[d]) { cur++; d = addDays(d, -1); }
    var sorted = dates.slice().sort(), best = 0, run = 0, prev = null;
    sorted.forEach(function (x) { run = prev && addDays(prev, 1) === x ? run + 1 : 1; if (run > best) best = run; prev = x; });
    return { current: cur, best: best, total: dates.length };
  }
  /** ISO week starts Monday: done count in the week containing day */
  function weekStart(d) { var wd = (new Date(toMs(d)).getUTCDay() + 6) % 7; return addDays(d, -wd); }
  function weekCount(dates, d) { var s = weekStart(d), e = addDays(s, 6); return dates.filter(function (x) { return x >= s && x <= e; }).length; }
  /** completion rate over the last n days including today */
  function rate(dates, today, n) { var from = addDays(today, -(n - 1)); return Math.round(dates.filter(function (x) { return x >= from && x <= today; }).length * 100 / n); }
  /** 53 columns × 7 rows ending this week; each cell {day, done, future} */
  function heatmap(dates, today, weeks) {
    weeks = weeks || 53; var has = {}; dates.forEach(function (d) { has[d] = 1; }); var start = addDays(weekStart(today), -7 * (weeks - 1)), cols = [];
    for (var w = 0; w < weeks; w++) { var col = []; for (var k = 0; k < 7; k++) { var day = addDays(start, w * 7 + k); col.push({ day: day, done: !!has[day], future: day > today }); } cols.push(col); }
    return cols;
  }
  function esc(v) { v = String(v); return /[",\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; }
  function toCSV(habits) { var rows = [['habit', 'date']]; habits.forEach(function (h) { h.dates.forEach(function (d) { rows.push([h.name, d]); }); }); return rows.map(function (r) { return r.map(esc).join(','); }).join('\n') + '\n'; }
  return { addDays: addDays, local: local, toggle: toggle, streaks: streaks, weekStart: weekStart, weekCount: weekCount, rate: rate, heatmap: heatmap, toCSV: toCSV };
});
