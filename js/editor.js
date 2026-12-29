// The song editor. Two windows: one where a song is put together from pieces (arrange.js), and one where a piece is made (roll.js). Here is what they share: the song, the memory, undo, files, and the keys.
import { SONGS, BPM } from './music.js';
import { PIPES } from './sim.js';
import { Player } from './player.js';
import { BAR, KEYS, LENGTHS, load, pack, write, read, total, kind } from './score.js';
import * as S from './song.js';
import { whole, renew } from './old.js';
import { roll } from './roll.js';
import { arrange } from './arrange.js';
import { $, mac, CMD, ALT, FREE, HELD, esc } from './hands.js';
const TITLES = { ...Object.fromEntries(Object.keys(PIPES).map(id => [id, PIPES[id].name])), menu: 'Menu' }, COLORS = ['#ff8a7e', '#6cc0f5', '#ffb454', '#8bdc78', '#c79bf2', '#ffd84a', '#5fd3c2', '#f59ac5', '#a9b8ff', '#d2c06a', '#ff9f5c', '#9fd1a0'];

// ---- memory: the songs that have been changed, in this browser. Not in the same drawer as the game ----
const KEY = 'teabreak.scores', OLD = 'teabreak.songs', parse = k => { try { const m = JSON.parse(localStorage.getItem(k)); return m && typeof m.songs === 'object' && m.songs ? m : null; } catch { return null; } }, memory = () => parse(KEY) || { songs: {} };
let lost = false; const keep = f => { const m = memory(); f(m); try { localStorage.setItem(KEY, JSON.stringify(m)); } catch { if (!lost) toast('This browser does not save. Export before you leave.'); lost = true; } }; // reads first, so that two open tabs do not wipe out each other
const stored = id => { const m = memory().songs; return Object.hasOwn(m, id) ? load(m[id]) : null; }, find = id => stored(id) || (Object.hasOwn(SONGS, id) ? SONGS[id] : null);
let came = 0; if (!parse(KEY)) { const old = parse(OLD); if (old) keep(m => { for (const [id, s] of Object.entries(old.songs)) if (whole(s)) { m.songs[id] = pack(renew(s)); came++; } m.open = old.open; }); } // the old drawer is left as it was

let id = 'sunny'; const books = new Map(), book = () => { if (!books.has(id)) books.set(id, { back: [], on: [] }); return books.get(id); };
let gone; function toast(text) { $('toast').textContent = text; $('toast').classList.add('show'); clearTimeout(gone); gone = setTimeout(() => $('toast').classList.remove('show'), 2400); }
// at: the piece in the piano roll, the instrument it is heard on, and the block it was opened from, if any
const app = {
  score: null, view: 'song', at: { clip: '', inst: 'lead', block: null }, toast, hint: t => { $('hint').textContent = t; }, color: c => COLORS[(parseInt(c.slice(1)) || 0) % COLORS.length],
  snap: () => ({ score: app.score, view: app.view, at: app.at }), base: () => host() ? host().at * BAR : 0, openPiece,
  // Every change ends here. before: how it was before a drag. as: changes of the same kind right after each other are undone together
  commit(next, { before = app.snap(), as = '' } = {}) { const now = performance.now(), b = book(); if (!(as && as === tag && now - tagAt < 700 && b.back.length)) { b.back.push(before); if (b.back.length > 300) b.back.shift(); } tag = as; tagAt = now; b.on = []; app.score = next; after(); }
};
let tag = '', tagAt = 0, band = memory().band === true; // band: whether a piece is heard with the whole band. Off until it is chosen, and then the same for every piece
// The block the open piece plays in, when it is heard with the whole band
const host = () => band && app.at.block && app.at.inst === app.at.block.track && app.score.blocks.find(b => b.clip === app.at.clip && b.track === app.at.block.track && b.at === app.at.block.at) || null;
app.player = new Player(() => {
  if (app.view === 'song') { const l = song.loop; return { song: app.score, loop: l && l[0] < total(app.score) ? [l[0] * BAR, Math.min(l[1], total(app.score)) * BAR] : null, off: song.off }; }
  const h = host(), o = app.base(), [a, b] = piece.loop, limit = o + S.size(app.score.clips[app.at.clip]); return { song: h ? app.score : { ...app.score, back: 0, blocks: [S.block(app.at.inst, app.at.clip, 0)] }, loop: [o + a, o + b], limit, off: h ? song.off : new Set() };
});
const piece = roll(app), song = arrange(app), now = () => app.view === 'song' ? song : piece, busy = () => piece.busy || song.busy;
function after() { keep(m => { m.songs[id] = pack(app.score); m.open = id; }); if (app.at.clip && !app.score.clips[app.at.clip]) { app.at = { ...app.at, clip: '' }; if (app.view === 'piece') return show('song'); } frame(); app.player.fresh(); }
function travel(from, to) { if (busy()) return; const b = book(), s = b[from].pop(); if (!s) return; b[to].push({ ...app.snap(), view: s.view, at: s.at }); app.score = s.score; tag = ''; if (s.view !== app.view || s.at.clip !== app.at.clip) { app.at = s.at; app.view = s.view; app.player.stop(); } after(); } // also shows the window where it happened
const undo = () => travel('back', 'on'), redo = () => travel('on', 'back');

