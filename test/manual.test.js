import { test } from 'node:test';
import assert from 'node:assert/strict';
import { RIDERS, TRICKS } from '../js/sim.js';
import { dress, OUTFITS } from '../js/figure.js';
import { tricks, manual, picture } from '../js/manual.js';

test('every rider lists his own tricks and nobody else\'s', () => {
  for (const [who, r] of Object.entries(RIDERS)) {
    const list = tricks(who);
    assert.deepEqual(list.map(q => q.id), ['frontflip', 'backflip', r.wall, r.out, r.up, r.down, 'spin'], who);
    assert.deepEqual(list.map(q => q.way), ['up', 'down', 'toward', 'away', 'up', 'down', 'side'], who);
    assert.deepEqual(list.map(q => q.when), ['snow', 'snow', 'snow', 'snow', 'air', 'air', 'air'], who);
    for (const q of list.filter(q => TRICKS[q.id])) assert.deepEqual([q.name, q.pts], TRICKS[q.id], q.id);
  }
});

test('doubles and triples only for those who can', () => {
  for (const [who, r] of Object.entries(RIDERS)) {
    const text = JSON.stringify(tricks(who));
    assert.equal(/double/i.test(text), r.flips > 1, who);
    assert.equal(/triple/i.test(text), r.flips > 2, who);
  }
});

test('the words are short and plain, and the page is whole in every outfit', () => {
  for (const who in RIDERS) {
    for (const q of tricks(who)) assert.ok(q.how.length <= 60, `${who} ${q.id}: ${q.how.length}`);
    for (const outfit in OUTFITS) {
      const html = manual(who, dress(who, outfit));
      assert.doesNotMatch(html, /undefined|NaN|\[object|[æøå]/i, `${who} ${outfit}`);
      assert.equal(html.match(/class="man-card"/g).length, 7);
    }
  }
});

test('the pictures move', () => {
  for (const who in RIDERS) for (const q of tricks(who)) {
    const look = dress(who, 'own'), frames = [0, .3, .7, 1.1].map(t => picture(q.id, look, t));
    assert.ok(new Set(frames).size > 1, q.id);
    for (const f of frames) assert.doesNotMatch(f, /undefined|NaN/, q.id);
  }
});
