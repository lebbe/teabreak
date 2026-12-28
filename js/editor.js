// The song editor: a piano roll for the songs of the game. Keys and mouse as in Ableton Live. What a change does to the notes is in song.js, how it sounds in player.js: here are the screen, the hands and the memory.
import { SONGS, BPM } from './music.js';
import { PIPES } from './sim.js';
import { Player } from './player.js';
import * as S from './song.js';
const $ = id => document.getElementById(id), { TRACKS, BAR } = S, COLOR = { lead: '#ff7a6e', low: '#5cb8f2', riff: '#ffab40', drums: '#7fd66b' }, HITS = ['Kick', 'Clap', 'Hat', 'Shaker'];
const mac = /Mac|iPhone|iPad/.test(navigator.platform), touchy = matchMedia('(pointer:coarse)').matches, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), CMD = mac ? '⌘' : 'Ctrl+', ALT = mac ? '⌥' : 'Ctrl';
const player = new Player(), copying = e => mac ? e.altKey : e.ctrlKey, loose = e => mac ? e.metaKey : e.altKey; // the same two keys as in Live: one copies while you drag, the other lets go of the grid

// ---- memory: the songs that have been changed, in this browser. Not in the same drawer as the game ----
const KEY = 'teabreak.songs', load = () => { try { const m = JSON.parse(localStorage.getItem(KEY)); return m && typeof m.songs === 'object' && m.songs ? m : { songs: {} }; } catch { return { songs: {} }; } };
let lost = false; const keep = f => { const m = load(); f(m); try { localStorage.setItem(KEY, JSON.stringify(m)); } catch { if (!lost) toast('This browser does not save. Export before you leave.'); lost = true; } }; // reads first, so that two open tabs do not wipe out each other
const first = id => S.open(SONGS[id], PIPES[id].name), fetchSong = id => { const s = load().songs[id]; return S.whole(s) ? s : SONGS[id] ? first(id) : null; };

let id, song, track = 'lead', sel = [], clip = null, marker = 0, grid = 2, drag = null, zoom = 0, before = null, tapped = null, solo = '';
const off = new Set(), draw = { lead: touchy, low: touchy, riff: touchy, drums: true }, books = new Map(), book = () => { if (!books.has(id)) books.set(id, { back: [], on: [] }); return books.get(id); };
const last = () => S.size(song), rows = () => TRACKS[track].hi - TRACKS[track].lo + 1, isDrums = () => !!TRACKS[track].drums;

// ---- changing ----
let tag = '', tagAt = 0;
// Every change ends here. was: how the song looked before a drag. as: changes of the same kind right after each other are undone together
function commit(next, nextSel, { was = song, wasSel = sel, as = '' } = {}) {
  const now = performance.now(), b = book(); if (!(as && as === tag && now - tagAt < 700)) { b.back.push({ song: was, sel: wasSel, track }); if (b.back.length > 300) b.back.shift(); } tag = as; tagAt = now; b.on = [];
  song = next; sel = nextSel; after();
}
function after() { keep(m => { m.songs[id] = song; m.open = id; }); if (player.loop[1] > last() || player.loop[0] >= last()) player.loop = [0, last()]; marker = Math.min(marker, last() - 1); player.use(song); frame(); }
const change = (got, as) => { if (got && got.notes !== song[track]) commit({ ...song, [track]: got.notes }, got.sel, { as }); };
function travel(from, to) { if (drag) return; const b = book(), s = b[from].pop(); if (!s) return; b[to].push({ song, sel, track: s.track }); song = s.song; sel = s.sel; track = s.track; tag = ''; after(); } // also shows the instrument where it happened
const undo = () => travel('back', 'on'), redo = () => travel('on', 'back');
const say = (n = sel[0]) => n && player.hear(track, n.p);

