import test from 'node:test'; import assert from 'node:assert/strict'; 
import { SONGS, BPM, PHRASE, Conductor, menu, start, go, far, quiet, stop, playing } from '../js/music.js'; import { compile, total, back } from '../js/score.js'; import { PIPES } from '../js/sim.js';
test('every pipe has a song of its own, and so have the menus', () => { assert.deepEqual(Object.keys(SONGS), [...Object.keys(PIPES), 'menu']); for (const [id, s] of Object.entries(SONGS)) assert.ok(s, `songs/${id}.js is not a song`); assert.equal(new Set(Object.values(SONGS).map(s => JSON.stringify(s.clips))).size, 5); });
test('a song lasts a while, goes on after its end, and can be left at whole phrases', () => { for (const [id, s] of Object.entries(SONGS)) { const m = compile(s); assert.equal((total(s) - back(s)) % PHRASE, 0, `${id}: the part that is repeated is not whole phrases`); assert.ok(m.steps.some(e => e.tones.length), id); for (let n = 0; n < 9000; n += 7) { assert.ok(m.steps[m.wrap(n)], id); assert.equal(m.wrap(n) % 16, n % 16); } } });
test('the menu song only plays its intro from silence', () => assert.ok(SONGS.menu.late && back(SONGS.menu) > 0));
test('without sound the music does nothing', () => { menu(undefined); start(undefined, 'sunny'); go(); far(true); quiet(true); stop(); assert.equal(playing(), null); });

test('one count through every change of song: it waits for the end of the phrase, and never skips or repeats a beat', () => {
  const param = () => ({ value: 0, setValueAtTime() {}, setTargetAtTime() {}, cancelScheduledValues() {} }), node = () => ({ connect: n => n, disconnect() {}, start() {}, stop() {}, gain: param(), frequency: param(), detune: param(), Q: param(), delayTime: param(), threshold: param(), ratio: param(), release: param() });
  const ac = { currentTime: 0, sampleRate: 800, createBuffer: (c, n) => ({ getChannelData: () => new Float32Array(n) }) }; for (const k of ['Gain', 'BiquadFilter', 'DynamicsCompressor', 'Oscillator', 'WaveShaper', 'Delay', 'BufferSource']) ac['create' + k] = node;
  const real = globalThis.setTimeout; globalThis.setTimeout = () => 0; const six = 60 / BPM / 4, c = new Conductor(ac, node()), log = [];
  const run = seconds => { for (const end = ac.currentTime + seconds; ac.currentTime < end; ac.currentTime += .04) { const n0 = c.next, b0 = c.band, s0 = b0?.step; c.until(ac.currentTime + .14); if (c.band !== b0) log.push({ where: c.band.where, from: b0 && s0 + Math.round((c.next - n0) / six) - (c.band.step - (c.band.song.late ? c.band.map.back * 16 : 0)), old: b0 }); assert.ok(Math.abs((c.next - .06) / six - Math.round((c.next - .06) / six)) < 1e-6); } };
  try {
    c.ask('menu'); run(9.3); c.ask('ice'); run(8); assert.equal(c.band.where, 'ice'); run(5); c.ask('menu'); run(1); c.ask('ice'); run(20); assert.equal(c.band.where, 'ice', 'back before the phrase was over: the song just goes on');
    for (const w of ['menu', 'storm', 'menu', 'night', 'menu', 'sunny', 'menu']) { run(3.7); c.ask(w); run(PHRASE * 16 * six + .1); assert.equal(c.band.where, w); }
    assert.equal(log.length, 9); for (const { old, from } of log.slice(1)) { const { back: home } = old.map, bar = old.map.wrap(from) / 16; assert.equal(from % 16, 0); assert.equal((bar < home ? bar : bar - home) % PHRASE, 0); }
  } finally { globalThis.setTimeout = real; }
});
