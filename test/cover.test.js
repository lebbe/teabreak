import test from 'node:test';
import assert from 'node:assert/strict';
import { cover, layout, rider, RIDE, AIR, LAP } from '../js/cover.js';

test('the title screen can be loaded without a browser', () => assert.equal(typeof cover, 'function'));
test('the riders on the title screen never jump from one place to another', () => {
  for (let i = 0; i < 3; i++) for (let t = 0, was = rider(i, 0); t < LAP * 4; t += 1 / 120) { const r = rider(i, t); assert.ok(Math.hypot(r.x - was.x, r.y - was.y) < 7, `rider ${i} at ${t.toFixed(2)}`); was = r; }
});
test('the yeti stays a secret, and the three riders keep their turns', () => {
  const seen = new Set(); for (let t = 0; t < LAP * 4; t += .05) { const all = [0, 1, 2].map(i => rider(i, t)); all.forEach(r => seen.add(r.id)); const up = all.filter(r => r.trick).map(r => r.dir); assert.equal(new Set(up).size, up.length, 'two riders in the air over the same edge'); }
  assert.deepEqual([...seen].sort(), ['billie', 'gerd', 'tank']); assert.ok(RIDE > 0 && AIR > 0);
});
test('cup, saucer and jumps fit between the title and the button on every phone', () => {
  for (const [w, h, top, bottom] of [[320, 568, 167, 137], [390, 760, 190, 137], [430, 932, 203, 137], [696, 1024, 208, 137]]) for (const d of [1, 2]) {
    const { u, x, y, tall, high } = layout({ w: w * d, h: h * d, d, top: top * d, bottom: bottom * d }); assert.ok(y + 134 * u <= (h - bottom) * d + 1); assert.ok(y - high * u - tall >= top * d - 1, `jumps into the title at ${w}x${h}`); assert.ok(x - 122 * u > 0 && x + 141 * u < w * d);
  }
});
