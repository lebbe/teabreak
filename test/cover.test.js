import test from 'node:test';
import assert from 'node:assert/strict';
import { cover, layout, light, path, riders, lump, pose, DAY, HERO, SORTS, STOP, CLEAR, COLS, ROWS, TALL, TOP, HIT } from '../js/cover.js';
import { EDGE, LIP, WALL } from '../js/sim.js';

test('the title screen can be loaded without a browser', () => assert.equal(typeof cover, 'function'));
test('a rider follows the snow, leaves from the lip and lands on the wall, without a jump in the line', () => {
  for (const kind in SORTS) for (let n = 0; n < 8; n++) for (let q = { kind, n }, t = SORTS[kind].from, was = path(q, t); t < SORTS[kind].end; t += 1 / 240) {
    const r = path(q, t); assert.ok(Math.hypot(r.x - was.x, r.y - was.y) < 6, `rider ${n} at ${t.toFixed(2)}`); assert.ok(r.z <= was.z && r.z > .04);
    if (r.air === null) assert.ok(Math.abs(r.p) <= EDGE + 1e-6 && r.y <= LIP + 1e-6); else assert.ok(r.y >= LIP && Math.abs(r.x) <= WALL);
    was = r;
  }
});
test('they come from the top of the pipe and are gone only when they have passed the camera, or behind the snow or the dark', () => {
  const met = {}; for (let t = 0; t < 400; t += .1) for (const q of riders(t)) if (q.t < SORTS[q.kind].end) (met[`${q.kind} ${q.n}`] ||= []).push(q);
  assert.deepEqual([...new Set(Object.keys(met).map(k => k.split(' ')[0]))].sort(), Object.keys(SORTS).sort());
  for (const [w, h, top, bottom] of [[320, 568, 167, 137], [390, 760, 190, 137], [430, 932, 203, 137], [696, 1024, 208, 137]]) for (const kind in SORTS) for (let n = 0; n < 6; n++) {
    const K = SORTS[kind], q = { kind, n }, { u, x } = layout({ w, h, top, bottom }), a = path(q, K.from), b = path(q, K.end); assert.ok(Math.abs(a.z - TOP) < 1e-6); if (kind === 'stop' || kind === 'dark') continue;
    for (const sway of [-9, 9]) { const X = x + (b.x - 62 - sway) * u / b.z, half = TALL * u / b.z * .6; assert.ok(X + half < 0 || X - half > w, `${kind} ${n} is still in the picture at ${w}: ${X.toFixed()}`); }
  }
  assert.ok(path({ kind: 'dark', n: 7 }, HIT).z < .06); assert.ok(riders(0).some(q => q.kind === 'big' && Math.abs(q.t - HERO + .7) < 1e-6), 'one is on his way up when the game opens');
  for (let t = 0; t < 300; t += .5) { const n = riders(t).filter(q => q.t < SORTS[q.kind].end && path(q, q.t).z < 4).length; assert.ok(n > 0 && n < 5, `${n} near at ${t}`); }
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
test('he turns all the way from the lip to the landing, as in real life, and the board is never thrown round at the edge', () => {
  for (const kind in SORTS) for (let n = 0; n < 8; n++) { const q = { kind, n }, K = SORTS[kind], dt = 1 / 120; let was = null, rate = [], up = false;
    const close = () => { if (rate.length > 200) { const mean = rate.reduce((a, b) => a + b) / rate.length; assert.ok(Math.min(...rate) > mean * .6 && Math.max(...rate) < mean * 1.4, `${kind} ${n}`); } rate = []; };
    for (let t = K.from; t < K.end; t += dt) { const r = path(q, t), y = pose(q, t, r).yaw; if (was !== null) { const d = Math.abs((((y - was) % 360) + 540) % 360 - 180); assert.ok(d < 9, `${kind} ${n} jumps ${d.toFixed()} at ${t.toFixed(2)}`); if (r.air !== null && up) rate.push(d); } if (r.air === null) close(); up = r.air !== null; was = y; } }
});
test('somebody falls, but very rarely, and he always gets up and rides on', () => {
  const falls = new Set(); for (let t = 0; t < 1200; t += .5) for (const q of riders(t)) if (q.kind === 'slam') falls.add(q.n); assert.ok(falls.size >= 7 && falls.size <= 10, `${falls.size} in twenty minutes`);
  const q = { kind: 'slam', n: 20 }, lies = pose(q, 2, path(q, 2)), rides = pose(q, 4.1, path(q, 4.1)); assert.equal(Math.abs(Math.round(Math.cos(lies.a * Math.PI / 180))), 0); assert.ok(Math.cos(rides.a * Math.PI / 180) > .7);
});
