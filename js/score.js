// What a song is. A song is one file in songs/: pieces of music (clips), and blocks that say which instrument plays which piece, and when.
// The song editor writes these files and the band in music.js plays them.
// clip: { name, bars, drums, chords, notes }. A note is { at, len, p, v }: start and length in sixteenths, p the key as a MIDI number (C4 is 60) or the drum, v how loud (1 when it is left out). The chords are only a help for the eye
// block: { track, clip, at, up, skip, cut, vol }: at which bar, up in half notes, how many sixteenths are silent at the start (skip) and at the end (cut)
// A block on the filter track has no clip: { track: 'filter', at, bars, from, to }. It opens or closes the filter of the bass and the guitar, in hertz
export const BAR = 16, KEYS = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'], LO = 24, HI = 96;
export const TRACKS = { lead: { name: 'Lead' }, soft: { name: 'Soft lead' }, top: { name: 'High lead' }, guitar: { name: 'Guitar' }, bass: { name: 'Bass' }, drums: { name: 'Drums', drums: true }, more: { name: 'Drums 2', drums: true }, filter: { name: 'Filter', filter: true } };
export const ROWS = ['kick', 'clap', 'hat', 'shake', 'snare', 'crash']; // p of a drum
export const LENGTHS = [1, 2, 4, 8, 16, 32];
// back: the bar the song goes back to after the end. late: the bars before that are only played from silence, not when another song hands over
export const SOUND = { wave: 'sawtooth', hard: 0, loud: .5, air: 19000, swing: 0, duck: .28, drums: 1, sing: 1, bright: [2600, 6500], echo: [.34, .3], bass: 900 };
export const kind = t => TRACKS[t].filter ? 'filter' : TRACKS[t].drums ? 'drums' : 'notes';
export const barsOf = (s, b) => b.track === 'filter' ? b.bars : s.clips[b.clip].bars;
export const total = s => s.blocks.reduce((n, b) => Math.max(n, b.at + barsOf(s, b)), 0) || 4;
export const back = s => Math.min(s.back, total(s) - 1);

