// The tutorial: one thing at a time. The first time, everything stops until the thumb does the right thing. Then he must manage without help.
// No drawing here. main.js asks before() ahead of each step, calls after() behind it, and shows say, cue and warning.
import { create, toEdge, airTime, TRICKS, PIPES, RIDERS, STAY, EDGE, edgeSpeed, bottomSpeed, DT } from './sim.js';
const side = d => d > 0 ? 'right' : 'left', good = e => e.type === 'trick' && !e.rough;
// Six short lessons. After each one there is half a minute to play with what he knows so far.
// title, pic, line: the card shown while everything stands still, before something new. may: what can be swiped from now on. air / snow: the swipe it is about.
// need: the seconds in the air it takes. goal: how many times, help: how many of them with the time stopped
export const NAMES = ['Jump', 'Spin', 'Grab', '720', 'Flip', 'Edge'], LESSONS = NAMES.length;
export const steps = who => { const me = RIDERS[who], name = id => TRICKS[id][0], did = f => e => e.type === 'trick' && f(e.jump); return [
  { lesson: 0, title: 'Ride and jump', pic: 'ride', line: 'Hold to go faster. Lift your thumb at the red edge to jump.', say: 'Hold your thumb down to go faster', goal: 1, help: 1, seen: s => s.held && toEdge(s) < .24 },
  { lesson: 0, say: 'Lift your thumb at the edge to jump', goal: 3, help: 3, jump: .1 },
  { lesson: 0, say: 'Now on your own. The closer to the edge, the higher', goal: 3, help: 0, jump: .35 },
  { lesson: 1, title: '360', pic: 'spin', line: 'Jump first. Then swipe sideways in the air.', say: 'Jump, then swipe sideways', may: ['spin'], air: 'side', need: 1.2, goal: 4, help: 2, ok: e => good(e) && e.jump.spin >= 360 },
  { lesson: 1, title: 'The crowd', pic: 'crowd', line: 'On a real ride people watch you. The bubble shows a trick they want to see. Do it!', say: 'Do the trick in the bubble', call: { spin: 360 }, air: 'side', need: 1.2, goal: 2, help: 0, ok: e => e.type === 'pleased' },
  { lesson: 2, title: name(me.up), pic: me.up, line: 'Jump first. Then swipe up in the air.', say: 'Jump, then swipe up', may: ['up'], air: 'up', need: 1.2, goal: 3, help: 1, ok: did(j => j.grabs.includes(me.up)) },
  { lesson: 2, title: name(me.down), pic: me.down, line: 'Jump first. Then swipe down in the air.', say: 'Jump, then swipe down', may: ['down'], air: 'down', need: 1.2, goal: 3, help: 1, ok: did(j => j.grabs.includes(me.down)) },
  { lesson: 3, title: '720', pic: 'spin', line: 'Two turns. Swipe sideways, and keep your thumb down until you have turned twice.', say: 'Swipe sideways and keep holding', may: ['more'], air: 'side', turns: 720, need: 1.75, goal: 3, help: 2, ok: did(j => j.spin >= 720) },
  { lesson: 4, title: 'Backflip', pic: 'backflip', line: 'This one starts before the jump. Hold, swipe down, and lift at the edge.', say: 'Hold, swipe down, lift at the edge', may: ['snow down'], snow: 'down', need: 1.4, goal: 3, help: 1, ok: did(j => j.flip?.dir === 'down') },
  { lesson: 4, title: 'Frontflip', pic: 'frontflip', line: 'The same, but the other way. Hold, swipe up, and lift at the edge.', say: 'Hold, swipe up, lift at the edge', may: ['snow up'], snow: 'up', need: 1.4, goal: 3, help: 1, ok: did(j => j.flip?.dir === 'up') },
  { lesson: 5, title: name(me.wall), pic: me.wall, line: 'Hold, swipe towards the wall you ride to, and lift at the edge.', say: 'Hold, swipe towards the wall, lift', may: ['wall'], snow: 'wall', need: 1, goal: 3, help: 1, ok: did(j => j.stunt === 'wall') },
  { lesson: 5, title: name(me.out), pic: me.out, line: 'Hold, swipe away from the wall you ride to, and lift at the edge.', say: 'Hold, swipe away from the wall, lift', may: ['out'], snow: 'out', need: 1.95, goal: 3, help: 1, ok: did(j => j.stunt === 'out') }]; };
export const PLAY = 30;
// What he may do after n lessons
export const known = (who, n) => new Set(steps(who).filter(q => q.lesson < n).flatMap(q => q.may || []));
const EDGE_NOW = .035;