function frame() {
  if (!app.score.clips[app.at.clip]) app.at = { clip: Object.keys(app.score.clips)[0] || '', inst: 'lead', block: null }; if (!app.at.clip) app.view = 'song'; const c = app.score.clips[app.at.clip], p = app.view === 'piece'; document.body.classList.toggle('in-song', !p); document.body.classList.toggle('in-piece', p); if (!p) document.body.classList.remove('drums', 'drawing');
  $('t-song').setAttribute('aria-pressed', !p); $('t-piece').setAttribute('aria-pressed', p); $('t-piece').disabled = !c; $('t-piece').textContent = c ? c.name : 'Piece'; $('t-piece').style.setProperty('--col', c ? app.color(app.at.clip) : '#fff');
  if (p) { const drums = !!c.drums; if ((kind(app.at.inst) === 'drums') !== drums) app.at = { ...app.at, inst: drums ? 'drums' : 'lead' }; $('inst').innerHTML = (drums ? ['drums', 'more'] : ['lead', 'soft', 'top', 'guitar', 'bass']).map(t => `<option value="${t}"${t === app.at.inst ? ' selected' : ''}>${{ lead: 'Lead', soft: 'Soft lead', top: 'High lead', guitar: 'Guitar', bass: 'Bass', drums: 'Drums', more: 'Drums 2' }[t]}</option>`).join(''); $('band').disabled = !app.at.block; $('band').classList.toggle('on', !!host()); $('band').setAttribute('aria-pressed', !!host()); }
  now().frame(); buttons();
}
function buttons() { $('undo').disabled = !book().back.length; $('redo').disabled = !book().on.length; $('play').innerHTML = app.player.on ? '<svg viewBox="0 0 24 24"><path d="M6 6H18V18H6Z"/></svg>' : '<svg viewBox="0 0 24 24"><path d="M7 4L20 12L7 20Z"/></svg>'; $('play').setAttribute('aria-label', app.player.on ? 'Stop' : 'Play'); }
function show(view) { if (busy() || view === 'piece' && !app.at.clip) return; song.shut(); app.player.stop(); app.view = view; frame(); wheel(); }
function openPiece(clip, block = null) { song.shut(); app.player.stop(); block ||= app.score.blocks.find(b => b.clip === clip) || null; app.at = { clip, block, inst: block?.track || (app.score.clips[clip].drums ? 'drums' : 'lead') }; app.view = 'piece'; piece.open(); frame(); wheel(); }
function openSong(which) { app.player.stop(); id = find(which) ? which : 'sunny'; app.score = find(id); app.view = 'song'; app.at = { clip: '', inst: 'lead', block: null }; tag = ''; song.open(); piece.open(); keep(m => { m.open = id; }); list(); frame(); app.player.fresh(); }
function addSong(s) { const have = memory().songs; let n = 1; while (Object.hasOwn(have, `song${n}`)) n++; keep(m => { m.songs[`song${n}`] = pack(s); }); books.delete(`song${n}`); openSong(`song${n}`); }
const names = () => { const m = memory().songs; return Object.keys(m).filter(k => !Object.hasOwn(SONGS, k)).map(k => [k, load(m[k])?.name]).filter(e => e[1] !== undefined); };
function list() { const mine = names(), o = (v, t) => `<option value="${esc(v)}"${v === id ? ' selected' : ''}>${esc(t)}</option>`; $('songs').innerHTML = `<optgroup label="In the game">${Object.keys(SONGS).map(k => o(k, TITLES[k])).join('')}</optgroup>${mine.length ? `<optgroup label="Yours">${mine.map(e => o(...e)).join('')}</optgroup>` : ''}<option value="+">+ New song</option><option value="<">Open a file…</option>`; $('songs').value = id; }
const title = () => Object.hasOwn(SONGS, id) ? TITLES[id] : app.score.name;

