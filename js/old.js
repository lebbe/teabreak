// Songs from the first editor (0.30.0) had one melody, bass, guitar and beat, and shared one plan for the minute. This makes them into pieces and blocks, so that nobody loses a song.
import { BAR, KEYS, SOUND } from './score.js';
// bars, and who plays. k kick, b bass, g guitar, h hats, c clap, s shaker, r drum roll at the end, 1-3 the melody: soft, full, with an octave on top
const PLAN = [[4, 'kbghr'], [8, 'kbghc1'], [8, 'kbghcs2r'], [4, 'g1r'], [8, 'kbghcs3'], [4, 'kbhcsr'], [8, 'kbghcs3r']], LETTER = ['k', 'c', 'h', 's'];
const RANGE = { lead: [63, 90], low: [28, 55], riff: [40, 67], drums: [0, 3] };
export const whole = s => !!s && [4, 8, 16].includes(s.bars) && Array.isArray(s.chords) && s.chords.length === s.bars && s.chords.every(c => KEYS.includes(c)) && ['sawtooth', 'square'].includes(s.wave) && typeof s.name === 'string' && Number.isInteger(s.key) && s.key >= 0 && s.key < 12 && Object.entries(RANGE).every(([t, [lo, hi]]) => Array.isArray(s[t]) && s[t].every(n => n && [n.at, n.len, n.p].every(Number.isInteger) && n.at >= 0 && n.len > 0 && n.at + n.len <= s.bars * BAR && n.p >= lo && n.p <= hi));
// Collects pieces, and gives the same piece back when it is asked for the same music
export function shelf() { const clips = {}, known = new Map(); let id = 0; return { clips, put(name, bars, notes, chords) { const key = JSON.stringify([bars, notes, !!chords]); if (!known.has(key)) { const same = Object.values(clips).filter(c => c.name.replace(/ \d+$/, '') === name).length; clips[`p${++id}`] = { name: same ? `${name} ${same + 1}` : name, bars, ...chords ? { chords } : { drums: true }, notes }; known.set(key, `p${id}`); } return known.get(key); } }; }
export const block = (track, clip, at, o = {}) => ({ track, clip, at, up: 0, skip: 0, cut: 0, vol: 1, ...o });
export const roll = calm => [...Array(BAR).keys()].filter(i => i >= 8 || calm && i % 2 === 0).map(i => ({ at: i, len: 1, p: 4, v: Math.round((.2 + i * .03) / .56 * 1000) / 1000 }));
export function renew(s) {
  const { clips, put } = shelf(), blocks = [], add = (track, clip, at) => blocks.push(block(track, clip, at)); let start = 0;
  for (const [n, who] of PLAN) {
    const has = c => who.includes(c), calm = !has('k');
    for (let q = 0; q < n; q += 4) {
      const at = start + q, from = at % s.bars, cut = t => s[t].filter(o => o.at >= from * BAR && o.at < (from + 4) * BAR).map(o => ({ at: o.at - from * BAR, len: Math.min(o.len, (from + 4) * BAR - o.at), p: o.p })), chords = s.chords.slice(from, from + 4);
      const tune = cut('lead'); if (tune.length && /[123]/.test(who)) { const c = put('Melody', 4, tune, chords); add(has('1') ? 'soft' : 'lead', c, at); if (has('3')) add('top', c, at); }
      const low = cut('low'); if (has('b') && low.length) add('bass', put('Bass', 4, low, chords), at);
      const riff = calm ? chords.map((c, b) => ({ at: b * BAR, len: BAR, p: KEYS.indexOf(c) + (KEYS.indexOf(c) < 4 ? 4 : 3) * 12 })) : cut('riff'); if (has('g') && riff.length) add('guitar', put(calm ? 'Guitar, long' : 'Guitar', 4, riff, chords), at);
      const beat = cut('drums').filter(o => has(LETTER[o.p]) && !(has('r') && q + 4 === n && o.p === 0 && o.at >= 60)); if (beat.length) add('drums', put('Beat', 4, beat), at);
    }
    add('more', put('Crash', 1, [{ at: 0, len: 1, p: 5 }]), start); if (has('r')) add('more', put('Roll', 1, roll(calm)), start + n - 1); start += n;
  }
  return { name: s.name, key: s.key, back: PLAN[0][0], sound: { ...SOUND, wave: s.wave, hard: s.hard ? 1 : 0 }, clips, blocks };
}
