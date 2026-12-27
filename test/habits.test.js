const test = require('node:test');
const assert = require('node:assert/strict');
const H = require('../habits.js');
test('streaks', () => {
  const d = ['2026-12-20', '2026-12-21', '2026-12-22', '2026-12-24', '2026-12-25'];
  assert.deepEqual(H.streaks(d, '2026-12-25'), { current: 2, best: 3, total: 5 });
  assert.equal(H.streaks(d, '2026-12-26').current, 2, 'today not done yet keeps streak');
  assert.equal(H.streaks(d, '2026-12-27').current, 0);
  assert.equal(H.streaks(['2024-02-28', '2024-02-29', '2024-03-01'], '2024-03-01').current, 3, 'leap day');
});
test('weeks, rate, toggle', () => {
  assert.equal(H.weekStart('2026-12-26'), '2026-12-21'); // Saturday -> Monday
  assert.equal(H.weekCount(['2026-12-20', '2026-12-21', '2026-12-27', '2026-12-28'], '2026-12-26'), 2);
  assert.equal(H.rate(['2026-12-25', '2026-12-26', '2026-01-01'], '2026-12-26', 10), 20);
  const s = ['2026-12-02']; H.toggle(s, '2026-12-01'); assert.deepEqual(s, ['2026-12-01', '2026-12-02']); H.toggle(s, '2026-12-02'); assert.deepEqual(s, ['2026-12-01']);
});
test('heatmap and csv', () => {
  const m = H.heatmap(['2026-12-25'], '2026-12-26'); assert.equal(m.length, 53); assert.equal(m[52][0].day, '2026-12-21');
  assert.ok(m[52][4].done); assert.ok(m[52][6].future); assert.ok(!m[52][5].future);
  assert.equal(H.toCSV([{ name: 'Read, 20 min', dates: ['2026-12-25'] }]), 'habit,date\n"Read, 20 min",2026-12-25\n');
});
test('scheduled streaks skip rest days', () => {
  const opt = { days: [0, 2, 4] }; // Mon Wed Fri
  const d = ['2026-12-14', '2026-12-16', '2026-12-18', '2026-12-21', '2026-12-23'];
  const s = H.streaks2(d, '2026-12-24', opt); assert.equal(s.current, 5); assert.equal(s.best, 5);
  assert.equal(H.streaks2(d, '2026-12-26', opt).current, 0, 'missed Friday');
  assert.equal(H.streaks2(d, '2026-12-26', { days: [0, 2, 4], skips: ['2026-12-25'] }).current, 5, 'skipped day keeps it');
  assert.equal(H.streaks2(['2026-12-25', '2026-12-26'], '2026-12-26').current, 2);
  assert.ok(H.sched({ days: [5, 6] }, '2026-12-26')); assert.ok(!H.sched({ days: [5, 6] }, '2026-12-25'));
});
test('strength, weekdays, month, counts, milestones, clean', () => {
  const all = []; for (let i = 0; i < 60; i++) all.push(H.addDays('2026-12-26', -i));
  assert.ok(H.strength(all, '2026-12-26') > 90); assert.equal(H.strength([], '2026-12-26'), 0);
  const w = H.weekdayStats(['2026-12-21', '2026-12-14'], '2026-12-27', 14); assert.equal(w[0].done, 2); assert.equal(w[0].rate, 100); assert.equal(w[1].rate, 0);
  const g = H.monthGrid('2026-12'); assert.equal(g[0][0], null); assert.equal(g[0][1], '2026-12-01'); assert.equal(g[g.length - 1].filter(Boolean).pop(), '2026-12-31');
  const h = { dates: [], target: 3 }; H.bump(h, '2026-12-26', 1); H.bump(h, '2026-12-26', 1); assert.deepEqual(h.dates, []); H.bump(h, '2026-12-26', 1); assert.deepEqual(h.dates, ['2026-12-26']); H.bump(h, '2026-12-26', -1); assert.deepEqual(h.dates, []);
  assert.deepEqual(H.milestone(22), { got: [3, 7, 14, 21], next: 30 });
  assert.equal(H.clean(['2026-12-20'], '2026-12-01', '2026-12-26'), 6); assert.equal(H.clean([], '2026-12-25', '2026-12-26'), 2);
});