const act = {
  bin() { if (sel.length) change(S.remove(track, song, sel)); },
  copy() { if (sel.length) { clip = S.pick(track, sel); toast(`${sel.length} ${sel.length > 1 ? 'notes' : 'note'} copied`); } }, cut() { if (sel.length) { clip = S.pick(track, sel); marker = Math.min(...sel.map(n => n.at)); act.bin(); } },
  paste() { if (!clip) return; const got = S.paste(track, song, clip, marker); if (!got) return toast(clip.drums !== isDrums() ? 'Drums and notes do not mix' : 'No room here'); const to = marker + clip.long; change(got); setMarker(Math.min(to, last() - 1)); reveal(got.sel); }, // the marker moves on, so the next paste comes after
  double() { if (!sel.length) return toast('Select some notes first'); const c = S.pick(track, sel), at = Math.min(...sel.map(n => n.at)) + c.long, got = S.paste(track, song, c, at); if (!got) return toast('No room after the last bar'); change(got); reveal(got.sel); },
  all() { sel = [...song[track]]; notes(); tools(); }, none() { sel = []; notes(); tools(); }, rest() { const s = new Set(sel); sel = song[track].filter(n => !s.has(n)); notes(); tools(); },
  up(dp) { change(S.move(track, song, sel, 0, dp), 'up'); say(); }, over(dt) { change(S.move(track, song, sel, dt, 0), 'over'); reveal(sel); }, longer(by) { change(S.stretch(track, song, sel, by), 'long'); },
  loop() { if (!sel.length) { player.loop = [0, last()]; return ruler(); } const a = Math.min(...sel.map(n => n.at)), b = Math.max(...sel.map(n => n.at + n.len)); player.loop = [Math.floor(a / 4) * 4, Math.ceil(b / 4) * 4]; ruler(); },
  draw() { draw[track] = !draw[track]; tools(); }, grid(d) { const l = [1, 2, 4, 8, 16]; grid = l[clamp(l.indexOf(grid) + d, 0, 4)]; paper(); tools(); },
  // Play from the red marker and stop there again. Shift goes on from where it stopped
  play(on) { if (player.on) player.stop(); else player.play(on ? player.left : player.game ? 0 : marker); tools(); wheel(); }, game() { const was = player.on; player.stop(); player.game = !player.game; player.left = 0; if (was || player.game) player.play(player.game ? 0 : marker); tools(); wheel(); }
};
function setMarker(at, sound) { marker = clamp(at, 0, last() - 1); place(); if (sound && player.on && !player.game) player.play(marker); }
function setTrack(t) { if (drag) return; track = t; sel = []; frame(); }
function mutes() { const L = { lead: '123', low: 'b', riff: 'g', drums: 'khcsr' }; player.mute(Object.keys(TRACKS).filter(t => solo ? t !== solo : off.has(t)).map(t => L[t]).join('')); }
function openSong(which) { player.stop(); const s = fetchSong(which); if (!s) which = 'sunny'; id = which; song = s || first(which); sel = []; marker = 0; player.loop = [0, last()]; player.game = false; player.left = 0; solo = ''; off.clear(); mutes(); player.use(song); keep(m => { m.open = id; }); list(); frame(); }
function newSong() { const have = load().songs; let n = 1; while (have[`song${n}`]) n++; const s = S.blank(`Song ${n}`); keep(m => { m.songs[`song${n}`] = s; }); books.delete(`song${n}`); openSong(`song${n}`); setTrack('lead'); toast('Bass, guitar and drums are ready. Add a melody!'); }

