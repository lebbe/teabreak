import test from 'node:test';
import assert from 'node:assert/strict';
import { Tape, replay, letDrop } from '../js/tape.js';
import { create, step, toEdge, RIDERS, PIPES } from '../js/sim.js';

// A thumb that jumps, swipes at random and sometimes pauses the game
function play(who, where, seed) {
  const s = create(who, where, seed), tape = new Tape(); let h = seed * 7919; const r = () => (h = Math.imul(h, 48271) >>> 0) / 4294967296;
  while (s.mode !== 'over') {
    const i = { press: false, release: false, swipes: [] }; if (r() < .002) { letDrop(s); tape.pause(); }
    if (!s.held && !s.air && r() < .2) i.press = true; if (s.held && toEdge(s) < .03) i.release = true; if (s.air && r() < .05) i.swipes.push(['up', 'down', 'left', 'right'][Math.floor(r() * 4)]);
    tape.add(i); step(s, i);
  }
  return { s, tape: tape.text(s.score) };
}
test('a tape played again gives the same run', () => {
  let points = 0; for (const who in RIDERS) for (const where in PIPES) for (let seed = 1; seed < 6; seed++) { const { s, tape } = play(who, where, seed), again = replay({ tape, board: where, detail: who, seed }); assert.equal(again.score, s.score); assert.equal(again.said, s.score); points += s.score; }
  assert.ok(points > 0);
});
test('another rider, pipe or seed is another run', () => {
  const { s, tape } = play('billie', 'storm', 3), other = more => { try { return replay({ tape, board: 'storm', detail: 'billie', seed: 3, ...more }).score; } catch { return -1; } };
  assert.equal(other({}), s.score); assert.notEqual(other({ detail: 'tank' }), s.score); assert.notEqual(other({ board: 'ice' }), s.score); assert.ok([4, 5, 6, 7].some(seed => other({ seed }) !== s.score));
});
test('nonsense is refused', () => { for (const tape of ['', 'AQ', '%%%', 'AQAAAAAAAA', `AQAAAAAQAA${'_'.repeat(400)}`]) assert.throws(() => replay({ tape, board: 'sunny', detail: 'billie', seed: 1 })); assert.throws(() => replay({ tape: play('billie', 'sunny', 1).tape, board: 'constructor', detail: 'billie', seed: 1 })); });
