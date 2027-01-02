import test from 'node:test'; import assert from 'node:assert/strict';
import { Keys } from '../js/keys.js'; import { isComputer, words, KEY_WORDS } from '../js/device.js';
import { create, step, toEdge, RIDERS } from '../js/sim.js'; import { School, steps, LESSONS } from '../js/school.js'; import { manual, tricks } from '../js/manual.js'; import { dress } from '../js/figure.js';

const MOUSE = () => ({ matches: true }), TOUCH = () => ({ matches: false }), nav = (userAgent, maxTouchPoints = 0) => ({ userAgent, maxTouchPoints });
test('a computer is only what is surely a computer', () => {
  const WIN = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)', MAC = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)';
  for (const n of [nav(WIN), nav(WIN, 10), nav(MAC), nav('Mozilla/5.0 (X11; Linux x86_64)')]) assert.equal(isComputer(n, MOUSE), true, n.userAgent);
  for (const n of [nav(WIN, 10), nav(MAC)]) assert.equal(isComputer(n, TOUCH), false);
  for (const n of [nav(MAC, 5), nav('Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X)', 5), nav('Mozilla/5.0 (Linux; Android 15)', 5), nav(''), undefined]) assert.equal(isComputer(n, MOUSE), false);
  assert.equal(isComputer(nav(WIN), undefined), false);
});

const edge = .03;

test('space let go at the edge jumps just like a thumb', () => {
  const s = create(), t = create(), k = new Keys(); let down = false;
  for (let n = 0; n < 1200; n++) { const want = toEdge(s) < edge ? false : toEdge(s) < Infinity ? true : down, i = { press: want && !down, release: !want && down, swipes: [] }, j = { press: false, release: false, swipes: [] }; if (i.press) k.down('space'); if (i.release) k.up('space'); down = want; k.take(j, t); assert.deepEqual(j, i); step(s, i); step(t, j); }
  assert.deepEqual(t, s); assert.ok(s.stats.perfect > 0);
});
const take = (k, s) => { const i = { press: false, release: false, swipes: [] }; k.take(i, s); return i; }, snow = { air: null, popped: false }, up = { air: { held: false, t: .3 }, popped: true, pipe: { win: 1 } };
test('an arrow in the air is a touch of its own, and holds until it is let go', () => {
  const k = new Keys(); k.down('left'); assert.deepEqual(take(k, up), { press: true, release: false, swipes: ['left'] }); assert.deepEqual(take(k, up), { press: false, release: false, swipes: [] }); k.up('left'); assert.equal(take(k, up).release, true);
});
test('an arrow on the snow is only a swipe, and never what jumps', () => {
  const k = new Keys(); k.down('up'); k.up('up'); assert.deepEqual(take(k, snow), { press: false, release: false, swipes: ['up'] });
  k.down('space'); k.down('down'); assert.deepEqual(take(k, snow), { press: true, release: false, swipes: ['down'] }); k.up('space'); assert.equal(take(k, snow).release, true); k.up('down'); assert.equal(take(k, up).release, false);
});
test('an arrow right behind space belongs to the jump, also when both come in the same step', () => {
  const k = new Keys(); k.down('space'); take(k, snow); k.up('space'); k.down('right'); assert.deepEqual(take(k, snow), { press: false, release: true, swipes: [] }); assert.deepEqual(take(k, { ...snow, popped: true }), { press: true, release: false, swipes: ['right'] });
});
test('with both down the last one to go lets go, but a late jump still counts', () => {
  const k = new Keys(); k.down('space'); take(k, snow); k.down('left'); assert.equal(take(k, up).press, false); k.up('space'); assert.equal(take(k, up).release, false); k.up('left'); assert.equal(take(k, up).release, true);
  const over = { ...up, air: { held: true, t: .05 } }; k.down('space'); take(k, snow); k.down('left'); take(k, over); k.up('space'); assert.equal(take(k, over).release, true); k.up('left'); assert.equal(take(k, over).release, false);
});
test('with the mouse button down the arrows are only swipes', () => { const k = new Keys(), i = { press: false, release: false, swipes: [] }; k.down('left'); k.up('left'); k.take(i, up, {}); assert.deepEqual(i, { press: false, release: false, swipes: ['left'] }); });
test('the whole tutorial can be done with the keys, by every rider', () => {
  for (const who in RIDERS) for (let l = 0; l < LESSONS; l++) {
    const c = new School(who, l), s = c.s, k = new Keys(); let held = '', n = 0, was = '', since = 0, tap = '';
    const drop = () => { if (held) k.up(held); held = ''; };
    while (!c.done && n++ < 60 * 200) {
      if (c.intro && !s.air && !s.hang && s.mode === 'run') { c.begin(); k.clear(); held = ''; s.held = false; }
      if (tap) { k.up(tap); tap = ''; } const w = c.cue, key = w ? w.do : ''; if (key !== was) { was = key; since = 0; } else since += 1 / 60;
      if (w && since > .15) { if (w.do === 'hold' && !held) k.down(held = 'space'); else if (w.do === 'lift') drop(); else if (w.do !== 'keep' && w.do !== 'hold') { const way = w.do === 'side' ? 'right' : w.do; if (s.air) { drop(); k.down(held = way); } else k.down(tap = way); since = -.3; } }
      if (s.air && held && !c.step.turns && s.air.t > .5) drop();
      const i = take(k, s); if (!c.before(i)) { step(s, i); c.after(); }
    }
    assert.ok(c.done, `${who} ${l}: stuck at ${c.step.say} (${c.count})`);
  }
});
test('on a computer nothing speaks of thumbs and swipes, and on a phone every word is as before', () => {
  const PHONE = /swip|thumb|touch|finger|\btap|\blift/i, pc = t => words(t, true);
  for (const who in RIDERS) { for (const q of steps(who)) for (const t of [q.line, q.say]) if (t) { assert.doesNotMatch(pc(t), PHONE, t); assert.equal(words(t, false), t); } for (const q of steps(who)) assert.ok(pc(q.say).length < 55, q.say);
    const look = dress(who, 'own'), html = manual(who, look, pc); assert.doesNotMatch(html.replace(/<[^>]*>/g, ' '), PHONE); assert.match(html, /Hold Space/); assert.equal(manual(who, look), manual(who, look, t => words(t, false))); for (const q of tricks(who)) assert.notEqual(pc(q.how), q.how); }
  for (const t of Object.values(KEY_WORDS)) assert.doesNotMatch(t, PHONE);
});