export class School {
  constructor(who, lesson = 0) {
    this.s = create(who, 'sunny'); Object.assign(this.s, { free: true, only: new Set(), pipe: { ...PIPES.sunny, push: 1.35, win: 1.3, tol: 1.25 } }); // more push, and a kinder edge
    this.lesson = lesson; this.before_ = known(who, lesson); this.steps = steps(who).filter(q => q.lesson === lesson); this.at = -1; this.done = false; this.next(); if (this.step.need) this.s.v = edgeSpeed(this.step.need);
  }
  // The card has been read
  begin() { this.intro = false; }
  // Half a minute with no signs and no goals. Only what he has learnt works
  practise() { const s = this.s; this.play = PLAY; this.over = false; this.cue = null; this.stopped = false; s.call = null; s.only = known(s.who, this.lesson + 1); }
  get step() { return this.steps[this.at]; }
  next() { this.at++; this.count = this.miss = 0; this.cue = null; this.fresh = true; this.jumped = false; const q = this.step; if (!q) { this.at--; this.done = true; return; } this.s.call = null; this.intro = !!q.title; if (q.need) this.s.slow = bottomSpeed(q.need); this.allow(); }
  get helping() { return this.count < this.step.help || this.miss > 1; }
  get slow() { const q = this.step, s = this.s; return !!q.need && (s.air ? s.air.T : s.hang ? 9 : s.p * s.v > 0 ? airTime(s) : 9) < q.need; }
  // Only what has been taught. The newest one waits until there is speed enough, so that nobody falls for that
  allow() { const s = this.s; s.only.clear(); for (const m of this.before_) s.only.add(m); this.steps.slice(0, this.at + 1).forEach((q, i) => { if (i < this.at || !this.slow && !this.intro) for (const m of q.may || []) s.only.add(m); }); }
  // What the thumb should do right now: hold, keep, lift, up, down, left, right, side. stop: worth stopping the time for
  want() {
    const s = this.s, q = this.step, a = s.air; if (s.mode !== 'run' || this.intro) return null;
    if (s.hang) return s.held && s.hang.t > STAY + .3 ? { do: 'lift', stop: s.hang.t > STAY + .9 } : null;
    if (a) {
      if (!q.air || this.slow) return null; const late = a.t > .14;
      if (q.air === 'side') { if (!a.spin) return { do: 'side', stop: late, on: q.turns }; if (!q.turns) return null; if (a.spin.goal < q.turns) return a.spin.on ? { do: 'keep' } : { do: 'side', on: true, stop: a.T - a.t > .9 }; return a.spin.on ? { do: 'lift', stop: a.spin.done > q.turns - 200 } : null; }
      return a.grab?.id === s.me[q.air] || a.did.includes(s.me[q.air]) ? null : { do: q.air, stop: late };
    }
    if (s.popped) return null; const t = toEdge(s); if (!s.held) return { do: 'hold', stop: Math.abs(s.p) < EDGE - 40 || s.tick < 2 };
    if (q.snow && !this.slow && t < .55) { const way = q.snow === 'wall' ? side(s.dir) : q.snow === 'out' ? side(-s.dir) : q.snow; if (s.arm?.dir !== q.snow) return { do: way, stop: t < .3 }; }
    return t < .13 ? { do: 'lift', stop: t < EDGE_NOW } : { do: 'keep' };
  }
  // Before a step. true: the time stands still. Takes away from input what is not wanted
  before(input) {
    const s = this.s, q = this.step; if (this.done) { s.call = this.cue = null; return this.stopped = false; } if (q.need && !s.air && !s.hang && s.mode === 'run' && Math.abs(s.p) < 60) s.v = s.dir * Math.max(Math.abs(s.v), bottomSpeed(q.need)); // speed enough, so that he can think about the trick alone
    this.allow(); if (q.call && !this.intro && !s.call && s.mode === 'run') s.call = { stunt: null, flip: null, spin: 0, grabs: [], ...q.call, left: 99 };
    let w = this.want(); this.cue = w; if (!w?.stop || !this.helping) { this.stopped = false; return false; }
    this.stopped = true; const fits = x => x === w.do || w.do === 'side' && (x === 'left' || x === 'right'), hit = input.swipes.find(fits);
    if (hit) { input.swipes = [hit]; if (input.press) s.held = true; input.press = false; return this.stopped = false; }
    if (input.swipes.length) this.scold(); input.swipes = [];
    if (w.do === 'hold' && input.press || w.do === 'lift' && input.release) return this.stopped = false;
    if (input.press) s.held = true; if (input.release) s.held = false; this.cue = this.want(); return true;
  }
  scold() { const s = this.s, q = this.step; this.warning = q.lesson === 0 ? (toEdge(s) < .2 ? "Don't swipe. Just lift your thumb" : "Don't swipe yet") : q.need && this.slow ? 'More speed first' : q.air && !s.air ? 'Not yet. Swipe in the air' : 'Not that way'; this.warned = (this.warned || 0) + 1; }
  after() {
    const s = this.s, q = this.step; let hit = false, landed = false; if (this.play > 0) this.play = Math.max(0, this.play - DT); if (this.play === 0 && !s.air && !s.hang && s.mode === 'run') this.over = true; if (this.done) return;
    for (const e of s.events) {
      if (e.type === 'notyet') this.scold(); if (e.type === 'pop') this.jumped = e.q >= (q.jump || 0); if (q.ok?.(e)) hit = true;
      if (e.type === 'land' || e.type === 'trick' || e.type === 'crash') { landed = true; if (q.jump && this.jumped && e.type !== 'crash') hit = true; this.jumped = false; }
    }
    if (q.seen?.(s)) hit = true; const easy = !landed || this.fresh; if (landed) this.fresh = false;
    if (hit) { this.miss = 0; this.count++; this.praise = true; if (this.count >= q.goal) this.next(); } else if (landed && !easy) this.miss++;
  }
}