// ---- the screen ----
const css = (k, v) => document.documentElement.style.setProperty(k, v), roll = $('roll'), sizeC = () => parseFloat(document.documentElement.style.getPropertyValue('--c')), sizeR = () => parseFloat(document.documentElement.style.getPropertyValue('--r'));
const side = () => $('keys').offsetWidth, fit = () => (roll.clientWidth - side()) / last();
function measure() { const least = touchy ? 11 : 7, room = roll.clientHeight - $('ruler').offsetHeight - 1; css('--n', last()); css('--rows', rows()); css('--c', `${zoom ? Math.max(zoom, fit()) : Math.max(least, fit())}px`); css('--r', `${isDrums() ? clamp(Math.floor(room / 4), 40, 84) : clamp(Math.floor(room / rows()), touchy ? 24 : 17, 34)}px`); }
function frame() { document.body.classList.toggle('drums', isDrums()); css('--tone', COLOR[track]); const f = track + rows(); measure(); if (frame.was !== f) { frame.was = f; keys(); measure(); const mid = song[track].length ? song[track].reduce((a, n) => a + n.p, 0) / song[track].length : (TRACKS[track].lo + TRACKS[track].hi) / 2; roll.scrollTop = (TRACKS[track].hi - mid + .5) * sizeR() - (roll.clientHeight - $('ruler').offsetHeight) / 2; } paper(); ruler(); chords(); notes(); tabs(); tools(); }
// Not buttons, and no :active or pointer in the style: a phone pulls a finger over to what looks like a button, and would take it from the first notes
function keys() { const { lo, hi } = TRACKS[track]; $('keys').innerHTML = Array.from({ length: hi - lo + 1 }, (_, i) => { const p = hi - i, name = isDrums() ? HITS[p] : S.nameOf(p); return `<div data-p="${p}" class="${name.includes('#') ? 'black' : ''}">${name}</div>`; }).join(''); }
// The paper shows what fits: notes outside the key are grey, and in every bar the notes of its chord are yellow
function paper() {
  const { lo, hi } = TRACKS[track], h = rows(), w = last(), r = []; const box = (x, y, l, f) => r.push(`<rect x="${x}" y="${y}" width="${l}" height="1" fill="${f}"/>`);
  if (isDrums()) for (let y = 0; y < h; y++) box(0, y, w, y % 2 ? '#fff' : '#f3f0fa'); else for (let p = lo; p <= hi; p++) if (!S.inKey(song.key, p)) box(0, hi - p, w, '#dfd9ec');
  if (!isDrums()) song.chords.forEach((c, b) => { const t = S.tones(song.key, c); for (let p = lo; p <= hi; p++) { const i = t.indexOf(p % 12); if (i >= 0) box(b * BAR, hi - p, BAR, i ? '#fff3bd' : '#ffe682'); } });
  const lines = (every, skip, color, width) => { let d = ''; for (let x = every; x < w; x += every) if (!skip || x % skip) d += `M${x} 0V${h}`; return `<path d="${d}" stroke="${color}" stroke-width="${width}"/>`; }; let across = ''; for (let y = 1; y < h; y++) across += `M0 ${y}H${w}`;
  $('paper').innerHTML = `<svg viewBox="0 0 ${w} ${h}" preserveAspectRatio="none" shape-rendering="crispEdges">${r.join('')}<path d="${across}" stroke="#1c12351c" stroke-width="1"/>${grid < 4 ? lines(grid, 4, '#1c123526', 1) : ''}${grid <= 4 ? lines(4, 16, '#1c12355c', 1) : lines(grid, 16, '#1c12355c', 1)}${lines(16, 0, '#1c1235', 2)}</svg>`;
}
const x = n => `calc(var(--c)*${n})`;
// The same elements are used again and never taken away: a phone lets go of a finger when what it touched is gone
function notes() {
  const s = new Set(sel), hi = TRACKS[track].hi, c = sizeC(), to = $('notes'), list = song[track]; while (to.children.length < list.length) { const el = document.createElement('div'); el.dataset.i = to.children.length; to.append(el); }
  [...to.children].forEach((el, i) => { const n = list[i]; el.hidden = !n; if (!n) return; el.className = s.has(n) ? 'n sel' : 'n'; el.style.left = x(n.at); el.style.top = `calc(var(--r)*${hi - n.p})`; el.style.width = x(n.len); const t = !isDrums() && c * n.len > 34 ? S.nameOf(n.p) : ''; if (el.textContent !== t) el.textContent = t; });
}
function ruler() { const [a, b] = player.loop; $('brace').style.left = x(a); $('brace').style.width = x(b - a); $('bars').innerHTML = Array.from({ length: last() / 4 }, (_, i) => i % 4 ? `<i style="left:${x(i * 4)}"></i>` : `<b style="left:${x(i * 4)}">${i / 4 + 1}</b>`).join(''); place(); }
function place() { $('marker').style.left = $('flag').style.left = x(marker); }
function chords() {
  const now = song.chords.join() + song.key; if (chords.was === now) return; chords.was = now; const opt = (c, on) => `<option${c === on ? ' selected' : ''}>${c}</option>`, fits = c => S.inKey(song.key, S.KEYS.indexOf(c)) && S.inKey(song.key, S.KEYS.indexOf(c) + 7);
  $('chords').innerHTML = song.chords.map((c, b) => `<select data-b="${b}" aria-label="Chord in bar ${b + 1}" style="left:calc(var(--c)*${b * BAR} + 3px);width:calc(var(--c)*16 - 6px)"><optgroup label="Fits the song">${S.KEYS.filter(fits).map(k => opt(k, c)).join('')}</optgroup><optgroup label="Others">${S.KEYS.filter(k => !fits(k)).map(k => opt(k, c)).join('')}</optgroup></select>`).join('');
}
const EAR = '<svg viewBox="0 0 24 24"><path d="M4 9V15H8L13 19V5L8 9ZM17 9Q19 12 17 15"/></svg>', MUTE = '<svg viewBox="0 0 24 24"><path d="M4 9V15H8L13 19V5L8 9ZM17 10L21 14M21 10L17 14"/></svg>';
function tabs() { $('tabs').innerHTML = Object.entries(TRACKS).map(([t, { name }]) => { const quiet = solo ? solo !== t : off.has(t); return `<div class="tab${t === track ? ' now' : ''}${quiet ? ' off' : ''}" data-t="${t}"><button class="name" aria-pressed="${t === track}">${name}</button><button class="solo${solo === t ? ' on' : ''}" title="Only this (S)" aria-label="Only ${name}" aria-pressed="${solo === t}">S</button><button class="ear" title="Sound on or off" aria-label="${name} ${quiet ? 'off' : 'on'}">${quiet ? MUTE : EAR}</button></div>`; }).join(''); }
function tools() {
  const d = draw[track]; document.body.classList.toggle('drawing', d); $('draw').classList.toggle('on', d); $('draw').setAttribute('aria-pressed', d); $('step').value = grid; $('bin').disabled = $('copy').disabled = !sel.length; $('undo').disabled = !book().back.length; $('redo').disabled = !book().on.length; $('game').classList.toggle('on', player.game);
  $('play').innerHTML = player.on ? '<svg viewBox="0 0 24 24"><path d="M6 6H18V18H6Z"/></svg>' : '<svg viewBox="0 0 24 24"><path d="M7 4L20 12L7 20Z"/></svg>'; $('play').setAttribute('aria-label', player.on ? 'Stop' : 'Play'); hint();
}
function hint(text) { $('hint').textContent = text || (sel.length ? `${isDrums() ? 'Arrows' : 'Arrows move, Shift+arrows for octave and length.'} ${ALT}-drag copies. ${CMD}D duplicates.` : draw[track] ? isDrums() ? 'Click to put in a hit, click again to take it away. B to select instead.' : 'Click or drag to draw. Click a note to delete it. B to select instead.' : 'Double-click for a new note. Drag to select. Yellow always fits. Space plays.'); }
let gone; function toast(text) { $('toast').textContent = text; $('toast').classList.add('show'); clearTimeout(gone); gone = setTimeout(() => $('toast').classList.remove('show'), 2400); }
function list() { const m = load().songs, mine = Object.keys(m).filter(k => !SONGS[k] && S.whole(m[k])), o = (v, t) => { const q = new Option(t, v, v === id, v === id); return q.outerHTML; }; $('songs').innerHTML = `<optgroup label="In the game">${Object.keys(SONGS).map(k => o(k, PIPES[k].name)).join('')}</optgroup>${mine.length ? `<optgroup label="Yours">${mine.map(k => o(k, m[k].name)).join('')}</optgroup>` : ''}<option value="+">+ New song</option>`; $('songs').value = id; }
function reveal(l) { if (!l.length) return; const c = sizeC(), a = Math.min(...l.map(n => n.at)) * c, b = Math.max(...l.map(n => n.at + n.len)) * c, see = roll.clientWidth - side(); if (a < roll.scrollLeft || b > roll.scrollLeft + see) roll.scrollLeft = b - a > see ? a : a < roll.scrollLeft ? a - 20 : b - see + 20; const r = sizeR(), top = (TRACKS[track].hi - Math.max(...l.map(n => n.p))) * r, tall = roll.clientHeight - $('ruler').offsetHeight; if (top < roll.scrollTop) roll.scrollTop = top; else if (top + r > roll.scrollTop + tall) roll.scrollTop = top + r - tall; }
// Zoom around a point on the screen, which stays where it is
function zoomTo(c, px = side() + (roll.clientWidth - side()) / 2) { const old = sizeC(), at = (roll.scrollLeft + px - side()) / old; zoom = clamp(c, fit(), 64); if (zoom <= fit() * 1.01) zoom = fit() < (touchy ? 11 : 7) ? zoom : 0; measure(); notes(); roll.scrollLeft = at * sizeC() - px + side(); }
// The line that shows where the song is
let turning = false; function wheel() { if (!turning) { turning = true; requestAnimationFrame(turn); } }
function turn() {
  turning = false; $('head').hidden = !player.on; for (const k of $('keys').querySelectorAll('.lit')) k.classList.remove('lit'); if (!player.on) { if (!drag) hint(); return; }
  const at = player.at() % last(), px = at * sizeC(), see = roll.clientWidth - side(); $('head').style.transform = `translateX(${px}px)`; if (!drag && see < last() * sizeC() - 2 && (px < roll.scrollLeft || px > roll.scrollLeft + see - 12)) roll.scrollLeft = px - 12;
  for (const n of song[track]) if (at >= n.at && at < n.at + n.len) $('keys').querySelector(`[data-p="${n.p}"]`)?.classList.add('lit');
  if (player.game && !drag) { const p = player.place, w = p.who; hint(`As in the game, bar ${Math.floor(player.at() / 16) + 1}: ${/[123]/.test(w) ? 'with the melody' : 'the melody rests'}${w.includes('k') ? '' : ', no drums'}`); } wheel();
}

