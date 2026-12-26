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
