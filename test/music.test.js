import test from 'node:test'; import assert from 'node:assert/strict';
import { SONGS, FORM, line, part } from '../js/music.js'; import { PIPES } from '../js/sim.js';
const KEYS = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
test('every pipe has its own song, and every bar adds up', () => {
  assert.deepEqual(Object.keys(SONGS), Object.keys(PIPES)); const seen = new Set();
  for (const [id, s] of Object.entries(SONGS)) { assert.equal(s.chords.length, 4); assert.equal(s.tune.length, 8); for (const k of ['kick', 'hat', 'shake', 'clap']) assert.equal(s[k].length, 16, `${id} ${k}`); seen.add(s.tune.join());
    s.tune.forEach((bar, i) => { const l = line(bar); assert.equal(l.reduce((n, q) => n + q.len, 0), 16, `${id} ${i}`); assert.ok(l.every(q => q.name === 'r' || q.f > 300 && q.f < 1500), `${id} ${i}`);
      // at least half of the bar rests on the chord
      const root = KEYS.indexOf(s.chords[i % 4]), on = l.filter(q => [0, 3, 4, 7].includes((KEYS.indexOf(q.name.slice(0, -1)) - root + 12) % 12) || q.name === 'r').reduce((n, q) => n + q.len, 0); assert.ok(on >= 8, `${id} bar ${i + 1}: ${on}`); }); }
  assert.equal(seen.size, 4);
});
test('the song lasts the whole minute and goes on after it', () => { const bars = FORM.reduce((n, f) => n + f[0], 0); for (const s of Object.values(SONGS)) assert.ok(bars * 240 / s.bpm > 60); assert.equal(part(0).who, FORM[0][1]); assert.equal(part(bars).who, FORM[1][1]); for (let b = 0; b < 300; b++) assert.ok(part(b)); });
