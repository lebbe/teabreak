// The tutorial: one thing at a time. The first time, everything stops until the thumb does the right thing. Then he must manage without help.
// No drawing here. main.js asks before() ahead of each step, calls after() behind it, and shows say, cue and warning.
import { create, toEdge, airTime, TRICKS, PIPES, RIDERS, STAY, EDGE } from './sim.js';
const side = d => d > 0 ? 'right' : 'left', good = e => e.type === 'trick' && !e.rough;
// may: what can be swiped from now on. air / snow: the swipe it is about. need: the seconds in the air it takes. goal: how many times, help: how many of them with the time stopped. bare: no signs until he has missed twice
export const steps = who => { const me = RIDERS[who], name = id => TRICKS[id][0]; return [
  { lesson: 0, say: 'Hold your thumb down to go faster', goal: 1, help: 1, seen: s => s.held && toEdge(s) < .24 },
  { lesson: 0, say: 'Lift your thumb at the edge to jump', goal: 3, help: 3, jump: .1 },
  { lesson: 0, say: 'Now on your own. The closer to the edge, the higher', goal: 3, help: 0, jump: .35 },
  { lesson: 1, say: 'Swipe sideways in the air to spin', may: ['spin'], air: 'side', need: .85, goal: 2, help: 1, ok: e => good(e) && e.jump.spin >= 360 },
  { lesson: 1, say: `Swipe up in the air: ${name(me.up)}`, may: ['up'], air: 'up', need: .85, goal: 1, help: 1, ok: e => e.type === 'trick' && e.jump.grabs.includes(me.up) },
  { lesson: 1, say: `Swipe down in the air: ${name(me.down)}`, may: ['down'], air: 'down', need: .85, goal: 1, help: 1, ok: e => e.type === 'trick' && e.jump.grabs.includes(me.down) },
  { lesson: 1, say: 'Swipe sideways and keep holding: 720', may: ['more'], air: 'side', turns: 720, need: 1.55, goal: 2, help: 1, ok: e => e.type === 'trick' && e.jump.spin >= 720 },
  { lesson: 2, say: 'Swipe down before the edge: backflip', may: ['snow down'], snow: 'down', need: 1.15, goal: 2, help: 1, ok: e => e.type === 'trick' && e.jump.flip?.dir === 'down' },
  { lesson: 2, say: 'Swipe up before the edge: frontflip', may: ['snow up'], snow: 'up', need: 1.15, goal: 2, help: 1, ok: e => e.type === 'trick' && e.jump.flip?.dir === 'up' },
  { lesson: 3, say: `Swipe towards the wall: ${name(me.wall)}`, may: ['wall'], snow: 'wall', need: .6, goal: 2, help: 1, ok: e => e.type === 'trick' && e.jump.stunt === 'wall' },
  { lesson: 3, say: `Swipe away from the wall: ${name(me.out)}`, may: ['out'], snow: 'out', need: 1.75, goal: 2, help: 1, ok: e => e.type === 'trick' && e.jump.stunt === 'out' },
  { lesson: 4, say: 'The bubble shows what the crowd wants. Do it!', call: { spin: 360 }, air: 'side', need: .85, goal: 1, help: 1, ok: e => e.type === 'pleased' },
  { lesson: 4, say: 'A new wish from the crowd. Do it!', call: { flip: { dir: 'down', n: 1 } }, snow: 'down', bare: true, need: 1.15, goal: 1, help: 0, ok: e => e.type === 'pleased' }]; };
export const LESSONS = 5;
const EDGE_NOW = .035;