// ---- hands ----
const spot = e => { const r = $('grid').getBoundingClientRect(); return { x: clamp((e.clientX - r.left) / sizeC(), 0, last() - .001), y: (e.clientY - r.top) / sizeR(), get p() { return clamp(TRACKS[track].hi - Math.floor(this.y), TRACKS[track].lo, TRACKS[track].hi); } }; };
// As in Live: a note sticks to the lines of the grid, and also to its own distance from them, so that a groove is kept
const snap = (at, by, g) => { const a = Math.round((at + by) / g) * g - at, b = Math.round(by / g) * g; return Math.abs(a - by) <= Math.abs(b - by) ? a : b; };
const edge = (e, el) => { if (isDrums()) return ''; const r = el.getBoundingClientRect(), zone = Math.min(e.pointerType === 'touch' ? 18 : 9, r.width / 3); return e.clientX > r.right - zone ? 'right' : e.clientX < r.left + zone * .7 && e.pointerType !== 'touch' ? 'left' : ''; };
const cell = q => Math.floor(q.x / grid) * grid, fresh = q => ({ at: cell(q), len: isDrums() ? 1 : grid, p: q.p }), preview = (got, base = drag.base) => { song = { ...base, [track]: got.notes }; sel = got.sel; notes(); };
const where = n => `${isDrums() ? HITS[n.p] : S.nameOf(n.p)} · bar ${Math.floor(n.at / BAR) + 1}, beat ${Math.floor(n.at % BAR / 4) + 1}${n.at % 4 ? ` +${n.at % 4}/16` : ''}${isDrums() ? '' : ` · ${n.len}/16 long`}`;

