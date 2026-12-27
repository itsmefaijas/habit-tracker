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
  function wd(d) { return (new Date(toMs(d)).getUTCDay() + 6) % 7; }
  function sched(opt, d) { opt = opt || {}; var days = opt.days && opt.days.length ? opt.days : [0, 1, 2, 3, 4, 5, 6]; return days.indexOf(wd(d)) >= 0 && (opt.skips || []).indexOf(d) < 0; }
  /** streaks that only count scheduled days; rest days and skipped days neither add nor break */
  function streaks2(dates, today, opt) {
    var has = {}; dates.forEach(function (d) { has[d] = 1; }); var d = has[today] ? today : addDays(today, -1), cur = 0, guard = 0;
    while (guard++ < 4000) { if (has[d]) cur++; else if (sched(opt, d)) break; if (d < (dates[0] || today) && !has[d]) break; d = addDays(d, -1); }
    var sorted = dates.slice().sort(), best = 0, run = 0; if (sorted.length) { for (var x = sorted[0]; x <= today; x = addDays(x, 1)) { if (has[x]) { run++; if (run > best) best = run; } else if (sched(opt, x) && x !== today) run = 0; } }
    return { current: cur, best: Math.max(best, cur), total: dates.length };
  }
  /** habit strength 0-100: each scheduled day pulls it 5% toward done or not done (last 120 days) */
  function strength(dates, today, opt) { var has = {}; dates.forEach(function (d) { has[d] = 1; }); var s = 0, d = addDays(today, -119); for (var i = 0; i < 120; i++, d = addDays(d, 1)) { if (d === today && !has[d]) continue; if (!sched(opt, d) && !has[d]) continue; s = s * 0.95 + (has[d] ? 0.05 : 0); } return Math.round(s * 100); }
  /** done vs scheduled per weekday (Mon..Sun) over the last n days */
  function weekdayStats(dates, today, n, opt) { var has = {}; dates.forEach(function (d) { has[d] = 1; }); var out = [0, 1, 2, 3, 4, 5, 6].map(function () { return { done: 0, due: 0 }; }); for (var i = 1; i <= (n || 84); i++) { var d = addDays(today, -i); if (sched(opt, d)) { out[wd(d)].due++; if (has[d]) out[wd(d)].done++; } } return out.map(function (x) { x.rate = x.due ? Math.round(x.done * 100 / x.due) : null; return x; }); }
  /** month as weeks (Mon first) of day strings or null; ym = 'YYYY-MM' */
  function monthGrid(ym) { var first = ym + '-01', n = new Date(Date.UTC(+ym.slice(0, 4), +ym.slice(5, 7), 0)).getUTCDate(), cells = []; for (var i = 0; i < wd(first); i++) cells.push(null); for (var k = 0; k < n; k++) cells.push(addDays(first, k)); while (cells.length % 7) cells.push(null); var rows = []; for (var r = 0; r < cells.length; r += 7) rows.push(cells.slice(r, r + 7)); return rows; }
  /** count habits: change today's count; the day counts as done when the target is reached */
  function bump(h, day, delta) { h.counts = h.counts || {}; var t = h.target || 1, v = Math.max(0, Math.min(t * 5, (h.counts[day] || 0) + delta)); if (v) h.counts[day] = v; else delete h.counts[day]; var i = h.dates.indexOf(day); if (v >= t && i < 0) { h.dates.push(day); h.dates.sort(); } else if (v < t && i >= 0) h.dates.splice(i, 1); return v; }
  var MILESTONES = [3, 7, 14, 21, 30, 50, 66, 100, 200, 365];
  function milestone(best) { var got = MILESTONES.filter(function (m) { return best >= m; }), next = MILESTONES.filter(function (m) { return best < m; })[0]; return { got: got, next: next || null }; }
  /** days clean for a habit you are quitting: days since the last slip (dates hold slips) */
  function clean(slips, start, today) { var last = slips.filter(function (d) { return d <= today; }).sort().pop() || addDays(start, -1); return Math.round((toMs(today) - toMs(last)) / DAY); }
  return { wd: wd, sched: sched, streaks2: streaks2, strength: strength, weekdayStats: weekdayStats, monthGrid: monthGrid, bump: bump, MILESTONES: MILESTONES, milestone: milestone, clean: clean, addDays: addDays, local: local, toggle: toggle, streaks: streaks, weekStart: weekStart, weekCount: weekCount, rate: rate, heatmap: heatmap, toCSV: toCSV };
});