export class School {
  constructor(who) {
    this.s = create(who, 'sunny'); Object.assign(this.s, { free: true, only: new Set(), pipe: { ...PIPES.sunny, push: 1.35, win: 1.3, tol: 1.25 }, slow: 900 }); // more push, and a kinder edge
    this.steps = steps(who); this.at = -1; this.done = false; this.next();
  }
  get step() { return this.steps[this.at]; }
  next() { this.at++; this.count = this.miss = 0; this.cue = null; this.fresh = true; this.jumped = false; const q = this.step; if (!q) { this.at--; this.done = true; return; } this.s.call = null; this.allow(); }
  get helping() { return this.count < this.step.help || this.miss > 1; }
  get slow() { const q = this.step, s = this.s; return !!q.need && (s.air ? s.air.T : s.hang ? 9 : s.p * s.v > 0 ? airTime(s) : 9) < q.need; }
  // Only what has been taught. The newest one waits until there is speed enough, so that nobody falls for that
  allow() { const s = this.s; s.only.clear(); this.steps.slice(0, this.at + 1).forEach((q, i) => { if (i < this.at || !this.slow) for (const m of q.may || []) s.only.add(m); }); }
  // What the thumb should do right now: hold, keep, lift, up, down, left, right, side. stop: worth stopping the time for
  want() {
    const s = this.s, q = this.step, a = s.air; if (s.mode !== 'run') return null;
    if (s.hang) return s.held && s.hang.t > STAY + .3 ? { do: 'lift', stop: s.hang.t > STAY + .9 } : null;
    if (a) {
      if (!q.air || this.slow) return null; const late = a.t > .14;
      if (q.air === 'side') { if (!a.spin) return { do: 'side', stop: late, on: q.turns }; if (!q.turns) return null; if (a.spin.goal < q.turns) return a.spin.on ? { do: 'keep' } : { do: 'side', on: true, stop: a.T - a.t > .9 }; return a.spin.on ? { do: 'lift', stop: a.spin.done > q.turns - 200 } : null; }
      return a.grab?.id === s.me[q.air] || a.did.includes(s.me[q.air]) ? null : { do: q.air, stop: late };
    }
    if (s.popped) return null; const t = toEdge(s); if (!s.held) return { do: 'hold', stop: Math.abs(s.p) < EDGE - 40 || s.tick < 2 };
    if (q.snow && !(q.bare && this.miss < 2) && !this.slow && t < .55) { const way = q.snow === 'wall' ? side(s.dir) : q.snow === 'out' ? side(-s.dir) : q.snow; if (s.arm?.dir !== q.snow) return { do: way, stop: t < .3 }; }
    return t < .13 ? { do: 'lift', stop: t < EDGE_NOW } : { do: 'keep' };
  }
  // Before a step. true: the time stands still. Takes away from input what is not wanted
  before(input) {
    const s = this.s, q = this.step; if (this.done) { s.call = this.cue = null; return this.stopped = false; } this.allow(); if (q.call && !s.call && s.mode === 'run') s.call = { stunt: null, flip: null, spin: 0, grabs: [], ...q.call, left: 99 };
    let w = this.want(); this.cue = w; if (!w?.stop || !this.helping && !(this.at === 1)) { this.stopped = false; return false; }
    this.stopped = true; const fits = x => x === w.do || w.do === 'side' && (x === 'left' || x === 'right'), hit = input.swipes.find(fits);
    if (hit) { input.swipes = [hit]; if (input.press) s.held = true; input.press = false; return this.stopped = false; }
    if (input.swipes.length) this.scold(); input.swipes = [];
    if (w.do === 'hold' && input.press || w.do === 'lift' && input.release) return this.stopped = false;
    if (input.press) s.held = true; if (input.release) s.held = false; this.cue = this.want(); return true;
  }
  scold() { const s = this.s, q = this.step; this.warning = q.lesson === 0 ? (toEdge(s) < .2 && this.at > 0 ? "Don't swipe. Just lift your thumb" : "Don't swipe yet") : q.need && this.slow ? 'More speed first' : q.air && !s.air ? 'Not yet. Swipe in the air' : 'Not that way'; this.warned = (this.warned || 0) + 1; }
  after() {
    const s = this.s, q = this.step; let hit = false, landed = false; if (this.done) return;
    for (const e of s.events) {
      if (e.type === 'notyet') this.scold(); if (e.type === 'pop') this.jumped = e.q >= (q.jump || 0); if (q.ok?.(e)) hit = true;
      if (e.type === 'land' || e.type === 'trick' || e.type === 'crash') { landed = true; if (q.jump && this.jumped && e.type !== 'crash') hit = true; this.jumped = false; }
    }
    if (q.seen?.(s)) hit = true; const easy = !landed || this.fresh; if (landed) this.fresh = false;
    if (hit) { this.miss = 0; this.count++; this.praise = true; if (this.count >= q.goal) this.next(); } else if (landed && !easy) this.miss++;
  }
}
