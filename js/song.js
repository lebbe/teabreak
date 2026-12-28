// What the song editor knows about songs, without a screen: opening a song from js/music.js as notes, every way to change the notes, and writing it out again.
// A note is { at, len, p }: start and length in sixteenths from the start of the song, and p the key as a MIDI number (C4 is 60), or the row when it is a drum. Notes are never changed, only replaced, so an old version of a song is always whole: that is the undo.
import { line } from './music.js';
export const KEYS = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'], BAR = 16;
const HIT = { kick: 'x', clap: 'x', hat: 'o', shake: 'x' }; // how the engine writes a hit
// letter: who it is in the band. The ranges are what a phone can play and the engine is made for
export const TRACKS = { lead: { name: 'Melody', letter: '123', lo: 63, hi: 90 }, low: { name: 'Bass', letter: 'b', lo: 28, hi: 55 }, riff: { name: 'Guitar', letter: 'g', lo: 40, hi: 67 }, drums: { name: 'Drums', lo: 0, hi: 3, drums: true } };
export const ROWS = ['kick', 'clap', 'hat', 'shake']; // p of a drum: 0 is the kick, at the bottom
export const nameOf = p => KEYS[p % 12] + (Math.floor(p / 12) - 1);
const midi = name => KEYS.indexOf(name.slice(0, -1)) + (+name.at(-1) + 1) * 12, end = n => n.at + n.len, byTime = (a, b) => a.at - b.at || a.p - b.p;
export const size = song => song.bars * BAR;
// The root the bass and the guitar play for a chord, in the same register as the engine
const root = (chord, extra) => KEYS.indexOf(chord) + ((KEYS.indexOf(chord) < 4 ? 2 : 1) + 1 + extra) * 12;
const plain = { low: (c, b) => [...Array(8).keys()].map(i => ({ at: b * BAR + i * 2, len: 2, p: root(c, 0) + (i % 2) * 12 })), riff: (c, b) => [...Array(8).keys()].map(i => ({ at: b * BAR + i * 2, len: 2, p: root(c, 1) })) };

const read = bars => bars.flatMap((bar, b) => line(bar).filter(q => q.f).map(q => ({ at: b * BAR + q.at, len: q.len, p: midi(q.name) })));
export function open(s, name) {
  const bars = s.tune.length, chords = [...Array(bars).keys()].map(b => s.chords[b % s.chords.length]), all = l => [...Array(bars).keys()].map(b => l[b % l.length]);
  const drums = ROWS.flatMap((k, p) => [...Array(bars).keys()].flatMap(b => [...(typeof s[k] === 'string' ? s[k] : s[k][b % s[k].length])].flatMap((c, i) => c === '.' ? [] : [{ at: b * BAR + i, len: 1, p }])));
  const song = { name, bars, chords, wave: s.wave, hard: s.hard ? 1 : 0, lead: read(s.tune), low: s.low ? read(all(s.low)) : chords.flatMap(plain.low), riff: s.riff ? read(all(s.riff)) : chords.flatMap(plain.riff), drums: drums.sort(byTime) };
  return { ...song, key: keyOf(song) };
}
export const blank = name => { const chords = ['D', 'A', 'B', 'G', 'D', 'A', 'B', 'G']; return { ...open({ chords, wave: 'sawtooth', kick: 'x...x...x...x...', hat: '..o...o...o...o.', shake: '.x.x.x.x.x.x.x.x', clap: '....x.......x...', tune: chords.map(() => 'r.16') }, name), key: 2 }; };
// From the browser's memory: anything that is not a whole song is left alone
export const whole = s => !!s && [4, 8, 16].includes(s.bars) && Array.isArray(s.chords) && s.chords.length === s.bars && s.chords.every(c => KEYS.includes(c)) && ['sawtooth', 'square'].includes(s.wave) && typeof s.name === 'string' && Number.isInteger(s.key) && Object.entries(TRACKS).every(([t, { lo, hi }]) => Array.isArray(s[t]) && s[t].every(n => n && [n.at, n.len, n.p].every(Number.isInteger) && n.at >= 0 && n.len > 0 && end(n) <= size(s) && n.p >= lo && n.p <= hi));

