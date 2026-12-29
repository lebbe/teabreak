// What the song editor does to a song, without a screen: every way to change the notes of a piece, and to move the blocks of a song. How a song is stored is in score.js.
// Notes and blocks are never changed, only replaced, so an old version of a song is always whole: that is the undo.
import { BAR, KEYS, LO, HI, ROWS, TRACKS, SOUND, kind, barsOf, total } from './score.js';
export const nameOf = p => KEYS[p % 12] + (Math.floor(p / 12) - 1);
const end = n => n.at + n.len, byTime = (a, b) => a.at - b.at || a.p - b.p;
export const size = clip => clip.bars * BAR, range = clip => clip.drums ? [0, ROWS.length - 1] : [LO, HI];

// ---- the key: which seven notes belong (a minor key has the same notes as its major) ----
const MAJOR = [0, 2, 4, 5, 7, 9, 11];
export const inKey = (key, p) => MAJOR.includes((p - key + 120) % 12);
// The notes that always sound right over a chord: root, third and fifth. The third is the one that is in the key
export const tones = (key, chord) => { const r = KEYS.indexOf(chord); return [r, (r + (inKey(key, r + 4) ? 4 : 3)) % 12, (r + 7) % 12]; };

// ---- changing notes. Everything goes through settle ----
// A piece has one note at a time, the drums as many as they like. A note that is put down wins, as in Live: a note that begins under it is gone, a note that was already sounding is cut short
export function settle(clip, still, put) {
  const last = size(clip), [lo, hi] = range(clip), { drums } = clip, fresh = [];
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
export function move(clip, sel, dt, dp, copy) {
  const [lo, hi] = range(clip), { from, to } = span(sel), ps = sel.map(n => n.p); dt = clamp(dt, -from, size(clip) - to); dp = clamp(dp, lo - Math.min(...ps), hi - Math.max(...ps));
  if (!dt && !dp) return { notes: clip.notes, sel }; return settle(clip, copy ? clip.notes : rest(clip.notes, sel), sel.map(n => ({ ...n, at: n.at + dt, p: n.p + dp })));
}
export function stretch(clip, sel, by, left) {
  if (clip.drums) return { notes: clip.notes, sel };
  const put = sel.map(n => { const d = left ? clamp(by, -n.at, n.len - 1) : 0; return left ? { ...n, at: n.at + d, len: n.len - d } : { ...n, len: Math.max(1, n.len + by) }; });
  return settle(clip, rest(clip.notes, sel), put);
}
export const add = (clip, n) => settle(clip, clip.notes, [n]);
export const remove = (clip, sel) => ({ notes: rest(clip.notes, sel), sel: [] });
export const quantize = (clip, sel, grid) => settle(clip, rest(clip.notes, sel), sel.map(n => ({ ...n, at: Math.round(n.at / grid) * grid })));
export const chop = (clip, sel, grid) => clip.drums ? { notes: clip.notes, sel } : settle(clip, rest(clip.notes, sel), sel.flatMap(n => { const out = []; for (let at = n.at; at < end(n);) { const to = Math.min(end(n), (Math.floor(at / grid) + 1) * grid); out.push({ ...n, at, len: to - at }); at = to; } return out; }));
// How long a copied group is. More than half a bar is meant as whole bars, also when it ends with a rest: otherwise the copy would come too early
export const length = sel => { const { from, to } = span(sel), n = to - from; return n > BAR / 2 ? Math.ceil(n / BAR) * BAR : n; };
export const pick = (clip, sel) => { const { from } = span(sel); return { drums: !!clip.drums, long: length(sel), notes: sel.map(n => ({ ...n, at: n.at - from })) }; };
// Puts a copied group down at a place. Notes replace what was there, drums are laid on top
export function paste(clip, got, at) {
  if (!got?.notes.length || got.drums !== !!clip.drums) return null; const to = at + got.long, still = clip.drums ? clip.notes : clip.notes.flatMap(n => n.at >= at && n.at < to ? [] : n.at < at && end(n) > at ? [{ ...n, len: at - n.at }] : [n]);
  const out = settle(clip, still, got.notes.map(n => ({ ...n, at: n.at + at }))); return out.sel.length ? out : null;
}
export const louder = (clip, sel, by) => { const s = new Set(sel), put = []; return { notes: clip.notes.map(n => { if (!s.has(n)) return n; const v = Math.round(clamp((n.v ?? 1) + by, .1, 2) * 100) / 100, { v: _, ...o } = n, q = v === 1 ? o : { ...o, v }; put.push(q); return q; }), sel: put }; };
// A new chord takes the notes of its bar with it, when they are only the root and the fifth of the old one: a bass or a guitar. A melody is left alone
export function chord(clip, bar, name) {
  const old = KEYS.indexOf(clip.chords[bar]), to = KEYS.indexOf(name), chords = clip.chords.map((c, i) => i === bar ? name : c), mine = clip.notes.filter(n => Math.floor(n.at / BAR) === bar); if (!mine.every(n => [0, 7].includes((n.p - old + 120) % 12))) return { ...clip, chords };
  let by = (to - old + 12) % 12; if (by > 6) by -= 12; const ps = mine.map(n => n.p + by); if (Math.min(...ps) < LO) by += 12; if (Math.max(...ps) > HI) by -= 12; return { ...clip, chords, notes: clip.notes.map(n => mine.includes(n) ? { ...n, p: n.p + by } : n) };
}
// Longer: the piece is repeated. Shorter: the rest is cut off
export function resize(clip, bars) {
  const l = [], was = size(clip), last = bars * BAR; for (let o = 0; o < last; o += was) for (const n of clip.notes) if (n.at + o < last) l.push({ ...n, at: n.at + o, len: Math.min(n.len, last - n.at - o) });
  return { ...clip, bars, ...clip.chords ? { chords: Array.from({ length: bars }, (_, b) => clip.chords[b % clip.bars]) } : {}, notes: l };
}

// ---- blocks. A track plays one block at a time ----
const NOTES = Object.keys(TRACKS).filter(t => kind(t) === 'notes'), DRUMS = Object.keys(TRACKS).filter(t => kind(t) === 'drums'), family = t => kind(t) === 'notes' ? NOTES : kind(t) === 'drums' ? DRUMS : ['filter'];
export const block = (track, clip, at) => ({ track, clip, at, up: 0, skip: 0, cut: 0, vol: 1 });
// What is heard of a block, in sixteenths from the start of the song
export const heard = (s, b) => ({ from: b.at * BAR + (b.skip || 0), to: (b.at + barsOf(s, b)) * BAR - (b.cut || 0) });
const bend = (b, k) => Math.round(b.from * (b.to / b.from) ** k);
// A block that is put down wins. What it covers of another one is muted there, not lost: a block in the middle of another leaves both ends of it
export function place(s, still, put) {
  const old = still.flatMap(o => { let left = [o]; for (const m of put) if (m.track === o.track) { const a = heard(s, m); left = left.flatMap(q => { const h = heard(s, q); if (a.to <= h.from || a.from >= h.to) return [q]; const out = [];
    if (q.track === 'filter') { if (h.from < a.from) out.push({ ...q, bars: m.at - q.at, to: bend(q, (m.at - q.at) / q.bars) }); if (h.to > a.to) { const e = m.at + m.bars; out.push({ ...q, at: e, bars: q.at + q.bars - e, from: bend(q, (e - q.at) / q.bars) }); } return out; }
    if (h.from < a.from) out.push({ ...q, cut: q.cut + h.to - a.from }); if (h.to > a.to) out.push({ ...q, skip: q.skip + a.to - h.from }); return out; }); } return left; });
  return { blocks: [...old, ...put], sel: put };
}
const others = (s, sel) => { const x = new Set(sel); return s.blocks.filter(b => !x.has(b)); }, ends = (s, sel) => ({ from: Math.min(...sel.map(b => b.at)), to: Math.max(...sel.map(b => b.at + barsOf(s, b))) });
export const MOST = 512; // bars
// lanes: how many tracks down. A group only changes track when all of it can
export function shift(s, sel, bars, lanes = 0, copy) {
  const { from, to } = ends(s, sel); bars = clamp(bars, -from, MOST - to); const go = b => family(b.track)[family(b.track).indexOf(b.track) + lanes]; if (!sel.every(go)) lanes = 0; if (!bars && !lanes) return { blocks: s.blocks, sel };
  return place(s, copy ? s.blocks : others(s, sel), sel.map(b => ({ ...b, at: b.at + bars, track: go(b) })));
}
export const lanesBetween = (a, b) => kind(a) === kind(b) ? family(a).indexOf(b) - family(a).indexOf(a) : 0;
export const drop = (s, sel) => ({ blocks: others(s, sel), sel: [] });
const each = (s, sel, f) => { const m = new Map(sel.map(b => [b, f(b)])); return { blocks: s.blocks.map(b => m.get(b) || b), sel: sel.map(b => m.get(b)) }; };
export const raise = (s, sel, by) => each(s, sel, b => b.track === 'filter' || kind(b.track) === 'drums' ? b : { ...b, up: clamp(b.up + by, -48, 48) });
export const set = (s, sel, o) => each(s, sel, b => { const q = { ...b }; for (const [k, v] of Object.entries(o)) if (k in b) q[k] = v; return q; });
// Mute the start (skip) or the end (cut) up to so many sixteenths. When more is heard than before, this block wins over its neighbours
export function mute(s, sel, side, n) { const put = sel.map(b => b.track === 'filter' ? b : { ...b, [side]: clamp(n, 0, barsOf(s, b) * BAR - 1 - b[side === 'skip' ? 'cut' : 'skip']) }); return place(s, others(s, sel), put); }
// The edges of a block, pulled by so many sixteenths. A filter gets longer or shorter instead, in whole bars
export function trim(s, sel, by, left) {
  const put = sel.map(b => { if (b.track === 'filter') { const d = Math.round(by / BAR); if (!left) return { ...b, bars: clamp(b.bars + d, 1, MOST - b.at) }; const m = clamp(d, -b.at, b.bars - 1); return { ...b, at: b.at + m, bars: b.bars - m }; } const all = barsOf(s, b) * BAR; return left ? { ...b, skip: clamp(b.skip + by, 0, all - 1 - b.cut) } : { ...b, cut: clamp(b.cut - by, 0, all - 1 - b.skip) }; });
  return place(s, others(s, sel), put);
}
export const grab = (s, sel) => { const { from, to } = ends(s, sel); return { bars: to - from, blocks: sel.map(b => ({ ...b, at: b.at - from })) }; };
export function lay(s, got, at) { const put = got.blocks.filter(b => b.track === 'filter' || s.clips[b.clip]).map(b => ({ ...b, at: b.at + at })); return put.length && at + got.bars <= MOST ? place(s, s.blocks, put) : null; }
export const newId = s => { let n = 1; while (s.clips[`p${n}`]) n++; return `p${n}`; };
export const freeName = (s, name) => { const have = new Set(Object.values(s.clips).map(c => c.name)), stem = name.replace(/ \d+$/, ''); if (!have.has(name)) return name; let n = 2; while (have.has(`${stem} ${n}`)) n++; return `${stem} ${n}`; };
export const empty = (s, bars, drums, name = drums ? 'Beat' : 'Piece') => ({ name: freeName(s, name), bars, ...drums ? { drums: true } : { chords: Array(bars).fill(KEYS[s.key]) }, notes: [] });
// These blocks get a piece of their own, so that a change to it is not heard anywhere else
export function own(s, sel) { const clips = { ...s.clips }, ids = new Map(); for (const b of sel) if (b.clip && !ids.has(b.clip)) { const id = newId({ clips }); ids.set(b.clip, id); clips[id] = { ...clips[b.clip], name: freeName({ clips }, clips[b.clip].name) }; } const next = { ...s, clips }, got = each(s, sel, b => b.clip ? { ...b, clip: ids.get(b.clip) } : b); return { song: { ...next, blocks: got.blocks }, sel: got.sel }; }
export function forget(s, id) { const { [id]: _, ...clips } = s.clips; return { ...s, clips, blocks: s.blocks.filter(b => b.clip !== id) }; }
// A piece got shorter: its blocks may not mute more than there is, and longer: they may not run into each other
export function changeClip(s, id, clip) { const was = s.clips[id], next = { ...s, clips: { ...s.clips, [id]: clip } }; if (was.bars === clip.bars) return next; const mine = s.blocks.filter(b => b.clip === id).map(b => { const all = size(clip), skip = Math.min(b.skip, all - 1); return { ...b, skip, cut: clamp(b.cut, 0, all - 1 - skip) }; }).sort((a, b) => a.at - b.at); let blocks = s.blocks.filter(b => b.clip !== id); for (const b of mine) blocks = place(next, blocks, [b]).blocks; return { ...next, blocks }; }
export function fresh(name) { // a song to begin with: something to play to, and an empty melody
  const chords = ['D', 'A', 'B', 'G'], low = [38, 33, 35, 31], eight = f => low.flatMap((r, b) => [...Array(8).keys()].map(i => ({ at: b * BAR + i * 2, len: 2, p: f(r, i) }))), hits = (p, l) => [0, 1, 2, 3].flatMap(b => l.map(i => ({ at: b * BAR + i, len: 1, p })));
  const clips = { p1: { name: 'Melody', bars: 8, chords: [...chords, ...chords], notes: [] }, p2: { name: 'Bass', bars: 4, chords, notes: eight((r, i) => r + i % 2 * 12) }, p3: { name: 'Guitar', bars: 4, chords, notes: eight(r => r + 12) }, p4: { name: 'Beat', bars: 4, drums: true, notes: [...hits(0, [0, 4, 8, 12]), ...hits(1, [4, 12]), ...hits(2, [2, 6, 10, 14]), ...hits(3, [1, 3, 5, 7, 9, 11, 13, 15])].sort(byTime) } };
  return { name, key: 2, back: 0, sound: { ...SOUND }, clips, blocks: [block('lead', 'p1', 0), ...['p3', 'p2', 'p4'].flatMap((c, i) => [0, 4].map(at => block(['guitar', 'bass', 'drums'][i], c, at)))] };
}

// ---- files ----
// A piece as a standard MIDI file
export function midiFile(clip, bpm) {
  const SIX = 24, GM = [36, 39, 46, 70, 38, 49], ch = clip.drums ? 9 : 0, bytes = (n, k) => [...Array(k).keys()].map(i => n >> 8 * (k - 1 - i) & 255), vary = n => { const o = [n & 127]; while (n >>= 7) o.unshift(n & 127 | 128); return o; }, text = s => [...s].map(c => c.charCodeAt(0) & 127), chunk = (id, d) => [...text(id), ...bytes(d.length, 4), ...d], name = text(clip.name);
  const ev = clip.notes.flatMap(n => { const p = clip.drums ? GM[n.p] : n.p; return [{ t: n.at * SIX, d: [0x90 | ch, p, clamp(Math.round((n.v ?? 1) * 100), 1, 127)] }, { t: end(n) * SIX, d: [0x80 | ch, p, 0], off: 1 }]; }).sort((a, b) => a.t - b.t || (b.off || 0) - (a.off || 0));
  let t = 0; const d = [0, 255, 81, 3, ...bytes(Math.round(6e7 / bpm), 3), 0, 255, 88, 4, 4, 2, 24, 8, 0, 255, 3, name.length, ...name]; for (const e of ev) { d.push(...vary(e.t - t), ...e.d); t = e.t; } return Uint8Array.from([...chunk('MThd', [0, 0, 0, 1, 0, SIX * 4]), ...chunk('MTrk', [...d, ...vary(size(clip) * SIX - t), 255, 47, 0])]);
}
export const fileName = (s, or = 'song') => s.replace(/[^\p{L}\p{N} _-]/gu, '').trim() || or;
// Several files in one, not packed any tighter
export function zip(files) {
  const crc = d => { let c = -1; for (const b of d) { c ^= b; for (let k = 0; k < 8; k++) c = c >>> 1 ^ (c & 1 ? 0xedb88320 : 0); } return ~c >>> 0; }, le = (n, k) => [...Array(k).keys()].map(i => n >>> 8 * i & 255), out = [], list = []; let at = 0;
  for (const { name, data } of files) { const n = new TextEncoder().encode(name), h = [...le(20, 2), ...le(0x800, 2), 0, 0, 0, 0, 0x21, 0, ...le(crc(data), 4), ...le(data.length, 4), ...le(data.length, 4), ...le(n.length, 2), 0, 0], a = [0x50, 0x4b, 3, 4, ...h, ...n]; out.push(...a, ...data); list.push(0x50, 0x4b, 1, 2, 20, 0, ...h, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, ...le(at, 4), ...n); at += a.length + data.length; }
  return Uint8Array.from([...out, ...list, 0x50, 0x4b, 5, 6, 0, 0, 0, 0, ...le(files.length, 2), ...le(files.length, 2), ...le(list.length, 4), ...le(at, 4), 0, 0]);
}
