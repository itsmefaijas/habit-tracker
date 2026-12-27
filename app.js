(function () {
  'use strict';
  var H = window.Habits, $ = function (id) { return document.getElementById(id); }, KEY = 'habit-tracker', habits = load(), DN = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  function load() { try { return JSON.parse(localStorage.getItem(KEY)) || []; } catch (e) { return []; } }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(habits)); } catch (e) {} }
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function download(name, text, type) { var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type: type })); a.download = name; document.body.appendChild(a); a.click(); a.remove(); }
  var TPL = [{ e: '💧', n: 'Drink water', k: 'count', t: 8, c: 'Health' }, { e: '📖', n: 'Read 20 minutes', k: 'build', c: 'Mind' }, { e: '🚶', n: 'Walk 30 minutes', k: 'build', c: 'Health' }, { e: '🕌', n: 'Pray on time', k: 'count', t: 5, c: 'Faith' }, { e: '😴', n: 'Sleep by 11 pm', k: 'build', c: 'Health' }, { e: '🍬', n: 'No sugar', k: 'quit', c: 'Health' }, { e: '📵', n: 'No phone after 10 pm', k: 'build', c: 'Mind' }, { e: '🏋️', n: 'Gym', k: 'build', c: 'Health', d: [0, 2, 4] }];
  var monthOf = {};
  function opt(h) { return { days: h.days, skips: h.skips }; }
  function due(h, day) { return h.kind !== 'quit' && H.sched(opt(h), day); }
  function stat(h, today) { return H.streaks2(h.dates, today, opt(h)); }
  function render() {
    var today = H.local(), list = $('list'); list.textContent = ''; $('today').textContent = new Date().toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long' });
    var live = habits.filter(function (h) { return !h.archived; }), dueNow = live.filter(function (h) { return due(h, today); }), doneToday = dueNow.filter(function (h) { return h.dates.indexOf(today) >= 0; }).length;
    $('summary').textContent = live.length ? doneToday + ' of ' + dueNow.length + ' due habits done today.' + (dueNow.length && doneToday === dueNow.length ? ' All done, well done! 🎉' : '') : 'Add your first habit above, or tap an idea. Start small: one or two is plenty.';
    $('dayFill').style.width = (dueNow.length ? doneToday / dueNow.length * 100 : 0) + '%';
    var cats = Array.from(new Set(habits.map(function (h) { return h.cat; }).filter(Boolean))).sort(), fs = $('filter'), fv = fs.value; fs.length = 1; cats.forEach(function (c) { var o = el('option', '', c); o.value = c; fs.appendChild(o); }); fs.value = cats.indexOf(fv) >= 0 ? fv : '';
    overview(today);
    habits.forEach(function (h, idx) {
      if (h.archived && !$('showArch').checked) return; if (fs.value && h.cat !== fs.value) return; if ($('onlyDue').checked && !due(h, today)) return;
      var st = stat(h, today), wk = H.weekCount(h.dates, today), box = el('article', 'habit' + (h.archived ? ' arch' : '') + (h.kind === 'quit' ? ' quit' : '')), hd = el('header'), isDone = h.dates.indexOf(today) >= 0;
      hd.appendChild(el('span', '', h.emoji)); var h3 = el('h3', '', h.name); if (h.cat) h3.appendChild(el('small', 'tag', h.cat)); hd.appendChild(h3);
      if (h.kind === 'count') { var c = (h.counts || {})[today] || 0, mi = el('button', 'cnt', '−'), pl = el('button', 'cnt' + (isDone ? ' ok' : ''), '+'), lab = el('b', 'cntv', c + '/' + h.target); mi.type = pl.type = 'button'; mi.setAttribute('aria-label', 'One less'); pl.setAttribute('aria-label', 'One more: ' + h.name); mi.onclick = function () { H.bump(h, today, -1); save(); render(); }; pl.onclick = function () { H.bump(h, today, 1); save(); render(); }; hd.appendChild(mi); hd.appendChild(lab); hd.appendChild(pl); }
      else if (h.kind === 'quit') { var sl = el('button', 'slip', isDone ? 'Slipped today' : 'I slipped'); sl.type = 'button'; sl.setAttribute('aria-pressed', String(isDone)); sl.onclick = function () { H.toggle(h.dates, today); save(); render(); }; hd.appendChild(sl); }
      else { var ck = el('button', 'check', isDone ? '✓' : ''); ck.type = 'button'; ck.setAttribute('aria-pressed', String(isDone)); ck.setAttribute('aria-label', 'Done today: ' + h.name); ck.disabled = !due(h, today) && !isDone; ck.title = ck.disabled ? 'Rest day' : ''; ck.onclick = function () { H.toggle(h.dates, today); save(); render(); }; hd.appendChild(ck); }
      box.appendChild(hd);
      var week = el('div', 'week'), ws = H.weekStart(today);
      for (var k = 0; k < 7; k++) (function (day, k) { var b = el('button', '', DN[k]); b.type = 'button'; b.disabled = day > today; b.setAttribute('aria-pressed', String(h.dates.indexOf(day) >= 0)); b.title = day + (H.sched(opt(h), day) ? '' : ' (rest day)'); if (!H.sched(opt(h), day)) b.classList.add('rest'); b.onclick = function () { H.toggle(h.dates, day); save(); render(); }; week.appendChild(b); })(H.addDays(ws, k), k);
      box.appendChild(week);
      if (h.kind === 'quit') { var cd = H.clean(h.dates, h.start || today, today); box.appendChild(el('p', 'meta', '🌱 ' + cd + (cd === 1 ? ' day' : ' days') + ' clean · ' + h.dates.filter(function (x) { return x > H.addDays(today, -30); }).length + ' slips in the last 30 days' + (cd >= 7 ? ' · keep going!' : ''))); }
      else { var ms = H.milestone(st.best), str = H.strength(h.dates, today, opt(h)); box.appendChild(el('p', 'meta', '🔥 ' + st.current + '-day streak · best ' + st.best + ' · this week ' + wk + '/' + h.goal + (wk >= h.goal ? ' 🎯' : '') + ' · last 30 days ' + H.rate(h.dates, today, 30) + '% · strength ' + str + '%'));
        var sb = el('div', 'str'), si = el('i'); si.style.width = str + '%'; sb.appendChild(si); box.appendChild(sb);
        if (ms.got.length || ms.next) box.appendChild(el('p', 'badges', ms.got.map(function (m) { return '🏅' + m; }).join(' ') + (ms.next ? (ms.got.length ? ' · ' : '') + 'next badge at ' + ms.next + ' days' : ''))); }
      var tools = el('div', 'row tools'), skip = el('button', '', (h.skips || []).indexOf(today) >= 0 ? 'Undo skip' : 'Skip today'), noteB = el('button', '', (h.notes || {})[today] ? 'Edit today’s note' : 'Add a note'); skip.type = noteB.type = 'button';
      skip.title = 'A skipped day (sick, travel) does not break your streak'; skip.hidden = h.kind === 'quit';
      skip.onclick = function () { h.skips = h.skips || []; var i = h.skips.indexOf(today); if (i >= 0) h.skips.splice(i, 1); else h.skips.push(today); save(); render(); };
      noteB.onclick = function () { var n = window.prompt('Note for today', (h.notes || {})[today] || ''); if (n == null) return; h.notes = h.notes || {}; if (n.trim()) h.notes[today] = n.trim().slice(0, 200); else delete h.notes[today]; save(); render(); };
      tools.appendChild(skip); tools.appendChild(noteB); if ((h.notes || {})[today]) tools.appendChild(el('span', 'note', '“' + h.notes[today] + '”')); box.appendChild(tools);
      var det = el('details'), sum = el('summary', '', 'Year view and options'), heat = el('div', 'heat');
      H.heatmap(h.dates, today).forEach(function (col) { col.forEach(function (c) { var i = el('i', c.future ? 'fut' : c.done ? 'on' : ''); i.title = c.day; heat.appendChild(i); }); });
      det.appendChild(sum);
      var ym = monthOf[h.id] || today.slice(0, 7), nav = el('div', 'row mnav'), pv = el('button', '', '‹'), nx = el('button', '', '›'), ml = el('b', '', new Date(ym + '-01T00:00:00').toLocaleDateString(undefined, { month: 'long', year: 'numeric' })); pv.type = nx.type = 'button'; pv.setAttribute('aria-label', 'Previous month'); nx.setAttribute('aria-label', 'Next month'); nx.disabled = ym >= today.slice(0, 7);
      var shift = function (k) { var y = +ym.slice(0, 4), m = +ym.slice(5, 7) - 1 + k; var nd = new Date(Date.UTC(y, m, 1)); monthOf[h.id] = nd.toISOString().slice(0, 7); render(); var again = document.querySelector('[data-hid="' + h.id + '"]'); if (again) again.open = true; };
      pv.onclick = function () { shift(-1); }; nx.onclick = function () { shift(1); }; nav.appendChild(pv); nav.appendChild(ml); nav.appendChild(nx); det.appendChild(nav);
      var cal = el('div', 'cal'); ['M', 'T', 'W', 'T', 'F', 'S', 'S'].forEach(function (x) { cal.appendChild(el('span', 'dh', x)); });
      H.monthGrid(ym).forEach(function (wkRow) { wkRow.forEach(function (day) { if (!day) { cal.appendChild(el('span')); return; } var b = el('button', (h.dates.indexOf(day) >= 0 ? 'on' : '') + ((h.skips || []).indexOf(day) >= 0 ? ' sk' : '') + (H.sched(opt(h), day) ? '' : ' rest') + ((h.notes || {})[day] ? ' nt' : ''), String(+day.slice(8))); b.type = 'button'; b.disabled = day > today; b.title = day + ((h.notes || {})[day] ? ': ' + h.notes[day] : ''); b.onclick = function () { H.toggle(h.dates, day); save(); render(); var a2 = document.querySelector('[data-hid="' + h.id + '"]'); if (a2) a2.open = true; }; cal.appendChild(b); }); });
      det.appendChild(cal);
      if (h.kind !== 'quit') { var wsx = H.weekdayStats(h.dates, today, 84, opt(h)), wchart = el('div', 'wchart'); wsx.forEach(function (x, i) { var c = el('div'), bar = el('i'); bar.style.height = (x.rate || 0) + '%'; c.title = DN[i] + ': ' + (x.rate == null ? 'rest day' : x.rate + '% of the last 12 weeks'); c.appendChild(bar); c.appendChild(el('span', '', DN[i][0])); wchart.appendChild(c); }); det.appendChild(el('p', 'note', 'How often you did it on each weekday (12 weeks):')); det.appendChild(wchart); var worst = wsx.map(function (x, i) { return { i: i, r: x.rate }; }).filter(function (x) { return x.r != null; }).sort(function (a, b) { return a.r - b.r; })[0]; if (worst && worst.r < 60 && h.dates.length > 6) det.appendChild(el('p', 'note', DN[worst.i] + ' is your hardest day for this habit. Plan it earlier on ' + DN[worst.i] + 's.')); }
      det.appendChild(heat);
      var notes = Object.keys(h.notes || {}).sort().reverse().slice(0, 5); if (notes.length) { var nl = el('ul', 'notes'); notes.forEach(function (d) { nl.appendChild(el('li', '', d + ': ' + h.notes[d])); }); det.appendChild(nl); }
      det.setAttribute('data-hid', h.id);
      var row = el('div', 'row'), up = el('button', '', '↑ Move up'), del = el('button', '', 'Delete habit'), ren = el('button', '', 'Rename'), arc = el('button', '', h.archived ? 'Bring back' : 'Archive');
      [up, del, ren, arc].forEach(function (b) { b.type = 'button'; }); up.disabled = idx === 0; arc.onclick = function () { h.archived = !h.archived; save(); render(); }; row.appendChild(arc);
      up.onclick = function () { habits.splice(idx - 1, 0, habits.splice(idx, 1)[0]); save(); render(); };
      ren.onclick = function () { var n = window.prompt('New name', h.name); if (n && n.trim()) { h.name = n.trim().slice(0, 60); save(); render(); } };
      del.onclick = function () { if (window.confirm('Delete "' + h.name + '" and its ' + h.dates.length + ' check-ins?')) { habits.splice(idx, 1); save(); render(); } };
      row.appendChild(up); row.appendChild(ren); row.appendChild(del); det.appendChild(row); box.appendChild(det); list.appendChild(box);
    });
  }
  function overview(today) {
    var live = habits.filter(function (h) { return !h.archived && h.kind !== 'quit'; }), perfect = 0;
    for (var i = 0; i < 30; i++) { var d = H.addDays(today, -i), dd = live.filter(function (h) { return H.sched(opt(h), d); }); if (dd.length && dd.every(function (h) { return h.dates.indexOf(d) >= 0; })) perfect++; }
    var ws = H.weekStart(today); $('oPerfect').textContent = perfect; $('oChecks').textContent = live.reduce(function (a, h) { return a + h.dates.filter(function (x) { return x >= ws && x <= today; }).length; }, 0);
    $('oBest').textContent = live.reduce(function (a, h) { return Math.max(a, stat(h, today).best); }, 0);
    var weak = live.map(function (h) { return { h: h, s: H.strength(h.dates, today, opt(h)) }; }).sort(function (a, b) { return a.s - b.s; })[0];
    $('oTip').textContent = live.length > 1 && weak ? 'Weakest right now: ' + weak.h.emoji + ' ' + weak.h.name + ' (strength ' + weak.s + '%). Make it smaller or tie it to something you already do.' : '';
  }
  function addHabit(o) { habits.push({ id: Date.now().toString(36) + habits.length, name: o.name, emoji: o.emoji || '✅', goal: o.goal || 7, dates: [], kind: o.kind || 'build', target: o.kind === 'count' ? Math.max(2, Math.min(50, o.target || 8)) : undefined, days: o.days && o.days.length < 7 ? o.days : undefined, cat: o.cat || '', start: H.local() }); save(); render(); }
  $('kind').onchange = function () { $('tgtF').hidden = $('kind').value !== 'count'; };
  $('addf').onsubmit = function (e) { e.preventDefault(); var n = $('name').value.trim(); if (!n) return; var days = Array.prototype.filter.call(document.querySelectorAll('.days input'), function (c) { return c.checked; }).map(function (c) { return +c.value; }); if (!days.length) { $('summary').textContent = 'Pick at least one day.'; return; } addHabit({ name: n.slice(0, 60), emoji: $('emoji').value.trim() || '✅', goal: Math.min(+$('goal').value, days.length), kind: $('kind').value, target: +$('target').value, days: days, cat: $('cat').value.trim().slice(0, 20) }); $('name').value = ''; };
  TPL.forEach(function (t) { var b = el('button', 'chip', t.e + ' ' + t.n); b.type = 'button'; b.onclick = function () { if (habits.some(function (h) { return h.name === t.n; })) { $('summary').textContent = 'You already track ' + t.n + '.'; return; } addHabit({ name: t.n, emoji: t.e, kind: t.k, target: t.t, cat: t.c, days: t.d, goal: t.d ? t.d.length : 7 }); }; $('tpl').appendChild(b); });
  $('filter').onchange = render; $('onlyDue').onchange = render; $('showArch').onchange = render;
  $('shareTxt').onclick = function () { var today = H.local(), lines = habits.filter(function (h) { return !h.archived; }).map(function (h) { if (h.kind === 'quit') return h.emoji + ' ' + h.name + ': ' + H.clean(h.dates, h.start || today, today) + ' days clean'; var ok = h.dates.indexOf(today) >= 0; return (ok ? '✅ ' : due(h, today) ? '⬜ ' : '💤 ') + h.emoji + ' ' + h.name + (h.kind === 'count' ? ' (' + ((h.counts || {})[today] || 0) + '/' + h.target + ')' : '') + ' · 🔥' + stat(h, today).current; }), t = 'My habits today\n' + lines.join('\n');
    var done = function () { $('bmsg').textContent = 'Summary copied.'; }; if (navigator.clipboard) navigator.clipboard.writeText(t).then(done, function () { window.prompt('Copy this', t); }); else window.prompt('Copy this', t); };
  $('csv').onclick = function () { download('habits.csv', H.toCSV(habits), 'text/csv'); };
  $('json').onclick = function () { download('habits-backup.json', JSON.stringify({ app: 'habit-tracker', v: 1, habits: habits }, null, 1), 'application/json'); };
  $('restore').onchange = function () {
    var f = this.files[0]; if (!f) return; var rd = new FileReader();
    rd.onload = function () { try { var d = JSON.parse(rd.result), hs = d && d.habits; if (!Array.isArray(hs) || !hs.every(function (h) { return typeof h.name === 'string' && Array.isArray(h.dates); })) throw 0; habits = hs.map(function (h) { return { id: String(h.id || Math.random()), name: h.name.slice(0, 60), emoji: String(h.emoji || '✅').slice(0, 4), goal: Math.min(7, Math.max(1, +h.goal || 7)), dates: h.dates.filter(function (x) { return /^\d{4}-\d\d-\d\d$/.test(x); }).sort(), kind: ['build', 'count', 'quit'].indexOf(h.kind) >= 0 ? h.kind : 'build', target: h.target ? Math.max(2, Math.min(50, +h.target || 8)) : undefined, counts: h.counts && typeof h.counts === 'object' ? h.counts : undefined, days: Array.isArray(h.days) ? h.days.filter(function (x) { return x >= 0 && x <= 6; }) : undefined, skips: Array.isArray(h.skips) ? h.skips : undefined, notes: h.notes && typeof h.notes === 'object' ? h.notes : undefined, cat: String(h.cat || '').slice(0, 20), archived: !!h.archived, start: h.start }; }); save(); render(); $('bmsg').textContent = 'Restored ' + habits.length + ' habits.'; } catch (e) { $('bmsg').textContent = 'That file is not a habit backup.'; } };
    rd.readAsText(f);
  };
  render();
})();