// Play from the red marker and stop there again. Shift goes on from where it stopped
function play(on) { const p = app.player; if (p.on) p.stop(); else p.play(on ? p.left : app.view === 'song' ? song.marker * BAR : app.base() + piece.marker); buttons(); wheel(); }
let turning = false; function wheel() { if (!turning) { turning = true; requestAnimationFrame(turn); } }
function turn() { turning = false; const p = app.player; if (!p.on) { song.turn(null); piece.turn(null); return; } now().turn(app.view === 'song' ? p.at() : Math.max(0, p.at() - app.base())); wheel(); }

// ---- buttons ----
const on = (el, f) => { $(el).onclick = f; };
on('play', () => play()); on('undo', undo); on('redo', redo); on('t-song', () => show('song')); on('t-piece', () => show('piece')); on('copy', () => now().act.double()); on('bin', () => now().act.bin()); on('plus', () => now().zoom(1.4)); on('minus', () => now().zoom(1 / 1.4)); on('help', help); on('out', exportIt); on('setup', setup); on('about-piece', aboutPiece); on('draw', () => piece.act.draw()); on('edit', () => song.pop()); on('open', () => song.act.open());
on('band', () => { band = !host(); keep(m => { m.band = band; }); app.at = { ...app.at, inst: app.at.block.track }; const was = app.player.on; app.player.stop(); frame(); if (was) play(); });
$('inst').onchange = e => { app.at = { ...app.at, inst: e.target.value }; e.target.blur(); const was = app.player.on; app.player.stop(); frame(); if (was) play(); };
for (const [b, drums] of [['add', false], ['add-drums', true]]) on(b, () => { const c = S.newId(app.score); app.commit({ ...app.score, clips: { ...app.score.clips, [c]: S.empty(app.score, 8, drums) } }); openPiece(c); });
$('songs').onchange = e => { const v = e.target.value; e.target.blur(); if (v === '<') { $('songs').value = id; $('file').click(); } else if (v === '+') { const have = new Set(names().map(q => q[1])); let n = 1; while (have.has(`Song ${n}`)) n++; addSong(S.fresh(`Song ${n}`)); toast('Bass, guitar and drums are ready. Open Melody and fill it!'); } else openSong(v); };
document.addEventListener('click', e => { if (e.detail) e.target.closest?.('button')?.blur(); }); // otherwise the space bar would press the last button once more
const cancel = () => { piece.cancel(); song.cancel(); }; addEventListener('pointercancel', cancel); addEventListener('blur', cancel); $('grid').addEventListener('contextmenu', e => e.preventDefault());
for (const el of ['roll', 'song']) { $(el).addEventListener('wheel', e => { if (!e.ctrlKey && !e.metaKey) return; e.preventDefault(); now().wheel(e); }, { passive: false }); new ResizeObserver(() => { if (app.score && $(el).clientWidth) now().size(); }).observe($(el)); }

