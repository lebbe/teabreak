import test from 'node:test'; import assert from 'node:assert/strict'; import { createHash } from 'node:crypto';
import { SONGS, THEME, FORM, line, part, menu, start, go, far, quiet, stop, playing } from '../js/music.js'; import { PIPES } from '../js/sim.js';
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
test('the four songs are as they were', () => assert.equal(createHash('sha256').update(JSON.stringify([SONGS, FORM])).digest('hex').slice(0, 16), '0560e4af2e0c4cb1'));
test('the menu theme is a song of its own: bars add up, and the melody rests on the chords', () => {
  assert.ok(!('menu' in SONGS)); for (const s of Object.values(SONGS)) assert.notEqual(s.bpm, THEME.bpm);
  for (const [id, { chords, tune }] of Object.entries(THEME.tunes)) { assert.equal(chords.length, tune.length, id);
    tune.forEach((bar, i) => { const l = line(bar), root = KEYS.indexOf(chords[i]), at = `${id} bar ${i + 1}`; assert.ok(root >= 0, at); assert.equal(l.reduce((n, q) => n + q.len, 0), 16, at); assert.ok(l.every(q => q.name === 'r' || q.f > 300 && q.f < 1200), at);
      const tones = [0, chords[i] === 'D' ? 3 : 4, 7].map(n => (n + root) % 12), key = q => KEYS.indexOf(q.name.slice(0, -1)); // F major, so D is minor
      assert.ok(l.filter(q => q.name === 'r' || tones.includes(key(q))).reduce((n, q) => n + q.len, 0) >= 8, at);
      for (const q of l) if (q.f && [0, 4, 8, 12].some(b => b >= q.at && b < q.at + q.len)) assert.ok(!tones.some(n => [1, 11].includes((key(q) - n + 12) % 12)), `${at}: ${q.name} rubs`); }); }
});
test('the theme is long, varied and has holes, and loops into the bar after the intro', () => {
  const { form } = THEME, all = form.reduce((n, [b]) => n + b, 0), once = form[0][0], bars = [...Array(all).keys()].map(b => part(b, form)), sung = p => p.x.lines[p.x.from + p.bar], sings = p => /[123]/.test(p.who) && sung(p).some(q => q.f);
  for (const [n, who, x] of form) { assert.ok(x.from + n <= x.lines.length, x.name); for (const k of ['kick', 'hat', 'shake', 'clap', 'strum']) assert.match(x[k], /^[xo.]{16}$/, `${x.name} ${k}`); if (x.bass) assert.match(x.bass, /^[0-9a-c][0-9a-c.]{15}$/); assert.ok(who.includes('b')); }
  const four = b => JSON.stringify([0, 1, 2, 3].map(i => { const p = part(b + i, form); return [p.who, p.x, p.bar]; })), seen = new Set(); for (let b = once; b < all; b += 4) seen.add(four(b)); assert.equal(seen.size, (all - once) / 4); assert.ok(all - once >= 32);
  const share = bars.filter(sings).length / all; assert.ok(share > .5 && share < .8, `${share}`); assert.deepEqual(part(all, form), part(once, form)); for (let b = 0; b < 500; b++) assert.ok(part(b, form));
});
test('without sound the music does nothing', () => { menu(undefined); start(undefined, 'sunny'); go(); far(true); quiet(true); stop(); assert.equal(playing(), null); });
