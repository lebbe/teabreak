import test from 'node:test'; import assert from 'node:assert/strict'; 
import { SONGS, THEME, BPM, PHRASE, Conductor, FORM, line, part, menu, start, go, far, quiet, stop, playing } from '../js/music.js'; import { PIPES } from '../js/sim.js';
const KEYS = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
test('every pipe has its own song, and every bar adds up', () => {
  assert.deepEqual(Object.keys(SONGS), Object.keys(PIPES)); const seen = new Set();
  for (const [id, s] of Object.entries(SONGS)) { assert.ok([4, 8, 16].includes(s.tune.length)); assert.equal(s.tune.length % s.chords.length, 0); for (const k of ['kick', 'hat', 'shake', 'clap']) for (const row of [s[k]].flat()) assert.equal(row.length, 16, `${id} ${k}`); let over = 0; seen.add(s.tune.join());
    s.tune.forEach((bar, i) => { const l = line(bar), long = l.reduce((n, q) => n + q.len, 0); if (over) assert.ok(l[0].name === 'r' && l[0].len >= Math.min(over, 16), `${id} ${i}: the last note still rings`); over = Math.max(0, over - 16, long - 16); assert.ok(long === 16 || long > 16 && l.at(-1).f && l.at(-1).at < 16, `${id} ${i}`); assert.ok(l.every(q => q.name === 'r' || q.f > 300 && q.f < 1500), `${id} ${i}`);
      // at least half of the bar rests on the chord
      const root = KEYS.indexOf(s.chords[i % s.chords.length]), on = l.filter(q => [0, 3, 4, 7].includes((KEYS.indexOf(q.name.slice(0, -1)) - root + 12) % 12) || q.name === 'r').reduce((n, q) => n + q.len, 0); assert.ok(on >= 8, `${id} bar ${i + 1}: ${on}`); }); }
  assert.equal(seen.size, 4);
});
test('the song lasts the whole minute and goes on after it', () => { const bars = FORM.reduce((n, f) => n + f[0], 0); assert.ok(bars * 240 / BPM > 60); assert.equal(part(0).who, FORM[0][1]); assert.equal(part(bars).who, FORM[1][1]); for (let b = 0; b < 300; b++) assert.ok(part(b)); });
test('the menu theme is a song of its own: bars add up, and the melody rests on the chords', () => {
  assert.ok(!('menu' in SONGS));
  for (const [id, { chords, tune }] of Object.entries(THEME.tunes)) { assert.equal(chords.length, tune.length, id);
    tune.forEach((bar, i) => { const l = line(bar), root = KEYS.indexOf(chords[i]), at = `${id} bar ${i + 1}`; assert.ok(root >= 0, at); assert.equal(l.reduce((n, q) => n + q.len, 0), 16, at); assert.ok(l.every(q => q.name === 'r' || q.f > 300 && q.f < 1200), at);
      const tones = [0, chords[i] === 'B' ? 3 : 4, 7].map(n => (n + root) % 12), key = q => KEYS.indexOf(q.name.slice(0, -1)); // D major, so B is minor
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

test('one count through every change of song: it waits for the end of the phrase, and never skips or repeats a beat', () => {
  const param = () => ({ value: 0, setValueAtTime() {}, setTargetAtTime() {}, cancelScheduledValues() {} }), node = () => ({ connect: n => n, disconnect() {}, start() {}, stop() {}, gain: param(), frequency: param(), detune: param(), Q: param(), delayTime: param(), threshold: param(), ratio: param(), release: param() });
  const ac = { currentTime: 0, sampleRate: 800, createBuffer: (c, n) => ({ getChannelData: () => new Float32Array(n) }) }; for (const k of ['Gain', 'BiquadFilter', 'DynamicsCompressor', 'Oscillator', 'WaveShaper', 'Delay', 'BufferSource']) ac['create' + k] = node;
  const real = globalThis.setTimeout; globalThis.setTimeout = () => 0; const six = 60 / BPM / 4, c = new Conductor(ac, node()), log = [];
  const run = seconds => { for (const end = ac.currentTime + seconds; ac.currentTime < end; ac.currentTime += .04) { const n0 = c.next, b0 = c.band, s0 = b0?.step; c.until(ac.currentTime + .14); if (c.band !== b0) log.push({ where: c.band.where, from: b0 && s0 + Math.round((c.next - n0) / six) - (c.band.step - (c.band.song.form ? THEME.form[0][0] * 16 : 0)), old: b0 }); assert.ok(Math.abs((c.next - .06) / six - Math.round((c.next - .06) / six)) < 1e-6); } };
  try {
    c.ask('menu'); run(9.3); c.ask('ice'); run(8); assert.equal(c.band.where, 'ice'); run(5); c.ask('menu'); run(1); c.ask('ice'); run(20); assert.equal(c.band.where, 'ice', 'back before the phrase was over: the song just goes on');
    for (const w of ['menu', 'storm', 'menu', 'night', 'menu', 'sunny', 'menu']) { run(3.7); c.ask(w); run(PHRASE * 16 * six + .1); assert.equal(c.band.where, w); }
    assert.equal(log.length, 9); for (const { old, from } of log.slice(1)) { const p = part(from / 16, old.song.form); assert.equal(from % 16, 0); assert.equal(p.bar % PHRASE, 0); }
  } finally { globalThis.setTimeout = real; }
});
