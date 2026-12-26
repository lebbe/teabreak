import test from 'node:test'; import assert from 'node:assert/strict';
import { School } from '../js/school.js'; import { step, RIDERS, toEdge } from '../js/sim.js';
// A pupil who does what the cue says after `react` seconds, and between times whatever `extra` finds on
function pupil(who, { react = .25, extra, max = 60 * 400 } = {}) {
  const c = new School(who), s = c.s, log = []; let down = false, n = 0, was = '', since = 0;
  while (!c.done && n++ < max) {
    const i = { press: false, release: false, swipes: [] }, w = c.cue, key = w ? w.do : ''; if (key !== was) { was = key; since = 0; } else since += 1 / 60;
    if (w && since >= react) { if (w.do === 'hold' && !down) { i.press = down = true; } else if (w.do === 'lift' && down) { i.release = true; down = false; } else if (/up|down|left|right|side/.test(w.do)) { if (!down) i.press = down = true; i.swipes.push(w.do === 'side' ? 'right' : w.do); since = -.3; } }
    if (s.air && down && !c.step.turns && s.air.t > .5) { i.release = true; down = false; }
    extra?.(c, i, n); const at = c.at; if (!c.before(i)) { step(s, i); c.after(); } if (c.at !== at) log.push([c.at, n]);
  }
  return { c, s, n, log };
}
test('whoever follows the signs gets through, with every rider, also when slow to react', () => { for (const who in RIDERS) for (const react of [.05, .25, .6]) { const r = pupil(who, { react }); assert.ok(r.c.done, `${who} ${react}: stuck at ${r.c.step.say} (${r.c.count})`); assert.ok(r.n / 60 < 330, `${who} ${react}: ${r.n / 60} s`); } });
test('nothing can be done before it has been taught', () => {
  const ways = ['up', 'down', 'left', 'right'];
  for (const who in RIDERS) { const all = []; pupil(who, { max: 60 * 120, extra: (c, i, n) => { if (n % 7 === 0) i.swipes.push(ways[n / 7 % 4]); all.push(c); const s = c.s, a = s.air, at = c.at;
    if (at < 3) assert.ok(!a?.spin && !a?.grab && !a?.did.length); if (at < 6) assert.ok(!(a?.spin?.goal > 360)); if (at < 7) assert.ok(!a?.flip && !s.arm); if (at < 9) assert.ok(!s.hang); if (at < 10) assert.ok(!a?.out); } }); }
});
test('swiping up to jump gives a warning, and lifting the thumb still works', () => {
  const c = new School('billie'), s = c.s, go = i => { i = { press: false, release: false, swipes: [], ...i }; const stop = c.before(i); if (!stop) { step(s, i); c.after(); } return stop; };
  assert.equal(go(), true); assert.equal(c.cue.do, 'hold'); go({ press: true }); let n = 0; while (!go() && n++ < 600); assert.equal(c.cue.do, 'lift'); assert.ok(toEdge(s) < .05);
  go({ swipes: ['up'] }); assert.equal(c.warned, 1); assert.match(c.warning, /lift/); assert.ok(!s.air); go({ release: true }); n = 0; while (!s.air && n++ < 30) go(); assert.ok(s.air && !s.air.flip);
});
test('the clock stands still and nothing is asked for before the last lesson', () => { const r = pupil('billie', { extra: c => { if (c.at < 11) assert.equal(c.s.call, null); assert.equal(c.s.left, 60); } }); assert.ok(r.c.done); });
