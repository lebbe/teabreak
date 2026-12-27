import test from 'node:test'; import assert from 'node:assert/strict';
import { Stamps } from '../js/stamps.js';
test('the pictures are used again, and the one unused the longest goes first', () => {
  let made = 0, drawn = []; globalThis.document = { createElement: () => { made++; return { getContext: () => ({ setTransform() {}, clearRect() {}, save() {}, scale() {}, restore() {} }) }; } };
  try {
    const s = new Stamps(3, 10, 10, 2), get = key => s.get(key, () => drawn.push(key));
    const a = get('a'); get('b'); get('c'); assert.equal(get('a'), a); get('d');
    assert.deepEqual(drawn, ['a', 'b', 'c', 'd']); assert.equal(made, 3); assert.ok(s.has('a') && !s.has('b'));
    s.clear(); assert.ok(!s.has('a')); for (const key of 'efghijk') get(key); assert.equal(made, 3);
  } finally { delete globalThis.document; }
});