$('grid').addEventListener('pointerdown', e => {
  if (e.button || drag) return; player.wake(); const el = e.target.closest('.n'), n = el && song[track][+el.dataset.i], q = spot(e), touch = e.pointerType === 'touch', now = performance.now(), twice = tapped && now - tapped.t < 380 && Math.hypot(e.clientX - tapped.x, e.clientY - tapped.y) < (touch ? 24 : 6) && tapped.on === (n || null);
  drag = { base: song, sel0: sel, x: e.clientX, y: e.clientY, q, n, touch, id: e.pointerId, e, moved: false, twice }; tapped = null; const pen = draw[track];
  if (!touch) e.preventDefault(); document.activeElement?.blur(); if (!touch || n) $('grid').setPointerCapture(e.pointerId);
  if (n) {
    if (twice && !pen && !touch) { drag.kind = 'done'; const got = S.remove(track, song, [n]); drag = null; change(got); return; }
    if (pen && isDrums() && !touch) { drag.kind = 'erase'; preview(S.remove(track, song, [n])); drag.moved = true; return; }
    drag.kind = edge(e, el) || 'move'; const had = sel.includes(n); drag.had = had; if (e.shiftKey && !pen) { sel = had ? sel.filter(o => o !== n) : [...sel, n]; if (had) drag.kind = 'done'; } else if (!had) sel = touch && !pen ? [...sel, n] : [n]; if (touch) drag.group = had ? sel : [n]; notes(); tools(); if (!pen) say(n); return;
  }
  if (touch) { drag.kind = 'tap'; return; } // it may still turn out to be a scroll
  if (pen) { drag.kind = 'paint'; drag.moved = true; drag.row = q.p; paint(q); return; }
  if (twice) { drag.kind = 'new'; drag.moved = true; const f = drag.f = fresh(q); preview(S.add(track, song, f)); say(f); hint(where(f)); return; }
  drag.kind = 'box'; drag.keep = e.shiftKey ? sel : []; sel = drag.keep; setMarker(Math.min(cell(q), last() - 1), true); notes(); tools();
});
function paint(q) { const f = fresh(q); if (isDrums()) f.p = drag.row; if (drag.f && drag.f.at === f.at && drag.f.p === f.p) return; const newP = drag.f?.p !== f.p; drag.f = f; const got = S.add(track, song, f); preview({ notes: got.notes, sel: [] }, song); if (newP || isDrums()) say(f); hint(where(f)); }
function pull(e) {
  const d = drag; d.e = e; const px = e.clientX - d.x, py = e.clientY - d.y; if (!d.moved && Math.hypot(px, py) < (d.touch ? 8 : 3)) return; const q = spot(e), g = loose(e) ? 1 : grid;
  if (d.kind === 'paint') return paint(q); if (d.kind === 'erase') { const hit = song[track].filter(n => n.p === d.n.p && n.at === Math.floor(q.x)); if (hit.length) preview(S.remove(track, song, hit), song); return; }
  if (!d.moved) { d.moved = true; if (d.group) sel = d.group; d.sel = sel; } // what was only touched is now taken along
  if (d.kind === 'box') { const a = Math.min(q.x, d.q.x), b = Math.max(q.x, d.q.x), hi = TRACKS[track].hi, t = Math.min(q.y, d.q.y), u = Math.max(q.y, d.q.y), box = $('box'); box.hidden = false; Object.assign(box.style, { left: x(a), width: x(b - a), top: `${t * sizeR()}px`, height: `${(u - t) * sizeR()}px` }); const under = song[track].filter(n => n.at < b && n.at + n.len > a && hi - n.p < u && hi - n.p + 1 > t); sel = [...new Set([...d.keep, ...under])]; return notes(); }
  if (d.kind === 'new') { const to = Math.max(d.f.at + 1, isDrums() ? 0 : Math.ceil(q.x / g) * g), f = { ...d.f, len: isDrums() ? 1 : Math.min(to, last()) - d.f.at }; preview(S.add(track, d.base, f)); return hint(where(f)); }
  const dx = q.x - d.q.x, base = d.base; let got;
  if (d.kind === 'right') got = S.stretch(track, base, d.sel, snap(d.n.at + d.n.len, dx, g)); else if (d.kind === 'left') got = S.stretch(track, base, d.sel, snap(d.n.at, dx, g), true);
  else if (d.kind === 'move') { let dt = snap(d.n.at, dx, g), dp = d.q.p - q.p; dp = -dp; if (e.shiftKey) Math.abs(px) > Math.abs(py) ? dp = 0 : dt = 0; got = S.move(track, base, d.sel, dt, dp, copying(e)); }
  if (!got) return; const i = [...d.sel].sort((a, b) => a.at - b.at).indexOf(d.n); preview(got); const n = got.sel[i] || got.sel[0]; if (n) { if (n.p !== (d.p ?? d.n.p)) say(n); d.p = n.p; hint(where(n)); }
}
// Near the side of the roll it scrolls along, for as long as the finger is held there
function creep() { if (!drag?.moved || drag.kind === 'done') return; const r = roll.getBoundingClientRect(), { clientX: cx, clientY: cy } = drag.e, top = r.top + $('ruler').offsetHeight, by = [cx > r.right - 22 ? 9 : cx < r.left + side() + 14 ? -9 : 0, cy > r.bottom - 14 ? 6 : cy < top + 10 ? -6 : 0], old = [roll.scrollLeft, roll.scrollTop]; roll.scrollLeft += by[0]; roll.scrollTop += by[1]; if (old[0] !== roll.scrollLeft || old[1] !== roll.scrollTop) pull(drag.e); }
setInterval(creep, 16);
addEventListener('pointermove', e => { if (drag && e.pointerId === drag.id) pull(e); else if (!drag && e.pointerType !== 'touch') { const el = e.target.closest?.('.n'); if (el) el.classList.toggle('edge', !!edge(e, el)); } });
addEventListener('pointerup', e => {
  player.wake(); const d = drag; if (!d || e.pointerId !== d.id) return; drag = null; $('box').hidden = true; const pen = draw[track];
  if (!d.moved) {
    if (d.kind !== 'done') tapped = { t: performance.now(), x: d.x, y: d.y, on: d.n || null };
    if (d.kind === 'tap') { if (pen || d.twice) { tapped = null; const f = fresh(d.q); change(S.add(track, song, f)); sel = []; notes(); tools(); say(f); } else { sel = []; setMarker(cell(d.q), true); notes(); tools(); } return; }
    if (d.n && d.kind !== 'done') { if (pen) { sel = d.sel0.filter(o => o !== d.n); return change(S.remove(track, song, [d.n])); } if (d.touch) { if (d.had) sel = sel.filter(o => o !== d.n); } else if (d.had && !e.shiftKey) sel = [d.n]; notes(); tools(); }
    return tools();
  }
  if (d.kind === 'box') return tools(); if (song === d.base || JSON.stringify(song[track]) === JSON.stringify(d.base[track])) { song = d.base; sel = d.sel || d.sel0; frame(); return; } commit(song, sel, { was: d.base, wasSel: d.sel || d.sel0 });
});
// Escape, or the phone takes the finger for something else: as if nothing had happened
function cancel() { const d = drag; if (!d) return false; drag = null; $('box').hidden = true; song = d.base; sel = d.sel0; notes(); tools(); return true; }
addEventListener('pointercancel', cancel); addEventListener('blur', cancel); $('grid').addEventListener('contextmenu', e => e.preventDefault());