// ---- the key: which seven notes belong. The major scale that fits the melody and the chords best (a minor key has the same notes as its major) ----
const MAJOR = [0, 2, 4, 5, 7, 9, 11];
export function keyOf(s) { const much = Array(12).fill(0); for (const n of s.lead) much[n.p % 12] += n.len; for (const c of s.chords) { much[KEYS.indexOf(c)] += 6; much[(KEYS.indexOf(c) + 7) % 12] += 3; } let best = 0, most = -1; for (let k = 0; k < 12; k++) { const v = MAJOR.reduce((a, d) => a + much[(k + d) % 12], 0) + much[k] * .01; if (v > most) { most = v; best = k; } } return best; }
export const inKey = (key, p) => MAJOR.includes((p - key + 120) % 12);
// The notes that always sound right over a chord: root, third and fifth. The third is the one that is in the key
export const tones = (key, chord) => { const r = KEYS.indexOf(chord); return [r, (r + (inKey(key, r + 4) ? 4 : 3)) % 12, (r + 7) % 12]; };

// ---- changing notes. Everything goes through settle ----
// Each instrument plays one note at a time, the drums as many as they like. A note that is put down wins, as in Live: a note that begins under it is gone, a note that was already sounding is cut short
export function settle(track, still, put, song) {
  const last = size(song), { lo, hi, drums } = TRACKS[track], fresh = [];
  for (const n of [...put].sort((a, b) => a.at - b.at)) {
    if (n.at < 0 || n.at >= last || n.p < lo || n.p > hi) continue; const cut = end(n) > last ? { ...n, len: last - n.at } : n, before = fresh.at(-1);
    if (drums) { if (!fresh.some(o => o.at === cut.at && o.p === cut.p)) fresh.push(cut); continue; }
    if (before?.at === cut.at) { fresh[fresh.length - 1] = cut; continue; } if (before && end(before) > cut.at) fresh[fresh.length - 1] = { ...before, len: cut.at - before.at }; fresh.push(cut);
  }
  const old = still.flatMap(n => { for (const m of fresh) { if (drums) { if (m.at === n.at && m.p === n.p) return []; continue; } if (n.at >= m.at && n.at < end(m)) return []; if (n.at < m.at && end(n) > m.at) n = { ...n, len: m.at - n.at }; } return [n]; });
  return { notes: [...old, ...fresh].sort(byTime), sel: fresh };
}
const rest = (notes, sel) => { const s = new Set(sel); return notes.filter(n => !s.has(n)); };
const span = sel => ({ from: Math.min(...sel.map(n => n.at)), to: Math.max(...sel.map(end)) });
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
// The whole group stops at the edge, so that it keeps its shape
export function move(track, song, sel, dt, dp, copy) {
  const { lo, hi } = TRACKS[track], { from, to } = span(sel), ps = sel.map(n => n.p); dt = clamp(dt, -from, size(song) - to); dp = clamp(dp, lo - Math.min(...ps), hi - Math.max(...ps));
  if (!dt && !dp) return { notes: song[track], sel }; return settle(track, copy ? song[track] : rest(song[track], sel), sel.map(n => ({ ...n, at: n.at + dt, p: n.p + dp })), song);
}
export function stretch(track, song, sel, by, left) {
  if (TRACKS[track].drums) return { notes: song[track], sel };
  const put = sel.map(n => { const d = left ? clamp(by, -n.at, n.len - 1) : 0; return left ? { ...n, at: n.at + d, len: n.len - d } : { ...n, len: Math.max(1, n.len + by) }; });
  return settle(track, rest(song[track], sel), put, song);
}
export const add = (track, song, n) => settle(track, song[track], [n], song);
export const remove = (track, song, sel) => ({ notes: rest(song[track], sel), sel: [] });
export const quantize = (track, song, sel, grid) => settle(track, rest(song[track], sel), sel.map(n => ({ ...n, at: Math.round(n.at / grid) * grid })), song);
export const chop = (track, song, sel, grid) => TRACKS[track].drums ? { notes: song[track], sel } : settle(track, rest(song[track], sel), sel.flatMap(n => { const out = []; for (let at = n.at; at < end(n);) { const to = Math.min(end(n), (Math.floor(at / grid) + 1) * grid); out.push({ ...n, at, len: to - at }); at = to; } return out; }), song);
// How long a copied group is. More than half a bar is meant as whole bars, also when it ends with a rest: otherwise the copy would come too early
export const length = sel => { const { from, to } = span(sel), n = to - from; return n > BAR / 2 ? Math.ceil(n / BAR) * BAR : n; };
export const pick = (track, sel) => { const { from } = span(sel); return { drums: !!TRACKS[track].drums, long: length(sel), notes: sel.map(n => ({ ...n, at: n.at - from })) }; };
// Puts a copied group down at a place. A melody replaces what was there, drums are laid on top. From another instrument it is moved by whole octaves until it fits
export function paste(track, song, clip, at) {
  const { lo, hi, drums } = TRACKS[track]; if (!clip?.notes.length || clip.drums !== !!drums) return null;
  let up = 0; if (!drums) { const ps = clip.notes.map(n => n.p), a = Math.min(...ps), b = Math.max(...ps); while (a + up < lo) up += 12; while (b + up > hi) up -= 12; if (a + up < lo) return null; }
  const to = at + clip.long, still = drums ? song[track] : song[track].flatMap(n => n.at >= at && n.at < to ? [] : n.at < at && end(n) > at ? [{ ...n, len: at - n.at }] : [n]);
  const got = settle(track, still, clip.notes.map(n => ({ ...n, at: n.at + at, p: n.p + up })), song); return got.sel.length ? got : null;
}
// A new chord takes the bass and the guitar of its bar with it. The melody is the player's own
export function chord(song, bar, name) {
  const by = root(name, 0) - root(song.chords[bar], 0), chords = song.chords.map((c, i) => i === bar ? name : c), shift = t => song[t].map(n => { if (Math.floor(n.at / BAR) !== bar) return n; let p = n.p + by; while (p > TRACKS[t].hi) p -= 12; while (p < TRACKS[t].lo) p += 12; return { ...n, p }; });
  return { ...song, chords, low: shift('low'), riff: shift('riff') };
}
// Longer: the song is repeated. Shorter: the rest is cut off
export function resize(song, bars) {
  const out = { ...song, bars, chords: [...Array(bars).keys()].map(b => song.chords[b % song.bars]) }, was = size(song), last = bars * BAR;
  for (const t of Object.keys(TRACKS)) { const l = []; for (let o = 0; o < last; o += was) for (const n of song[t]) if (n.at + o < last) l.push(n.at + o === n.at && end(n) <= last ? n : { ...n, at: n.at + o, len: Math.min(n.len, last - n.at - o) }); out[t] = l; }
  return out;
}