// ---- the file ----
const int = (v, a, b) => Number.isInteger(v) && v >= a && v <= b, num = (v, a, b) => typeof v === 'number' && v >= a && v <= b;
// Makes a song of what is in a file, or null when it is not one. Nothing in it is trusted: it may come from anywhere
export function load(o) {
  try {
    if (o?.format !== 'teabreak-song' || o.v !== 1 || typeof o.name !== 'string' || !int(o.key, 0, 11) || !int(o.back, 0, 999)) return null;
    const x = o.sound || {}, sound = { ...SOUND }, two = (v, a, b) => Array.isArray(v) && v.length === 2 && v.every(n => num(n, a, b)); if (['sawtooth', 'square'].includes(x.wave)) sound.wave = x.wave; sound.hard = x.hard ? 1 : 0;
    for (const [k, a, b] of [['loud', 0, 1], ['air', 500, 20000], ['swing', 0, .6], ['duck', 0, 1], ['drums', 0, 2], ['sing', 0, 2], ['bass', 100, 8000]]) if (num(x[k], a, b)) sound[k] = x[k]; if (two(x.bright, 200, 16000)) sound.bright = [...x.bright]; if (two(x.echo, 0, .8)) sound.echo = [...x.echo];
    const clips = {}; for (const [id, c] of Object.entries(o.clips)) {
      if (!/^[a-z0-9]{1,20}$/.test(id) || typeof c.name !== 'string' || !LENGTHS.includes(c.bars) || !Array.isArray(c.notes) || c.notes.length > 4000) return null; const last = c.bars * BAR, drums = !!c.drums;
      const notes = c.notes.map(([at, len, p, v]) => { if (!int(at, 0, last - 1) || !int(len, 1, last - at) || !int(p, drums ? 0 : LO, drums ? ROWS.length - 1 : HI) || v !== undefined && !num(v, 0, 2)) throw 0; return v === undefined ? { at, len, p } : { at, len, p, v }; });
      const chords = drums ? undefined : Array.from({ length: c.bars }, (_, i) => KEYS.includes(c.chords?.[i]) ? c.chords[i] : KEYS[o.key]); clips[id] = { name: c.name.slice(0, 40), bars: c.bars, ...drums ? { drums } : { chords }, notes };
    }
    if (!Array.isArray(o.blocks) || o.blocks.length > 2000) return null;
    const blocks = o.blocks.map(b => {
      if (!Object.hasOwn(TRACKS, b.track) || !int(b.at, 0, 999)) throw 0; if (b.track === 'filter') { if (!int(b.bars, 1, 999) || !num(b.from, 50, 20000) || !num(b.to, 50, 20000)) throw 0; const { track, at, bars, from, to } = b; return { track, at, bars, from, to }; }
      if (!Object.hasOwn(clips, b.clip)) throw 0; const c = clips[b.clip], all = c.bars * BAR, { up = 0, skip = 0, cut = 0, vol = 1 } = b; if (!!c.drums !== (kind(b.track) === 'drums') || !int(up, -48, 48) || !int(skip, 0, all - 1) || !int(cut, 0, all - 1 - skip) || !num(vol, 0, 2)) throw 0;
      return { track: b.track, clip: b.clip, at: b.at, up, skip, cut, vol };
    });
    return { name: o.name.slice(0, 40), key: o.key, back: o.back, ...o.late ? { late: 1 } : {}, sound, clips, blocks };
  } catch { return null; }
}
// The other way: short, and with one line for each piece and each block, so that a change can be seen in git
export function pack(s) {
  const clips = Object.fromEntries(Object.entries(s.clips).map(([id, c]) => [id, { name: c.name, bars: c.bars, ...c.drums ? { drums: true } : { chords: c.chords }, notes: c.notes.map(n => n.v === undefined ? [n.at, n.len, n.p] : [n.at, n.len, n.p, n.v]) }])), order = Object.keys(TRACKS);
  const blocks = [...s.blocks].sort((a, b) => order.indexOf(a.track) - order.indexOf(b.track) || a.at - b.at).map(b => { const o = { ...b }; for (const [k, v] of [['up', 0], ['skip', 0], ['cut', 0], ['vol', 1]]) if (o[k] === v) delete o[k]; return o; });
  return { format: 'teabreak-song', v: 1, name: s.name, key: s.key, back: s.back, ...s.late ? { late: 1 } : {}, sound: s.sound, clips, blocks };
}
export function write(s) { const { clips, blocks, ...o } = pack(s), j = JSON.stringify; return `export default {\n${Object.entries(o).map(([k, v]) => `  ${j(k)}: ${j(v)}`).join(',\n')},\n  "clips": {\n${Object.entries(clips).map(([k, v]) => `    ${j(k)}: ${j(v)}`).join(',\n')}\n  },\n  "blocks": [\n${blocks.map(b => `    ${j(b)}`).join(',\n')}\n  ]\n}\n`; }
export function read(text) { try { return load(JSON.parse(text.replace(/^\uFEFF?\s*export\s+default\s*/, '').replace(/;\s*$/, ''))); } catch { return null; } } // only ever read as data, never run

// ---- for the band: everything that happens, sixteenth by sixteenth ----
export function compile(s) {
  const bars = total(s), last = bars * BAR, home = back(s) * BAR, steps = Array.from({ length: last }, () => ({ hits: [], tones: [] })), wrap = n => n < last ? n : home + (n - last) % (last - home);
  for (const b of s.blocks) {
    if (b.track === 'filter') { const all = b.bars * BAR; for (let k = 0; k < all; k += 4) steps[b.at * BAR + k].sweep = b.from * (b.to / b.from) ** (k / all); continue; }
    const c = s.clips[b.clip], stop = c.bars * BAR - b.cut, drums = kind(b.track) === 'drums';
    for (const n of c.notes) if (n.at >= b.skip && n.at < stop) { const e = { track: b.track, p: drums ? n.p : n.p + b.up, len: Math.min(n.len, stop - n.at), v: (n.v ?? 1) * b.vol }; steps[b.at * BAR + n.at][drums ? 'hits' : 'tones'].push(e); }
  }
  for (const b of s.blocks) if (b.track === 'filter') { const e = steps[wrap((b.at + b.bars) * BAR)]; e.sweep ??= 0; } // 0: as the song has it without a filter
  return { bars, back: home / BAR, steps, wrap, kick: Array.from({ length: bars }, (_, b) => steps.slice(b * BAR, (b + 1) * BAR).some(e => e.hits.some(h => h.p === 0))) };
}