// ---- files ----
async function take(file) { if (!file) return; const s = file.size < 4e6 ? read(await file.text()) : null; if (!s) return toast('This is not a song from the editor'); addSong(s); toast(`${s.name} is open`); }
$('file').onchange = e => { take(e.target.files[0]); e.target.value = ''; }; addEventListener('dragover', e => { if (e.dataTransfer?.types.includes('Files')) e.preventDefault(); }); addEventListener('drop', e => { if (e.dataTransfer?.files.length) { e.preventDefault(); take(e.dataTransfer.files[0]); } });
function give(data, name, type) { const a = document.createElement('a'), u = URL.createObjectURL(new Blob([data], { type })); a.href = u; a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(u), 5000); }
const midi = c => ({ name: `${S.fileName(c.name, 'piece')}.mid`, data: S.midiFile(c, BPM) });
const box = $('about'), open = html => { box.innerHTML = html; box.showModal(); }, close = '<button data-close>Close</button>'; box.addEventListener('close', () => setTimeout(() => document.activeElement?.blur())); box.onclick = e => { if (e.target === box || e.target.closest('[data-close]')) box.close(); };
function exportIt() {
  const game = Object.hasOwn(SONGS, id), opt = Object.keys(SONGS).map(k => `<option value="${k}"${k === id ? ' selected' : ''}>${TITLES[k]}</option>`).join('');
  open(`<h2>${esc(title())}</h2><p>The whole song in one file. Put it in the folder <kbd>songs/</kbd> in place of the old one, and the game plays it. It can also be opened here again.</p><div class="row"><span>Made for</span><select id="for" aria-label="Made for">${game ? '' : '<option value="">No place yet</option>'}${opt}</select><button id="save" class="on">Save the song</button></div><p id="odd"></p><p>Every piece as a MIDI file, for another music program. The files are together in a zip.</p><div class="row"><button id="mids">Save the pieces</button></div><div class="row"><button id="load">Open a song file</button></div><div class="last">${close}</div>`);
  if ((total(app.score) - app.score.back) % 4) $('odd').textContent = 'The part that repeats is not a whole number of four bars. The game changes song every fourth bar, so its last change will sound short.';
  $('save').onclick = () => give(write(app.score), `${$('for').value || S.fileName(app.score.name)}.js`, 'text/javascript'); $('load').onclick = () => { box.close(); $('file').click(); };
  $('mids').onclick = () => { const seen = new Set(), files = Object.values(app.score.clips).map(midi).map(f => { let n = f.name, i = 2; while (seen.has(n.toLowerCase())) n = f.name.replace('.mid', ` (${i++}).mid`); seen.add(n.toLowerCase()); return { ...f, name: n }; }); give(S.zip(files), `${S.fileName(title())} pieces.zip`, 'application/zip'); };
}
const pick = (what, l, v) => l.map(([k, t]) => `<button data-${what}="${k}" class="${k === v ? 'on' : ''}">${t}</button>`).join('');
function setup() {
  const mine = !Object.hasOwn(SONGS, id), s = app.score, x = s.sound, bar = (k, t, v, max) => `<div class="row"><span>${t}</span><input type="range" min="0" max="${max}" step=".01" value="${v}" data-s="${k}" aria-label="${t}"></div>`;
  open(`<h2>${esc(title())}</h2>${mine ? `<div class="row"><span>Name</span><input id="name" maxlength="40" value="${esc(s.name)}" aria-label="Name"></div>` : ''}<div class="row"><span>Key</span><select id="key" aria-label="Key">${KEYS.map((k, i) => `<option value="${i}"${i === s.key ? ' selected' : ''}>${k} major, ${KEYS[(i + 9) % 12]} minor</option>`).join('')}</select></div><div class="row"><span>Lead sound</span>${pick('wave', [['sawtooth', 'Bright'], ['square', 'Hollow']], x.wave)}</div><div class="row"><span>Kick</span>${pick('hard', [[0, 'Soft'], [1, 'Hard']], x.hard)}</div>${bar('swing', 'Swing', x.swing, .5)}${bar('echo', 'Echo', x.echo[1], .8)}<div class="last"><button id="export2">Export</button><button id="reset">${mine ? 'Delete song' : 'Back to the original'}</button><button data-close class="on">Done</button></div>`);
  const change = o => app.commit({ ...app.score, sound: { ...app.score.sound, ...o } }), again = () => { box.close(); setup(); }; for (const b of box.querySelectorAll('[data-wave]')) b.onclick = () => { change({ wave: b.dataset.wave }); app.player.hear('lead', 74); again(); }; for (const b of box.querySelectorAll('[data-hard]')) b.onclick = () => { change({ hard: +b.dataset.hard }); app.player.hear('drums', 0); again(); };
  for (const r of box.querySelectorAll('[data-s]')) r.onchange = () => change(r.dataset.s === 'swing' ? { swing: +r.value } : { echo: [app.score.sound.echo[0], +r.value] }); $('key').onchange = e => app.commit({ ...app.score, key: +e.target.value }); $('export2').onclick = () => { box.close(); exportIt(); };
  if (mine) $('name').onchange = e => { const name = e.target.value.trim(); if (name && name !== app.score.name) { app.commit({ ...app.score, name }); list(); } };
  let sure = false; $('reset').onclick = e => { if (!mine) { app.commit(SONGS[id]); box.close(); return toast('As it is in the game. Undo brings yours back.'); } if (!sure) { sure = true; e.target.textContent = 'Sure? Press again'; return; } box.close(); books.delete(id); keep(m => { delete m.songs[id]; }); openSong('sunny'); };
}
function aboutPiece() {
  const { clip } = app.at, c = app.score.clips[clip], uses = app.score.blocks.filter(b => b.clip === clip).length;
  open(`<h2>${esc(c.name)}</h2><p>${uses ? `Played ${uses} ${uses > 1 ? 'times' : 'time'} in the song. A change is heard everywhere.` : 'Not in the song yet.'}</p><div class="row"><span>Name</span><input id="name" maxlength="40" value="${esc(c.name)}" aria-label="Name"></div><div class="row"><span>Bars</span>${pick('bars', LENGTHS.map(n => [n, n]), c.bars)}</div><div class="last"><button id="mid">MIDI file</button><button id="twin">Duplicate</button><button id="reset">Delete</button><button data-close class="on">Done</button></div>`);
  $('name').onchange = e => { const name = e.target.value.trim(); if (name && name !== c.name) app.commit({ ...app.score, clips: { ...app.score.clips, [clip]: { ...app.score.clips[clip], name } } }); }; for (const b of box.querySelectorAll('[data-bars]')) b.onclick = () => { const n = +b.dataset.bars, q = app.score.clips[clip]; if (n !== q.bars) app.commit(S.changeClip(app.score, clip, S.resize(q, n))); box.close(); aboutPiece(); };
  $('mid').onclick = () => { const f = midi(app.score.clips[clip]); give(f.data, f.name, 'audio/midi'); }; $('twin').onclick = () => { const n = S.newId(app.score), q = app.score.clips[clip]; app.commit({ ...app.score, clips: { ...app.score.clips, [n]: { ...q, name: S.freeName(app.score, q.name) } } }); box.close(); openPiece(n); toast('A copy that is not in the song yet'); }; $('reset').onclick = () => { box.close(); app.commit(S.forget(app.score, clip)); toast(uses ? `Gone, also from ${uses} ${uses > 1 ? 'places' : 'place'} in the song. Undo brings it back.` : 'Gone. Undo brings it back.'); };
}
function help() {
  const t = l => `<table>${l.map(([a, b]) => `<tr><td>${a.split(' / ').map(s => `<kbd>${s}</kbd>`).join(' ')}</td><td>${b}</td></tr>`).join('')}</table>`, C = CMD;
  open(`<h2>How it works</h2><p>A song is made of pieces. In <b>Song</b> you put them in tracks, and the track decides which instrument plays. The same piece can be used many times: a change in it is heard everywhere. Double-click a block to open its piece.</p>
  <h3>Both windows</h3>${t([['Space', 'Play from the red marker, or stop'], ['Shift+Space', 'Go on from where it stopped'], ['Tab', 'Song or piece'], ['Drag / Shift+click', 'Select, select more'], [`${ALT}+drag`, 'Copy'], ['Shift+drag', 'Only sideways, or only up and down'], [`${C}C / ${C}X / ${C}V`, 'Copy, cut, paste at the marker'], [`${C}D`, 'Duplicate'], [`${C}A / ${mac ? '⇧⌘A' : 'Ctrl+Shift+A'}`, 'Select all, or all the others'], [`${C}Z / ${mac ? '⇧⌘Z' : 'Ctrl+Y'}`, 'Undo, redo'], ['↑ / ↓', 'Half a note up or down. With Shift one octave'], [`${C}↑ / ${C}↓`, 'Louder, softer'], ['← / →', 'Move what is selected, or the marker'], [`${C}L`, 'Loop what is selected'], ['+ / - / W', 'Zoom, fit the width'], ['Home / End', 'Marker to the start, the end'], ['Esc', 'Stop a drag, or select nothing']])}
  <h3>Song</h3>${t([['Drag a piece up', 'Put it in a track'], ['Double-click', 'Open the piece of a block. Where it is empty: a new piece'], ['Right-click', 'Height, mute the start or the end, loudness, a piece of its own'], ['Drag an edge', `Mute the start or the end. ${FREE} for sixteenths`], ['S', 'Only this instrument']])}<p>The <b>Repeat</b> line shows where the song goes on from after its end. The game changes song every fourth bar, counted from there. <b>Filter</b> makes bass and guitar darker or brighter over time.</p>
  <h3>Piece</h3>${t([['Double-click', 'New note, drag on for length. On a note: delete'], ['B', 'Draw, on or off'], [`${FREE}+drag`, 'Without the grid'], ['Shift+← / Shift+→', 'Shorter, longer'], [`${C}1 / ${C}2`, 'Finer grid, wider grid'], [`${C}E / ${C}U`, 'Chop on the grid, quantize'], ['Z / X', 'Zoom to the selection, and back']])}<p>Yellow squares belong to the chord of the bar and always fit. Grey rows are outside the key.</p>
  <h3>On a phone</h3><p>Tap a piece, then a track, to put it down. Tap blocks to select, hold one for its menu, tap twice to open it. In a piece: with Draw on, tap to add and tap a note to remove it. With Draw off, tap notes to select. Drag to move.</p><div class="last">${close}</div>`);
}

