(function () {
  'use strict';
  var H = window.Habits, $ = function (id) { return document.getElementById(id); }, KEY = 'habit-tracker', habits = load(), DN = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  function load() { try { return JSON.parse(localStorage.getItem(KEY)) || []; } catch (e) { return []; } }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(habits)); } catch (e) {} }
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function download(name, text, type) { var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type: type })); a.download = name; document.body.appendChild(a); a.click(); a.remove(); }
  function render() {
    var today = H.local(), list = $('list'); list.textContent = ''; $('today').textContent = new Date().toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long' });
    var doneToday = habits.filter(function (h) { return h.dates.indexOf(today) >= 0; }).length;
    $('summary').textContent = habits.length ? doneToday + ' of ' + habits.length + ' done today.' + (doneToday === habits.length ? ' All done, well done!' : '') : 'Add your first habit above. Start small: one or two is plenty.';
    habits.forEach(function (h, idx) {
      var st = H.streaks(h.dates, today), wk = H.weekCount(h.dates, today), box = el('article', 'habit'), hd = el('header');
      var ck = el('button', 'check', h.dates.indexOf(today) >= 0 ? '✓' : ''); ck.type = 'button'; ck.setAttribute('aria-pressed', String(h.dates.indexOf(today) >= 0)); ck.setAttribute('aria-label', 'Done today: ' + h.name);
      ck.onclick = function () { H.toggle(h.dates, today); save(); render(); };
      hd.appendChild(el('span', '', h.emoji)); hd.appendChild(el('h3', '', h.name)); hd.appendChild(ck); box.appendChild(hd);
      var week = el('div', 'week'), ws = H.weekStart(today);
      for (var k = 0; k < 7; k++) (function (day, k) { var b = el('button', '', DN[k]); b.type = 'button'; b.disabled = day > today; b.setAttribute('aria-pressed', String(h.dates.indexOf(day) >= 0)); b.title = day; b.onclick = function () { H.toggle(h.dates, day); save(); render(); }; week.appendChild(b); })(H.addDays(ws, k), k);
      box.appendChild(week);
      box.appendChild(el('p', 'meta', '🔥 ' + st.current + '-day streak · best ' + st.best + ' · this week ' + wk + '/' + h.goal + (wk >= h.goal ? ' 🎯' : '') + ' · last 30 days ' + H.rate(h.dates, today, 30) + '%'));
      var det = el('details'), sum = el('summary', '', 'Year view and options'), heat = el('div', 'heat');
      H.heatmap(h.dates, today).forEach(function (col) { col.forEach(function (c) { var i = el('i', c.future ? 'fut' : c.done ? 'on' : ''); i.title = c.day; heat.appendChild(i); }); });
      det.appendChild(sum); det.appendChild(heat);
      var row = el('div', 'row'), up = el('button', '', '↑ Move up'), del = el('button', '', 'Delete habit'), ren = el('button', '', 'Rename');
      [up, del, ren].forEach(function (b) { b.type = 'button'; }); up.disabled = idx === 0;
      up.onclick = function () { habits.splice(idx - 1, 0, habits.splice(idx, 1)[0]); save(); render(); };
      ren.onclick = function () { var n = window.prompt('New name', h.name); if (n && n.trim()) { h.name = n.trim().slice(0, 60); save(); render(); } };
      del.onclick = function () { if (window.confirm('Delete "' + h.name + '" and its ' + h.dates.length + ' check-ins?')) { habits.splice(idx, 1); save(); render(); } };
      row.appendChild(up); row.appendChild(ren); row.appendChild(del); det.appendChild(row); box.appendChild(det); list.appendChild(box);
    });
  }
  $('addf').onsubmit = function (e) { e.preventDefault(); var n = $('name').value.trim(); if (!n) return; habits.push({ id: Date.now().toString(36), name: n, emoji: $('emoji').value.trim() || '✅', goal: +$('goal').value, dates: [] }); $('name').value = ''; save(); render(); };
  $('csv').onclick = function () { download('habits.csv', H.toCSV(habits), 'text/csv'); };
  $('json').onclick = function () { download('habits-backup.json', JSON.stringify({ app: 'habit-tracker', v: 1, habits: habits }, null, 1), 'application/json'); };
  $('restore').onchange = function () {
    var f = this.files[0]; if (!f) return; var rd = new FileReader();
    rd.onload = function () { try { var d = JSON.parse(rd.result), hs = d && d.habits; if (!Array.isArray(hs) || !hs.every(function (h) { return typeof h.name === 'string' && Array.isArray(h.dates); })) throw 0; habits = hs.map(function (h) { return { id: String(h.id || Math.random()), name: h.name.slice(0, 60), emoji: String(h.emoji || '✅').slice(0, 4), goal: Math.min(7, Math.max(1, +h.goal || 7)), dates: h.dates.filter(function (x) { return /^\d{4}-\d\d-\d\d$/.test(x); }).sort() }; }); save(); render(); $('bmsg').textContent = 'Restored ' + habits.length + ' habits.'; } catch (e) { $('bmsg').textContent = 'That file is not a habit backup.'; } };
    rd.readAsText(f);
  };
  render();
})();