$('keys').addEventListener('pointerdown', e => { const b = e.target.closest('[data-p]'); if (!b) return; player.wake(); player.hear(track, +b.dataset.p); if (e.shiftKey) { const l = song[track].filter(n => n.p === +b.dataset.p), all = l.every(n => sel.includes(n)); sel = all ? sel.filter(n => !l.includes(n)) : [...new Set([...sel, ...l])]; notes(); tools(); } });
// A drag that is not on the notes: the marker and the loop
const slide = (el, start) => el.addEventListener('pointerdown', e => { if (e.button) return; e.preventDefault(); player.wake(); el.setPointerCapture(e.pointerId); const at = q => { const r = el.getBoundingClientRect(); return clamp((q.clientX - r.left) / sizeC(), 0, last()); }, go = start(at(e), e), move = q => go(at(q)), stop = () => { el.removeEventListener('pointermove', move); el.removeEventListener('lostpointercapture', stop); go(null); }; el.addEventListener('pointermove', move); el.addEventListener('lostpointercapture', stop); });
slide($('bars'), at => { const set = v => { if (v !== null) setMarker(Math.floor(v / grid) * grid); else if (player.on && !player.game) player.play(marker); }; set(at); return set; });
let looped = 0; slide($('loop'), (at, e) => {
  const [a, b] = player.loop, near = 9 / sizeC(), beat = v => Math.round(v / 4) * 4, now = performance.now(), set = (p, q) => { player.loop = [Math.max(0, Math.min(p, q)), Math.min(last(), Math.max(p, q, Math.min(p, q) + 4))]; if (player.loop[0] >= last()) player.loop[0] = last() - 4; ruler(); };
  if (now - looped < 380) { looped = 0; set(0, last()); return () => {}; } looped = now; const how = Math.abs(at - a) < near ? 'a' : Math.abs(at - b) < near ? 'b' : at > a && at < b && b - a < last() ? 'all' : 'new', from = Math.floor(at / 4) * 4;
  return v => { if (v === null || Math.abs(v - at) * sizeC() < 3) return; looped = 0; if (how === 'a') set(beat(v), b); else if (how === 'b') set(a, beat(v)); else if (how === 'all') { const d = clamp(beat(v - at), -a, last() - b); set(a + d, b + d); } else set(from, beat(v)); };
});
$('chords').addEventListener('change', e => { const next = S.chord(song, +e.target.dataset.b, e.target.value); e.target.blur(); commit({ ...next, key: S.keyOf(next) }, []); });
roll.addEventListener('wheel', e => { if (!e.ctrlKey && !e.metaKey) return; e.preventDefault(); zoomTo(sizeC() * Math.exp(-clamp(e.deltaY, -60, 60) * .008), e.clientX - roll.getBoundingClientRect().left); }, { passive: false });
new ResizeObserver(() => { measure(); notes(); }).observe(roll);

// ---- buttons ----
const onTap = (el, f) => { $(el).onclick = f; };
onTap('play', () => act.play()); onTap('undo', undo); onTap('redo', redo); onTap('draw', act.draw); onTap('copy', act.double); onTap('bin', act.bin); onTap('game', act.game); onTap('plus', () => zoomTo(sizeC() * 1.4)); onTap('minus', () => zoomTo(sizeC() / 1.4)); onTap('help', help); onTap('out', exportIt); onTap('setup', setup);
$('step').onchange = e => { grid = +e.target.value; e.target.blur(); paper(); tools(); }; $('songs').onchange = e => { const v = e.target.value; e.target.blur(); v === '+' ? newSong() : openSong(v); };
$('tabs').onclick = e => { const t = e.target.closest('.tab')?.dataset.t; if (!t) return; if (e.target.closest('.ear')) { if (solo) { solo = ''; off.clear(); } else off.has(t) ? off.delete(t) : off.add(t); mutes(); tabs(); } else if (e.target.closest('.solo')) only(t); else setTrack(t); };
const only = t => { solo = solo === t ? '' : t; mutes(); tabs(); };
document.addEventListener('click', e => { if (e.detail) e.target.closest?.('button')?.blur(); }); // otherwise the space bar would press the last button once more

