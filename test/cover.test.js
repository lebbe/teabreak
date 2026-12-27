import test from 'node:test';
import assert from 'node:assert/strict';
import { cover, layout, light, path, riders, lump, DAY, EVERY, HERO, SORTS, STOP, CLEAR, COLS, ROWS, TALL } from '../js/cover.js';
import { EDGE, LIP, WALL } from '../js/sim.js';

test('the title screen can be loaded without a browser', () => assert.equal(typeof cover, 'function'));
test('a rider follows the snow, leaves from the lip and lands on the wall, without a jump in the line', () => {
  for (const kind in SORTS) for (let n = 0; n < 8; n++) for (let q = { kind, n }, t = SORTS[kind].from, was = path(q, t); t < SORTS[kind].end; t += 1 / 240) {
    const r = path(q, t); assert.ok(Math.hypot(r.x - was.x, r.y - was.y) < 6, `rider ${n} at ${t.toFixed(2)}`); assert.ok(r.z <= was.z && r.z > .3);
    if (r.air === null) assert.ok(Math.abs(r.p) <= EDGE + 1e-6 && r.y <= LIP + 1e-6); else assert.ok(r.y >= LIP && Math.abs(r.x) <= WALL);
    was = r;
  }
});
test('there is nearly always somebody, never a crowd, from both sides, and one is in the air when the game opens', () => {
  const met = new Set(); for (let t = 0, empty = 0; t < 200; t += .1) { const all = riders(t).filter(q => q.t < SORTS[q.kind].end); all.forEach(q => met.add(q.kind)); assert.ok(all.length < 5); empty = all.length ? 0 : empty + .1; assert.ok(empty < 1, `nobody at ${t.toFixed(1)}`); }
  assert.deepEqual([...met].sort(), ['across', 'big', 'stop']); assert.ok(riders(0).some(q => q.kind === 'big' && path(q, q.t).air !== null)); assert.ok(EVERY > 0);
  for (const [kind, side] of [['big', -1], ['across', 1], ['stop', 1]]) assert.equal(path({ kind, n: 3 }, SORTS[kind].from).side, side, 'the lip he comes over');
});
test('the snow covers the whole camera, and then it is clean again before the line of the next one is gone', () => {
  for (const [w, h] of [[320, 568], [430, 932], [768, 1024]]) for (const n of [1, 5, 9, 13]) {
    const at = t => Array.from({ length: COLS * ROWS }, (_, i) => lump(n, i, t, w * .5, h * .7, { w, h })).filter(Boolean), full = at(.75);
    for (let x = 0; x <= w; x += w / 24) for (let y = 0; y <= h; y += h / 40) assert.ok(full.some(([X, Y, R]) => Math.hypot(X - x, Y - y) < R * 1.02), `a hole at ${x.toFixed()},${y.toFixed()} of ${w}x${h}`);
    assert.equal(at(CLEAR).length, 0);
  }
  assert.ok(STOP + CLEAR < SORTS.stop.end + 3.8);
});
test('the day ends where it began', () => { const a = light(DAY - 1e-6), b = light(0); for (const k in b) typeof b[k] === 'number' ? assert.ok(Math.abs(a[k] - b[k]) < 1e-6) : assert.deepEqual(a[k], b[k]); });
const lum = c => { const [r, g, b] = c.match(/\d+/g).map(v => (v /= 255) <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4); return .2126 * r + .7152 * g + .0722 * b; };
test('the dark version number can be read on the snow at every hour', () => {
  const ink = lum('rgb(28,18,53)'); for (let t = 0; t < DAY; t += .5) for (const snow of [0, 1]) assert.ok((lum(light(t).shade[snow]) + .05) / (ink + .05) > 4, `too dark at ${t}`);
});
test('the big jump fits between the title and the bottom text on every screen', () => {
  for (const [w, h, top, bottom] of [[320, 568, 167, 137], [390, 760, 190, 137], [430, 932, 203, 137], [696, 1024, 208, 137]]) for (const d of [1, 2]) {
    const { u, x, y } = layout({ w: w * d, h: h * d, d, top: top * d, bottom: bottom * d });
    for (let n = 0; n < 6; n++) { const r = path({ kind: 'big', n }, HERO), X = x + (r.x - 62) * u / r.z, Y = y - (r.y - 44) * u / r.z, size = TALL * u / r.z; assert.ok(Y - size > top * d, `into the title at ${w}x${h}`); assert.ok(X - size * .6 > 0 && X + size * .6 < w * d); }
  }
});