// ---- keys ----
addEventListener('keydown', e => {
  if (box.open || e.target.closest?.('input,textarea')) return; const k = e.key.length === 1 ? e.key.toLowerCase() : e.key, cmd = e.ctrlKey || e.metaKey, focused = document.activeElement?.matches?.('button:focus-visible,select');
  if (k === 'Escape') { e.preventDefault(); return now().escape(); } if (busy()) { if (!HELD.includes(k)) return e.preventDefault(); now().key(e, k, cmd); return; } if (focused && !cmd && [' ', 'Enter', 'ArrowUp', 'ArrowDown', 'Tab'].includes(k)) return; // somebody who walks through the buttons with the keyboard
  const shared = { ' ': () => e.repeat || play(e.shiftKey), Tab: !cmd && !e.altKey && !e.shiftKey && (() => show(app.view === 'song' ? 'piece' : 'song')) }, go = shared[k] || (cmd && k === 'z' ? e.shiftKey ? redo : undo : cmd && k === 'y' ? redo : !cmd && k === '?' ? help : now().key(e, k, cmd)); if (!go) return; e.preventDefault(); if (!HELD.includes(k)) song.shut(); go();
});
addEventListener('keyup', e => { if (HELD.includes(e.key) && busy()) now().key(e, e.key, false); });

openSong(memory().open || 'sunny'); if (came) toast('Your songs from the first editor are here, made into pieces');
if (new URLSearchParams(location.search).has('debug')) window.editor = { app, piece, song, get id() { return id; } }; // for the scripts that test the editor