const box = $('about'), show = html => { box.innerHTML = html; box.showModal(); }, esc = s => s.replace(/[&<>"]/g, c => `&#${c.charCodeAt(0)};`); box.addEventListener('close', () => setTimeout(() => document.activeElement?.blur())); box.onclick = e => { if (e.target === box || e.target.closest('[data-close]')) box.close(); };
function help() {
  const k = (a, b) => `<tr><td>${a.split(' / ').map(s => `<kbd>${s}</kbd>`).join(' ')}</td><td>${b}</td></tr>`, no = mac ? '⌘' : 'Alt';
  show(`<h2>How it works</h2><p>As in Ableton Live. Each instrument plays one note at a time: a new note takes the place of what was there. Yellow squares belong to the chord of the bar and always fit. Grey rows are outside the key.</p><table>${[['Space', 'Play from the red marker, or stop'], ['Shift+Space', 'Go on from where it stopped'], ['Double-click', 'New note, drag on for length. On a note: delete'], ['B', 'Draw, on or off'], ['Drag / Shift+click', 'Select, select more'], [`${ALT}+drag`, 'Copy'], ['Shift+drag', 'Only sideways, or only up and down'], [`${no}+drag`, 'Without the grid'], ['← → ↑ ↓', 'Move the notes, or the marker'], ['Shift+↑ / Shift+↓', 'One octave'], ['Shift+← / Shift+→', 'Shorter, longer'], [`${CMD}C / ${CMD}X / ${CMD}V`, 'Copy, cut, paste at the marker'], [`${CMD}D`, 'Duplicate'], [`${CMD}A / ${mac ? '⇧⌘A' : 'Ctrl+Shift+A'}`, 'Select all, or all the others'], [`${CMD}Z / ${mac ? '⇧⌘Z' : 'Ctrl+Y'}`, 'Undo, redo'], [`${CMD}1 / ${CMD}2`, 'Finer grid, wider grid'], [`${CMD}E / ${CMD}U`, 'Chop on the grid, quantize'], [`${CMD}L`, 'Loop the selection, or everything'], ['1 / 2 / 3 / 4', 'Melody, bass, guitar, drums'], ['S', 'Only this instrument'], ['+ / - / W', 'Zoom, fit the width'], ['Z / X', 'Zoom to the selection, and back'], ['Home / End', 'Marker to the start, the end'], ['Esc', 'Stop a drag, or select nothing']].map(r => k(...r)).join('')}</table><p>On a phone: with Draw on, tap to add and tap a note to remove it. With Draw off, tap notes to select. Drag a note to move it, and its right end for the length.</p><div class="last"><button data-close>Close</button></div>`);
}
function exportIt() {
  show(`<h2>${esc(song.name)}</h2><p>${SONGS[id] ? `Put this in place of <kbd>${id}</kbd> in <kbd>js/music.js</kbd>, and the game plays it.` : 'This is how the game writes a song. Put it in place of one of the songs in <kbd>js/music.js</kbd>, and keep the name of the old one.'}</p><textarea readonly spellcheck="false" aria-label="The song as code"></textarea><div class="last"><button id="mid">MIDI file</button><button id="take" class="on">Copy</button><button data-close>Close</button></div>`);
  const t = box.querySelector('textarea'); t.value = S.code(song, id); $('take').onclick = async () => { try { await navigator.clipboard.writeText(t.value); } catch { t.select(); document.execCommand('copy'); } $('take').textContent = 'Copied'; };
  $('mid').onclick = () => { const a = document.createElement('a'), u = URL.createObjectURL(new Blob([S.midiFile(song, BPM)], { type: 'audio/midi' })); a.href = u; a.download = `${song.name.replace(/[^\p{L}\p{N} _-]/gu, '') || 'song'}.mid`; a.click(); setTimeout(() => URL.revokeObjectURL(u), 5000); };
}
function setup() {
  const mine = !SONGS[id], pick = (what, list, now) => list.map(([v, t]) => `<button data-${what}="${v}" class="${v === now ? 'on' : ''}">${t}</button>`).join('');
  show(`<h2>${esc(song.name)}</h2>${mine ? `<div class="row"><span>Name</span><input id="name" maxlength="40" value="${esc(song.name)}" aria-label="Name"></div>` : ''}<div class="row"><span>Bars</span>${pick('bars', [[4, 4], [8, 8], [16, 16]], song.bars)}</div><div class="row"><span>Melody sound</span>${pick('wave', [['sawtooth', 'Bright'], ['square', 'Hollow']], song.wave)}</div><div class="row"><span>Kick</span>${pick('hard', [[0, 'Soft'], [1, 'Hard']], song.hard)}</div><div class="last"><button id="code">Export</button><button id="reset">${mine ? 'Delete song' : 'Back to the original'}</button><button data-close class="on">Done</button></div>`);
  const again = () => { box.close(); setup(); }; for (const b of box.querySelectorAll('[data-bars]')) b.onclick = () => { if (+b.dataset.bars !== song.bars) { const whole = player.loop[0] === 0 && player.loop[1] === last(); commit(S.resize(song, +b.dataset.bars), []); if (whole) { player.loop = [0, last()]; ruler(); } } again(); };
  for (const b of box.querySelectorAll('[data-wave]')) b.onclick = () => { if (b.dataset.wave !== song.wave) commit({ ...song, wave: b.dataset.wave }, sel); say(song.lead[0] && track === 'lead' ? song.lead[0] : undefined); again(); }; for (const b of box.querySelectorAll('[data-hard]')) b.onclick = () => { if (+b.dataset.hard !== song.hard) commit({ ...song, hard: +b.dataset.hard }, sel); player.hear('drums', 0); again(); };
  if (mine) $('name').onchange = e => { const name = e.target.value.trim(); if (name && name !== song.name) { commit({ ...song, name }, sel); list(); } };
  $('code').onclick = () => { box.close(); exportIt(); };
  let sure = false; $('reset').onclick = e => { if (!mine) { commit(first(id), []); player.loop = [0, last()]; ruler(); box.close(); return toast('As it is in the game. Undo brings yours back.'); } if (!sure) { sure = true; e.target.textContent = 'Sure? Press again'; return; } box.close(); books.delete(id); keep(m => { delete m.songs[id]; }); openSong('sunny'); };
}

// ---- keys ----
addEventListener('keydown', e => {
  if (box.open || e.target.closest?.('input,textarea')) return; const k = e.key.length === 1 ? e.key.toLowerCase() : e.key, cmd = e.ctrlKey || e.metaKey, focused = document.activeElement?.matches?.('button:focus-visible,select');
  if (k === 'Escape') { e.preventDefault(); if (!cancel()) act.none(); return; } if (drag) { if (!['Shift', 'Control', 'Alt', 'Meta'].includes(k)) e.preventDefault(); else pull({ clientX: drag.e.clientX, clientY: drag.e.clientY, shiftKey: e.shiftKey, ctrlKey: e.ctrlKey, altKey: e.altKey, metaKey: e.metaKey }); return; }
  if (focused && !cmd && [' ', 'Enter', 'ArrowUp', 'ArrowDown'].includes(k)) return; // somebody who walks through the buttons with the keyboard
  const any = sel.length > 0, fine = loose(e) ? 1 : grid, side = d => any ? e.shiftKey ? act.longer(d * fine) : act.over(d * fine) : setMarker(clamp(d > 0 ? (Math.floor(marker / fine) + 1) * fine : (Math.ceil(marker / fine) - 1) * fine, 0, last() - fine), true);
  const f = { ' ': () => e.repeat || act.play(e.shiftKey), Delete: act.bin, Backspace: act.bin, ArrowLeft: () => side(-1), ArrowRight: () => side(1), ArrowUp: () => any && act.up(e.shiftKey && !isDrums() ? 12 : 1), ArrowDown: () => any && act.up(e.shiftKey && !isDrums() ? -12 : -1), Home: () => { setMarker(0, true); roll.scrollLeft = 0; }, End: () => { setMarker(last() - grid, true); roll.scrollLeft = 1e6; } };
  const plain = { b: act.draw, s: () => only(track), '+': () => zoomTo(sizeC() * 1.25), '-': () => zoomTo(sizeC() / 1.25), w: () => zoomTo(0), 1: () => setTrack('lead'), 2: () => setTrack('low'), 3: () => setTrack('riff'), 4: () => setTrack('drums'), '?': help, x: () => { if (before) { zoomTo(before[0]); roll.scrollLeft = before[1]; before = null; } }, z: () => { if (!any) return; const a = Math.min(...sel.map(n => n.at)), b = Math.max(...sel.map(n => n.at + n.len)); before ||= [sizeC(), roll.scrollLeft]; zoomTo((roll.clientWidth - side.w) / (b - a + 2)); roll.scrollLeft = (a - 1) * sizeC(); } }; side.w = $('keys').offsetWidth;
  const held = { c: act.copy, x: act.cut, v: act.paste, d: act.double, a: e.shiftKey ? act.rest : act.all, z: e.shiftKey ? redo : undo, y: redo, l: act.loop, u: () => any && change(S.quantize(track, song, sel, grid)), e: () => any && change(S.chop(track, song, sel, grid)), 1: () => act.grid(-1), 2: () => act.grid(1) };
  const go = f[k] || (cmd ? held[k] || held[e.code.replace('Digit', '')] : e.altKey ? null : plain[k]); if (!go) return; e.preventDefault(); go();
});
addEventListener('keyup', e => { if (drag && ['Shift', 'Control', 'Alt', 'Meta'].includes(e.key)) pull({ clientX: drag.e.clientX, clientY: drag.e.clientY, shiftKey: e.shiftKey, ctrlKey: e.ctrlKey, altKey: e.altKey, metaKey: e.metaKey }); });

openSong(load().open || 'sunny');
if (new URLSearchParams(location.search).has('debug')) window.editor = { get song() { return song; }, get sel() { return sel; }, get track() { return track; }, get marker() { return marker; }, get grid() { return grid; }, player }; // for the scripts that test the editor