// ---- writing it out ----
// A note longer than what is left of its bar rings on, and the next bar begins with the rest of it as a rest
function write(notes, bars) {
  const out = [], sorted = [...notes].sort(byTime); let at = 0; // how far the last note has come
  for (let b = 0; b < bars; b++) {
    const from = b * BAR, stop = from + BAR, words = at > from ? [`r.${Math.min(at - from, BAR)}`] : []; at = Math.max(at, from);
    for (const n of sorted) if (n.at >= from && n.at < stop) { if (n.at > at) words.push(`r.${n.at - at}`); words.push(`${nameOf(n.p)}.${n.len}`); at = end(n); }
    if (at < stop) { words.push(`r.${stop - at}`); at = stop; } out.push(words.join(' '));
  }
  return out;
}
const shorter = l => { while (l.length > 4 && l.length % 2 === 0 && l.slice(0, l.length / 2).join() === l.slice(l.length / 2).join()) l = l.slice(0, l.length / 2); return l; };
export function toSong(song) {
  const rows = ROWS.map((k, p) => [k, [...Array(song.bars).keys()].map(b => { const r = Array(BAR).fill('.'); for (const n of song.drums) if (n.p === p && Math.floor(n.at / BAR) === b) r[n.at % BAR] = HIT[k]; return r.join(''); })]);
  const same = t => JSON.stringify(song.chords.flatMap(plain[t])) === JSON.stringify([...song[t]].sort(byTime).map(({ at, len, p }) => ({ at, len, p })));
  return { chords: shorter(song.chords), wave: song.wave, ...song.hard ? { hard: 1 } : {}, ...Object.fromEntries(rows.map(([k, l]) => [k, l.every(r => r === l[0]) ? l[0] : l])), tune: write(song.lead, song.bars), ...same('low') ? {} : { low: write(song.low, song.bars) }, ...same('riff') ? {} : { riff: write(song.riff, song.bars) } };
}
export function code(song, id) {
  const q = v => typeof v === 'string' ? `'${v}'` : `[${v.map(q).join(', ')}]`, { tune, low, riff, ...o } = toSong(song), long = (k, l) => `${k}: [\n${l.reduce((a, b, i) => { i % 4 ? a[a.length - 1].push(q(b)) : a.push([q(b)]); return a; }, []).map(r => '    ' + r.join(', ')).join(',\n')}]`;
  return `  ${id}: { ${Object.entries(o).map(([k, v]) => `${k}: ${typeof v === 'number' ? v : q(v)}`).join(', ')}, ${[['tune', tune], ['low', low], ['riff', riff]].filter(e => e[1]).map(e => long(...e)).join(', ')} },`;
}
// A standard MIDI file: one track for each instrument. The guitar is written as the power chord it plays
export function midiFile(song, bpm) {
  const SIX = 24, bytes = (n, k) => [...Array(k).keys()].map(i => n >> 8 * (k - 1 - i) & 255), vary = n => { const o = [n & 127]; while (n >>= 7) o.unshift(n & 127 | 128); return o; }, text = s => [...s].map(c => c.charCodeAt(0) & 127), chunk = (id, d) => [...text(id), ...bytes(d.length, 4), ...d];
  const track = (name, ch, notes) => { const ev = notes.flatMap(n => [{ t: n.at * SIX, d: [0x90 | ch, n.p, 100] }, { t: end(n) * SIX, d: [0x80 | ch, n.p, 0], off: 1 }]).sort((a, b) => a.t - b.t || (b.off || 0) - (a.off || 0)); let t = 0; const d = [0, 255, 3, name.length, ...text(name)]; for (const e of ev) { d.push(...vary(e.t - t), ...e.d); t = e.t; } return chunk('MTrk', [...d, ...vary(size(song) * SIX - t), 255, 47, 0]); };
  const GM = [36, 39, 46, 70];
  return Uint8Array.from([...chunk('MThd', [...bytes(1, 2), ...bytes(5, 2), ...bytes(SIX * 4, 2)]), ...chunk('MTrk', [0, 255, 81, 3, ...bytes(Math.round(6e7 / bpm), 3), 0, 255, 88, 4, 4, 2, 24, 8, 0, 255, 47, 0]), ...track('Melody', 0, song.lead), ...track('Bass', 1, song.low), ...track('Guitar', 2, song.riff.flatMap(n => [0, 7, 12].map(d => ({ ...n, p: n.p + d })))), ...track('Drums', 9, song.drums.map(n => ({ ...n, p: GM[n.p] })))]);
}
