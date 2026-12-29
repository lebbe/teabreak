// The window where a piece is made: a piano roll. Keys and mouse as in Ableton Live. What a change does to the notes is in song.js.
import * as S from './song.js';
import { BAR, KEYS } from './score.js';
import { $, css, px, clamp, touchy, copying, loose, slide, brace, ALT, CMD, HELD } from './hands.js';
const HITS = ['Kick', 'Clap', 'Hat', 'Shaker', 'Snare', 'Crash'];
export function roll(app) {
  let sel = [], held = null, marker = 0, loop = null, grid = 2, drag = null, zoom = 0, before = null, tapped = null, shown = '';
  const draw = { notes: touchy, drums: true }, clip = (s = app.score) => s.clips[app.at.clip], isDrums = () => !!clip().drums, mode = () => isDrums() ? 'drums' : 'notes', range = () => S.range(clip()), last = () => S.size(clip()), rows = () => range()[1] - range()[0] + 1, pane = $('roll');
  const put = (s, notes) => ({ ...s, clips: { ...s.clips, [app.at.clip]: { ...clip(s), notes } } });
  const change = (got, as) => { if (!got || got.notes === clip().notes) return; const b = app.snap(); sel = got.sel; app.commit(put(app.score, got.notes), { before: b, as }); };
  const say = (n = sel[0]) => n && app.player.hear(app.at.inst, n.p, n.v), hint = app.hint;
  const act = {
    bin() { if (sel.length) change(S.remove(clip(), sel)); }, copy() { if (sel.length) { held = S.pick(clip(), sel); app.toast(`${sel.length} ${sel.length > 1 ? 'notes' : 'note'} copied`); } }, cut() { if (sel.length) { held = S.pick(clip(), sel); marker = Math.min(...sel.map(n => n.at)); act.bin(); } },
    paste() { if (!held) return; const got = S.paste(clip(), held, marker); if (!got) return app.toast(held.drums !== isDrums() ? 'Drums and notes do not mix' : 'No room here'); const to = marker + held.long; change(got); setMarker(to); reveal(got.sel); }, // the marker moves on, so the next paste comes after
    double() { if (!sel.length) return app.toast('Select some notes first'); const c = S.pick(clip(), sel), got = S.paste(clip(), c, Math.min(...sel.map(n => n.at)) + c.long); if (!got) return app.toast('No room after the last bar'); change(got); reveal(got.sel); },
    all() { sel = [...clip().notes]; notes(); tools(); }, none() { sel = []; notes(); tools(); }, rest() { const s = new Set(sel); sel = clip().notes.filter(n => !s.has(n)); notes(); tools(); },
    up(dp) { change(S.move(clip(), sel, 0, dp), 'up'); say(); reveal(sel); }, over(dt) { change(S.move(clip(), sel, dt, 0), 'over'); reveal(sel); }, longer(by) { change(S.stretch(clip(), sel, by), 'long'); }, louder(by) { change(S.louder(clip(), sel, by), 'loud'); say(); if (sel[0]) app.toast(`Loudness ${Math.round((sel[0].v ?? 1) * 100)} %`); },
    loop() { if (!sel.length) loop = null; else loop = [Math.floor(Math.min(...sel.map(n => n.at)) / 4) * 4, Math.ceil(Math.max(...sel.map(n => n.at + n.len)) / 4) * 4]; looped(); },
    draw() { draw[mode()] = !draw[mode()]; tools(); }, grid(d) { const l = [1, 2, 4, 8, 16]; grid = l[clamp(l.indexOf(grid) + d, 0, 4)]; paper(); tools(); }
  };
  const looped = () => { ruler(); app.player.fresh(); };
  function setMarker(at, sound) { marker = clamp(at, 0, last() - 1); place(); if (sound && app.player.on) app.player.play(app.base() + marker); }

  // ---- the screen ----
  const sizeC = () => px('--c'), sizeR = () => px('--r'), side = () => $('keys').offsetWidth, fit = () => (pane.clientWidth - side()) / last(), least = () => Math.max(touchy ? 11 : 7, fit());
  function measure() { const room = pane.clientHeight - $('ruler').offsetHeight - 1; css('--n', last()); css('--rows', rows()); css('--c', `${zoom ? Math.max(zoom, fit()) : least()}px`); css('--r', `${isDrums() ? clamp(Math.floor(room / rows()), 36, 84) : touchy ? 24 : 18}px`); }
  function frame() {
    const c = clip(), f = app.at.clip + rows(); document.body.classList.toggle('drums', isDrums()); css('--tone', app.color(app.at.clip)); marker = Math.min(marker, last() - 1); if (loop && loop[1] > last()) loop = null; const all = new Set(c.notes); sel = sel.filter(n => all.has(n)); measure();
    if (shown !== f) { shown = f; keys(); measure(); const mid = c.notes.length ? c.notes.reduce((a, n) => a + n.p, 0) / c.notes.length : isDrums() ? 2 : 74; pane.scrollTop = (range()[1] - mid + .5) * sizeR() - (pane.clientHeight - $('ruler').offsetHeight) / 2; pane.scrollLeft = 0; }
    paper(); ruler(); chords(); notes(); tools();
  }
  // Not buttons, and no :active or pointer in the style: a phone pulls a finger over to what looks like a button, and would take it from the first notes
  function keys() { const [lo, hi] = range(); $('keys').innerHTML = Array.from({ length: hi - lo + 1 }, (_, i) => { const p = hi - i, name = isDrums() ? HITS[p] : S.nameOf(p); return `<div data-p="${p}" class="${name.includes('#') ? 'black' : ''}">${name}</div>`; }).join(''); }
  // The paper shows what fits: notes outside the key are grey, and in every bar the notes of its chord are yellow
  function paper() {
    const [lo, hi] = range(), { key } = app.score, h = rows(), w = last(), r = []; const box = (x, y, l, f) => r.push(`<rect x="${x}" y="${y}" width="${l}" height="1" fill="${f}"/>`);
    if (isDrums()) for (let y = 0; y < h; y++) box(0, y, w, y % 2 ? '#fff' : '#f3f0fa'); else for (let p = lo; p <= hi; p++) if (!S.inKey(key, p)) box(0, hi - p, w, '#dfd9ec');
    if (!isDrums()) clip().chords.forEach((c, b) => { const t = S.tones(key, c); for (let p = lo; p <= hi; p++) { const i = t.indexOf(p % 12); if (i >= 0) box(b * BAR, hi - p, BAR, i ? '#fff3bd' : '#ffe682'); } });
    const lines = (every, skip, color, width) => { let d = ''; for (let x = every; x < w; x += every) if (!skip || x % skip) d += `M${x} 0V${h}`; return `<path d="${d}" stroke="${color}" stroke-width="${width}"/>`; }; let across = ''; for (let y = 1; y < h; y++) across += `M0 ${y}H${w}`;
    $('paper').innerHTML = `<svg viewBox="0 0 ${w} ${h}" preserveAspectRatio="none" shape-rendering="crispEdges">${r.join('')}<path d="${across}" stroke="#1c12351c" stroke-width="1"/>${grid < 4 ? lines(grid, 4, '#1c123526', 1) : ''}${grid <= 4 ? lines(4, 16, '#1c12355c', 1) : lines(grid, 16, '#1c12355c', 1)}${lines(16, 0, '#1c1235', 2)}</svg>`;
  }
  const x = n => `calc(var(--c)*${n})`;
  // The same elements are used again and never taken away: a phone lets go of a finger when what it touched is gone
  function notes() {
    const s = new Set(sel), hi = range()[1], c = sizeC(), to = $('notes'), list = clip().notes; while (to.children.length < list.length) { const el = document.createElement('div'); el.dataset.i = to.children.length; to.append(el); }
    [...to.children].forEach((el, i) => { const n = list[i]; el.hidden = !n; if (!n) return; el.className = s.has(n) ? 'n sel' : 'n'; el.style.opacity = !n.v || n.v === 1 ? '' : clamp(.35 + n.v * .65, .4, 1); el.classList.toggle('loud', n.v > 1); el.style.left = x(n.at); el.style.top = `calc(var(--r)*${hi - n.p})`; el.style.width = x(n.len); const t = !isDrums() && c * n.len > 34 ? S.nameOf(n.p) : ''; if (el.textContent !== t) el.textContent = t; });
  }
  function ruler() { const [a, b] = loop || [0, last()]; $('brace').style.left = x(a); $('brace').style.width = x(b - a); $('bars').innerHTML = Array.from({ length: last() / 4 }, (_, i) => i % 4 ? `<i style="left:${x(i * 4)}"></i>` : `<b style="left:${x(i * 4)}">${i / 4 + 1}</b>`).join(''); place(); }
  function place() { $('marker').style.left = $('flag').style.left = x(marker); }
  function chords() {
    const { key } = app.score, c = clip(), now = `${c.chords}${key}`; if (chords.was === now) return; chords.was = now; if (!c.chords) { $('chords').innerHTML = ''; return; } const opt = (k, on) => `<option${k === on ? ' selected' : ''}>${k}</option>`, fits = k => S.inKey(key, KEYS.indexOf(k)) && S.inKey(key, KEYS.indexOf(k) + 7);
    $('chords').innerHTML = c.chords.map((k, b) => `<select data-b="${b}" aria-label="Chord in bar ${b + 1}" style="left:calc(var(--c)*${b * BAR} + 3px);width:calc(var(--c)*16 - 6px)"><optgroup label="Fits the song">${KEYS.filter(fits).map(q => opt(q, k)).join('')}</optgroup><optgroup label="Others">${KEYS.filter(q => !fits(q)).map(q => opt(q, k)).join('')}</optgroup></select>`).join('');
  }
  function tools() { const d = draw[mode()]; if (app.view !== 'piece') return; document.body.classList.toggle('drawing', d); $('draw').classList.toggle('on', d); $('draw').setAttribute('aria-pressed', d); $('step').value = grid; $('bin').disabled = $('copy').disabled = !sel.length; tell(); }
  function tell() { hint(sel.length ? `${isDrums() ? 'Arrows move.' : 'Arrows move, Shift+arrows for octave and length.'} ${CMD}↑↓ for loudness. ${ALT}-drag copies.` : draw[mode()] ? isDrums() ? 'Click to put in a hit, click again to take it away. B to select instead.' : 'Click or drag to draw. Click a note to delete it. B to select instead.' : 'Double-click for a new note. Drag to select. Yellow always fits.'); }
  function reveal(l) { if (!l.length) return; const c = sizeC(), a = Math.min(...l.map(n => n.at)) * c, b = Math.max(...l.map(n => n.at + n.len)) * c, see = pane.clientWidth - side(); if (a < pane.scrollLeft || b > pane.scrollLeft + see) pane.scrollLeft = b - a > see ? a : a < pane.scrollLeft ? a - 20 : b - see + 20; const r = sizeR(), top = (range()[1] - Math.max(...l.map(n => n.p))) * r, tall = pane.clientHeight - $('ruler').offsetHeight; if (top < pane.scrollTop) pane.scrollTop = top; else if (top + r > pane.scrollTop + tall) pane.scrollTop = top + r - tall; }
  // Zoom around a point on the screen, which stays where it is
  function zoomTo(c, at = side() + (pane.clientWidth - side()) / 2) { const old = sizeC(), n = (pane.scrollLeft + at - side()) / old; zoom = clamp(c, fit(), 64); measure(); notes(); pane.scrollLeft = n * sizeC() - at + side(); }
  // The line that shows where the song is, and the keys that sound
  function turn(at) {
    $('head').hidden = at === null; for (const k of $('keys').querySelectorAll('.lit')) k.classList.remove('lit'); if (at === null) return;
    const to = at * sizeC(), see = pane.clientWidth - side(); $('head').style.transform = `translateX(${to}px)`; if (!drag && see < last() * sizeC() - 2 && (to < pane.scrollLeft || to > pane.scrollLeft + see - 12)) pane.scrollLeft = to - 12; for (const n of clip().notes) if (at >= n.at && at < n.at + n.len) $('keys').querySelector(`[data-p="${n.p}"]`)?.classList.add('lit');
  }

  // ---- hands ----
  const spot = e => { const r = $('grid').getBoundingClientRect(); return { x: clamp((e.clientX - r.left) / sizeC(), 0, last() - .001), y: (e.clientY - r.top) / sizeR(), get p() { return clamp(range()[1] - Math.floor(this.y), ...range()); } }; };
  // As in Live: a note sticks to the lines of the grid, and also to its own distance from them, so that a groove is kept
  const snap = (at, by, g) => { const a = Math.round((at + by) / g) * g - at, b = Math.round(by / g) * g; return Math.abs(a - by) <= Math.abs(b - by) ? a : b; };
  const edge = (e, el) => { if (isDrums()) return ''; const r = el.getBoundingClientRect(), zone = Math.min(e.pointerType === 'touch' ? 18 : 9, r.width / 3); return e.clientX > r.right - zone ? 'right' : e.clientX < r.left + zone * .7 && e.pointerType !== 'touch' ? 'left' : ''; };
  const cell = q => Math.floor(q.x / grid) * grid, fresh = q => ({ at: cell(q), len: isDrums() ? 1 : grid, p: q.p }), preview = (got, base = drag.base) => { app.score = put(base, got.notes); sel = got.sel; notes(); };
  const where = n => `${isDrums() ? HITS[n.p] : S.nameOf(n.p)} · bar ${Math.floor(n.at / BAR) + 1}, beat ${Math.floor(n.at % BAR / 4) + 1}${n.at % 4 ? ` +${n.at % 4}/16` : ''}${isDrums() ? '' : ` · ${n.len}/16 long`}`;

  $('grid').addEventListener('pointerdown', e => {
    if (e.button || drag) return; app.player.wake(); const el = e.target.closest('.n'), n = el && clip().notes[+el.dataset.i], q = spot(e), touch = e.pointerType === 'touch', now = performance.now(), twice = tapped && now - tapped.t < 380 && Math.hypot(e.clientX - tapped.x, e.clientY - tapped.y) < (touch ? 24 : 6) && tapped.on === (n || null);
    drag = { base: app.score, snap: app.snap(), sel0: sel, x: e.clientX, y: e.clientY, q, n, touch, id: e.pointerId, e, moved: false, twice }; tapped = null; const pen = draw[mode()];
    if (!touch) e.preventDefault(); document.activeElement?.blur(); if (!touch || n) $('grid').setPointerCapture(e.pointerId);
    if (n) {
      if (twice && !pen && !touch) { drag.kind = 'done'; const got = S.remove(clip(), [n]); drag = null; change(got); return; }
      if (pen && isDrums() && !touch) { drag.kind = 'erase'; preview(S.remove(clip(), [n])); drag.moved = true; return; }
      drag.kind = edge(e, el) || 'move'; const had = sel.includes(n); drag.had = had; if (e.shiftKey && !pen) { sel = had ? sel.filter(o => o !== n) : [...sel, n]; if (had) drag.kind = 'done'; } else if (!had) sel = touch && !pen ? [...sel, n] : [n]; if (touch) drag.group = had ? sel : [n]; notes(); tools(); if (!pen) say(n); return;
    }
    if (touch) { drag.kind = 'tap'; return; } // it may still turn out to be a scroll
    if (pen) { drag.kind = 'paint'; drag.moved = true; drag.row = q.p; paint(q); return; }
    if (twice) { drag.kind = 'new'; drag.moved = true; const f = drag.f = fresh(q); preview(S.add(clip(), f)); say(f); hint(where(f)); return; }
    drag.kind = 'box'; drag.keep = e.shiftKey ? sel : []; sel = drag.keep; setMarker(Math.min(cell(q), last() - 1), true); notes(); tools();
  });
  function paint(q) { const f = fresh(q); if (isDrums()) f.p = drag.row; if (drag.f && drag.f.at === f.at && drag.f.p === f.p) return; const newP = drag.f?.p !== f.p; drag.f = f; const got = S.add(clip(), f); preview({ notes: got.notes, sel: [] }, app.score); if (newP || isDrums()) say(f); hint(where(f)); }
  function pull(e) {
    const d = drag; d.e = e; const px = e.clientX - d.x, py = e.clientY - d.y; if (!d.moved && Math.hypot(px, py) < (d.touch ? 8 : 3)) return; const q = spot(e), g = loose(e) ? 1 : grid;
    if (d.kind === 'paint') return paint(q); if (d.kind === 'erase') { const hit = clip().notes.filter(n => n.p === d.n.p && n.at === Math.floor(q.x)); if (hit.length) preview(S.remove(clip(), hit), app.score); return; }
    if (!d.moved) { d.moved = true; if (d.group) sel = d.group; d.sel = sel; } // what was only touched is now taken along
    if (d.kind === 'box') { const a = Math.min(q.x, d.q.x), b = Math.max(q.x, d.q.x), hi = range()[1], t = Math.min(q.y, d.q.y), u = Math.max(q.y, d.q.y), box = $('box'); box.hidden = false; Object.assign(box.style, { left: x(a), width: x(b - a), top: `${t * sizeR()}px`, height: `${(u - t) * sizeR()}px` }); const under = clip().notes.filter(n => n.at < b && n.at + n.len > a && hi - n.p < u && hi - n.p + 1 > t); sel = [...new Set([...d.keep, ...under])]; return notes(); }
    if (d.kind === 'new') { const to = Math.max(d.f.at + 1, isDrums() ? 0 : Math.ceil(q.x / g) * g), f = { ...d.f, len: isDrums() ? 1 : Math.min(to, last()) - d.f.at }; preview(S.add(clip(d.base), f)); return hint(where(f)); }
    const dx = q.x - d.q.x, base = clip(d.base); let got;
    if (d.kind === 'right') got = S.stretch(base, d.sel, snap(d.n.at + d.n.len, dx, g)); else if (d.kind === 'left') got = S.stretch(base, d.sel, snap(d.n.at, dx, g), true);
    else if (d.kind === 'move') { let dt = snap(d.n.at, dx, g), dp = d.q.p - q.p; dp = -dp; if (e.shiftKey) Math.abs(px) > Math.abs(py) ? dp = 0 : dt = 0; got = S.move(base, d.sel, dt, dp, copying(e)); }
    if (!got) return; const i = [...d.sel].sort((a, b) => a.at - b.at).indexOf(d.n); preview(got); const n = got.sel[i] || got.sel[0]; if (n) { if (n.p !== (d.p ?? d.n.p)) say(n); d.p = n.p; hint(where(n)); }
  }
  // Near the side of the roll it scrolls along, for as long as the finger is held there
  function creep() { if (!drag?.moved || drag.kind === 'done') return; const r = pane.getBoundingClientRect(), { clientX: cx, clientY: cy } = drag.e, top = r.top + $('ruler').offsetHeight, by = [cx > r.right - 22 ? 9 : cx < r.left + side() + 14 ? -9 : 0, cy > r.bottom - 14 ? 6 : cy < top + 10 ? -6 : 0], old = [pane.scrollLeft, pane.scrollTop]; pane.scrollLeft += by[0]; pane.scrollTop += by[1]; if (old[0] !== pane.scrollLeft || old[1] !== pane.scrollTop) pull(drag.e); }
  setInterval(creep, 16);
  addEventListener('pointermove', e => { if (app.view !== 'piece') return; if (drag && e.pointerId === drag.id) pull(e); else if (!drag && e.pointerType !== 'touch') { const el = e.target.closest?.('.n'); if (el) el.classList.toggle('edge', !!edge(e, el)); } });
  addEventListener('pointerup', e => {
    app.player.wake(); const d = drag; if (!d || e.pointerId !== d.id) return; drag = null; $('box').hidden = true; const pen = draw[mode()];
    if (!d.moved) {
      if (d.kind !== 'done') tapped = { t: performance.now(), x: d.x, y: d.y, on: d.n || null };
      if (d.kind === 'tap') { if (pen || d.twice) { tapped = null; const f = fresh(d.q); change(S.add(clip(), f)); sel = []; notes(); tools(); say(f); } else { sel = []; setMarker(cell(d.q), true); notes(); tools(); } return; }
      if (d.n && d.kind !== 'done') { if (pen) { sel = d.sel0.filter(o => o !== d.n); return change(S.remove(clip(), [d.n])); } if (d.touch) { if (d.had) sel = sel.filter(o => o !== d.n); } else if (d.had && !e.shiftKey) sel = [d.n]; notes(); tools(); }
      return tools();
    }
    if (d.kind === 'box') return tools(); if (app.score === d.base || JSON.stringify(clip().notes) === JSON.stringify(clip(d.base).notes)) { app.score = d.base; sel = d.sel || d.sel0; frame(); return; } app.commit(app.score, { before: d.snap });
  });
  // Escape, or the phone takes the finger for something else: as if nothing had happened
  function cancel() { const d = drag; if (!d) return false; drag = null; $('box').hidden = true; app.score = d.base; sel = d.sel0; notes(); tools(); return true; }
  $('grid').addEventListener('contextmenu', e => e.preventDefault());

  $('keys').addEventListener('pointerdown', e => { const b = e.target.closest('[data-p]'); if (!b) return; app.player.wake(); app.player.hear(app.at.inst, +b.dataset.p); if (e.shiftKey) { const l = clip().notes.filter(n => n.p === +b.dataset.p), all = l.every(n => sel.includes(n)); sel = all ? sel.filter(n => !l.includes(n)) : [...new Set([...sel, ...l])]; notes(); tools(); } });
  const along = el => q => clamp((q.clientX - el.getBoundingClientRect().left) / sizeC(), 0, last());
  slide($('bars'), along($('bars')), at => { const set = v => { if (v !== null) setMarker(Math.floor(v / grid) * grid); else if (app.player.on) app.player.play(app.base() + marker); }; set(at); return set; });
  brace($('loop'), along($('loop')), { get: () => loop || [0, last()], set: l => { loop = l[0] === 0 && l[1] === last() ? null : l; looped(); }, unit: 4, last, size: sizeC, clear: () => { loop = null; looped(); } });
  $('chords').addEventListener('change', e => { const next = S.chord(clip(), +e.target.dataset.b, e.target.value), b = app.snap(); e.target.blur(); sel = []; app.commit({ ...app.score, clips: { ...app.score.clips, [app.at.clip]: next } }, { before: b }); });
  $('step').onchange = e => { grid = +e.target.value; e.target.blur(); paper(); tools(); };

  function key(e, k, cmd) {
    if (drag) { if (HELD.includes(k)) pull({ clientX: drag.e.clientX, clientY: drag.e.clientY, shiftKey: e.shiftKey, ctrlKey: e.ctrlKey, altKey: e.altKey, metaKey: e.metaKey }); return () => {}; }
    const any = sel.length > 0, fine = loose(e) && !e.key.startsWith('ArrowU') && !e.key.startsWith('ArrowD') ? 1 : grid, sideways = d => any ? e.shiftKey ? act.longer(d * fine) : act.over(d * fine) : setMarker(clamp(d > 0 ? (Math.floor(marker / fine) + 1) * fine : (Math.ceil(marker / fine) - 1) * fine, 0, last() - fine), true), upward = d => any && (cmd ? act.louder(d * .1) : act.up(e.shiftKey && !isDrums() ? d * 12 : d));
    const f = { Delete: act.bin, Backspace: act.bin, ArrowLeft: () => sideways(-1), ArrowRight: () => sideways(1), ArrowUp: () => upward(1), ArrowDown: () => upward(-1), Home: () => { setMarker(0, true); pane.scrollLeft = 0; }, End: () => { setMarker(last() - grid, true); pane.scrollLeft = 1e6; } };
    const plain = { b: act.draw, '+': () => zoomTo(sizeC() * 1.25), '-': () => zoomTo(sizeC() / 1.25), w: () => zoomTo(0), x: () => { if (before) { zoomTo(before[0]); pane.scrollLeft = before[1]; before = null; } }, z: () => { if (!any) return; const a = Math.min(...sel.map(n => n.at)), b = Math.max(...sel.map(n => n.at + n.len)); before ||= [sizeC(), pane.scrollLeft]; zoomTo((pane.clientWidth - side()) / (b - a + 2)); pane.scrollLeft = (a - 1) * sizeC(); } };
    const held = { c: act.copy, x: act.cut, v: act.paste, d: act.double, a: e.shiftKey ? act.rest : act.all, l: act.loop, u: () => any && change(S.quantize(clip(), sel, grid)), e: () => any && change(S.chop(clip(), sel, grid)), 1: () => act.grid(-1), 2: () => act.grid(1) };
    return f[k] || (cmd ? held[k] || held[e.code.replace('Digit', '')] : e.altKey ? null : plain[k]);
  }
  return { act, frame, turn, cancel, key, zoomTo, tell, pull: e => drag && key(e, e.key), get busy() { return !!drag; }, get sel() { return sel; }, set sel(v) { sel = v; }, get marker() { return marker; }, get loop() { return loop || [0, last()]; }, get grid() { return grid; }, open() { sel = []; marker = 0; loop = null; tapped = null; zoom = 0; }, size: () => { measure(); notes(); }, zoom: f => zoomTo(sizeC() * f), wheel: e => zoomTo(sizeC() * Math.exp(-clamp(e.deltaY, -60, 60) * .008), e.clientX - pane.getBoundingClientRect().left), escape: () => cancel() || act.none() };
}
