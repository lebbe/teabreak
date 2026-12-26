import test from 'node:test'; import assert from 'node:assert/strict';
import { School, LESSONS, NAMES, known, steps } from '../js/school.js'; import { step, create, bot, RIDERS, PIPES, toEdge } from '../js/sim.js'; import { MID } from '../js/manual.js';
// A pupil who does what the cue says after `react` seconds, and between times whatever `extra` finds on. Reads each card, then goes on
function pupil(who, lesson, { react = .25, extra, max = 60 * 200 } = {}) {
  const c = new School(who, lesson), s = c.s, cards = []; let down = false, n = 0, was = '', since = 0, rest = 0;
  while (!c.done && n++ < max) {
    if (c.intro && !s.air && !s.hang && s.mode === 'run' && ++rest > (c.at ? 54 : 0)) { rest = 0; cards.push(c.step.title); s.held = down = false; c.begin(); }
    const i = { press: false, release: false, swipes: [] }, w = c.cue, key = w ? w.do : ''; if (key !== was) { was = key; since = 0; } else since += 1 / 60;
    if (w && since >= react) { if (w.do === 'hold' && !down) { i.press = down = true; } else if (w.do === 'lift' && down) { i.release = true; down = false; } else if (/up|down|left|right|side/.test(w.do)) { if (!down) i.press = down = true; i.swipes.push(w.do === 'side' ? 'right' : w.do); since = -.3; } }
    if (s.air && down && !c.step.turns && s.air.t > .5) { i.release = true; down = false; }
    extra?.(c, i, n); if (!c.before(i)) { step(s, i); c.after(); }
  }
  return { c, s, n, cards };
}
test('whoever follows the signs gets through every lesson, with every rider, also when slow to react', () => { for (const who in RIDERS) for (let l = 0; l < LESSONS; l++) for (const react of [.05, .25, .6]) { const r = pupil(who, l, { react }); assert.ok(r.c.done, `${who} ${l} ${react}: stuck at ${r.c.step.say} (${r.c.count})`); assert.ok(r.n / 60 < 100, `${who} ${l} ${react}: ${r.n / 60} s`); } });
test('at most two new things in a lesson, each with its own card and at least two goes', () => { for (const who in RIDERS) for (let l = 0; l < LESSONS; l++) { const q = steps(who).filter(q => q.lesson === l); assert.ok(q.filter(q => q.title).length <= 2); assert.ok(q[0].title); for (const x of q) { assert.ok(!x.may || x.title && x.goal >= 3); assert.ok(!x.pic || MID[x.pic] || ['ride', 'crowd'].includes(x.pic)); assert.ok(x.say.length < 55 && !/[^\x20-\x7e]/.test(x.say + (x.line || ''))); } assert.deepEqual(pupil(who, l).cards, q.filter(q => q.title).map(q => q.title)); } assert.equal(NAMES.length, LESSONS); });
test('nothing can be done before it has been taught', () => {
  const ways = ['up', 'down', 'left', 'right'], doing = s => [s.air?.spin && 'spin', s.air?.spin?.goal > 360 && 'more', s.air?.grab && (s.air.grab.id === s.me.up ? 'up' : 'down'), (s.arm || s.flipNext) && ((s.arm || s.flipNext).dir.length > 4 || !/up|down/.test((s.arm || s.flipNext).dir) ? (s.arm || s.flipNext).dir : `snow ${(s.arm || s.flipNext).dir}`), s.hang && 'wall', s.air?.out && 'out'].filter(Boolean);
  for (const who in RIDERS) for (let l = 0; l < LESSONS; l++) { const all = steps(who).filter(q => q.lesson === l); pupil(who, l, { max: 60 * 60, extra: (c, i, n) => { if (n % 7 === 0) i.swipes.push(ways[n / 7 % 4]); const ok = known(who, l); for (const q of all.slice(0, c.at + 1)) for (const m of q.may || []) ok.add(m); for (const d of doing(c.s)) assert.ok(ok.has(d), `${who} ${l}: ${d}`); } }); }
});
test('half a minute to play after each lesson: only what he knows works, nobody asks for anything, and it ends on the snow', () => {
  const ways = ['up', 'down', 'left', 'right']; for (const who in RIDERS) for (let l = 0; l < LESSONS; l++) { const { c, s } = pupil(who, l), only = known(who, l + 1); c.practise(); let n = 0, down = false, spun = false;
    while (!c.over && n++ < 60 * 40) { const i = { press: false, release: false, swipes: [] }, t = toEdge(s); if (!s.air && !down && s.p * s.v <= 0) i.press = down = true; if (down && !s.air && !s.hang && t < .05) { i.release = true; down = false; } if (s.hang && down && s.hang.t > 1) { i.release = true; down = false; } if (n % 11 === 0) i.swipes.push(ways[n / 11 % 4]); assert.equal(c.before(i), false); step(s, i); c.after(); assert.equal(s.call, null); assert.equal(c.cue, null);
      if (s.air?.spin) { spun = true; assert.ok(only.has('spin')); if (s.air.spin.goal > 360) assert.ok(only.has('more')); } if (s.air?.flip) assert.ok(only.has('snow up') || only.has('snow down')); if (s.hang) assert.ok(only.has('wall')); if (s.air?.out) assert.ok(only.has('out')); }
    assert.ok(c.over && n >= 1800, `${who} ${l} ${n}`); assert.ok(!s.air); assert.equal(spun, l > 0); }
  assert.equal(known('billie', 0).size, 0); assert.equal(known('billie', LESSONS).size, 8);
});
test('swiping up to jump gives a warning, and lifting the thumb still works', () => {
  const c = new School('billie'), s = c.s, go = i => { i = { press: false, release: false, swipes: [], ...i }; const stop = c.before(i); if (!stop) { step(s, i); c.after(); } return stop; }; c.begin();
  assert.equal(go(), true); assert.equal(c.cue.do, 'hold'); go({ press: true }); let n = 0; while (!go() && n++ < 600); assert.equal(c.cue.do, 'lift'); assert.ok(toEdge(s) < .05);
  go({ swipes: ['up'] }); assert.equal(c.warned, 1); assert.match(c.warning, /lift/); assert.ok(!s.air); go({ release: true }); n = 0; while (!s.air && n++ < 30) go(); assert.ok(s.air && !s.air.flip);
});
