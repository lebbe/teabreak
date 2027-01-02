// The rules. No drawing, no clock, no chance: the same thumb always gives the same run.
// The rider moves along the U of the pipe: p is the distance along the snow from the middle, v the speed (right is positive).
import { sin, cos, exp } from './exact.js';
export const DT = 1 / 60, G = 1400, AIR_G = 1000, R = 190, FLAT = 70, VERT = 26, EDGE = FLAT + R * Math.PI / 2 + VERT, LIP = R + VERT, WALL = FLAT + R, METER = 40;
export const MINUTE = 60, FLIP_WINDOW = .13, POP_WINDOW = .2, PERFECT = .05, LATE = .12, GRAB = .45;
export const STAY = .8, TIRED = 2.6, BLEND = .2; // on the edge: the shortest stay, when he tips over, and the time it takes to get up there and down again
export const FLIPS = [600, 1500, 3000], SPIN = 300; // points
export const OUT = 1.5; // how long it takes to throw oneself out from the wall and get back in shape
export const LIE = .95, UP = 1.3, GO = 1.65; // after a fall: gets up, stands, and is on his way again
const sq = x => x * x;
const SLOW = Math.sqrt(90 * 90 + 2 * G * LIP); // what the drop from the edge gives at the bottom: the speed every run starts with
const POP = 135, PUSH = 275, DRAG = .0003;

// What each rider can do. up and down are the swipes in the air. wall and out are swiped before the jump, towards the wall and away from it. flips: how many somersaults in one jump
export const RIDERS = {
  billie: { name: 'Billie', up: 'method', down: 'indy', wall: 'handplant', out: 'mctwist', flips: 1, flipT: .84, spinT: .54, push: 1 },
  tank: { name: 'Tank', up: 'nose', down: 'tail', wall: 'headstand', out: 'cannonball', flips: 3, flipT: .78, spinT: .62, push: 1 },
  gerd: { name: 'Gerd', up: 'tea', down: 'selfie', wall: 'sitdown', out: 'rocking', flips: 1, flipT: .88, spinT: .4, push: 1 },
  yeti: { name: 'Yeti', up: 'starfish', down: 'superman', wall: 'roar', out: 'angel', flips: 1, flipT: .94, spinT: .66, push: 1.12 }
};
export const TRICKS = { method: ['Method', 300], indy: ['Indy', 250], nose: ['Nose grab', 280], tail: ['Tail grab', 280], tea: ['Tea break', 400], selfie: ['Selfie', 350], starfish: ['Starfish', 350], superman: ['Superhero', 450],
  handplant: ['Handplant', 500], headstand: ['Headstand', 500], sitdown: ['Sit-down', 500], roar: ['Monster roar', 500], mctwist: ['McTwist', 1300], cannonball: ['Cannonball', 1300], rocking: ['Rocking chair', 1300], angel: ['Snow angel', 1300] };

// The pipes. win: how long the right moment at the edge lasts, tol: how much of a turn may be missing on landing, pts: what it pays
export const PIPES = {
  sunny: { name: 'Sunny pipe', what: 'Where it all starts', push: 1, win: 1, tol: 1, pts: 1 },
  ice: { name: 'Ice pipe', what: 'Faster, but less room for mistakes', push: 1.14, win: .65, tol: .6, pts: 1.4 },
  storm: { name: 'Storm pipe', what: 'Spin with the wind. It turns', push: 1, win: 1, tol: 1, pts: 1.2, wind: true },
  night: { name: 'Night pipe', what: 'Neon lights after dark', push: 1, win: 1, tol: 1, pts: 1.2, dark: true }
};
export function ground(p) { // where on the U: x, height, and how steep
  const a = Math.abs(p), k = Math.sign(p) || 1; if (a <= FLAT) return { x: p, y: 0, a: 0 };
  const t = (a - FLAT) / R; if (t < Math.PI / 2) return { x: k * (FLAT + R * sin(t)), y: R * (1 - cos(t)), a: k * t };
  return { x: k * WALL, y: R + a - FLAT - R * Math.PI / 2, a: k * Math.PI / 2 };
}
export const create = (who = 'billie', where = 'sunny', seed = 1) => ({ who, me: RIDERS[who], where, town: seed, pipe: PIPES[where], luck: seed * 7919 % 2147483646 + 1, wind: PIPES[where].wind ? (seed % 2 ? 1 : -1) : 0, call: null, asked: 0, wait: 2, lastT: 0, last: '', perfectRow: 0, p: -EDGE, v: 90, dir: 1, face: 1, bend: 0, rise: 0, held: false, arm: null, popped: false, flipNext: null, spinNext: 0, still: 0, swiped: false, air: null, hang: null, tick: 0, left: MINUTE, score: 0, flow: 0, seen: {}, mode: 'run', by: '', rest: 0, events: [],
  stats: { flips: 0, spins: 0, grabs: 0, perfect: 0, landed: 0, height: 0, maxSpin: 0, double: 0, kinds: 0, best: 0, bestName: '', pleased: 0, falls: 0, walls: 0, outs: 0, flipKinds: {}, grabCount: {}, doubles: 0, perfectRow: 0 } });

// In the tutorial (free) the clock stands still, nobody asks for anything, and only holds what he has learnt so far
const may = (s, what) => { if (!s.only || s.only.has(what)) return true; s.events.push({ type: 'notyet' }); return false; };
export const airTime = s => 2 * Math.sqrt(Math.max(0, sq(Math.abs(s.v) + 110) - 2 * G * (LIP - ground(s.p).y))) / AIR_G;
// The speed it takes to stay T seconds in the air: at the edge, and down at the bottom
export const edgeSpeed = T => T * AIR_G / 2, bottomSpeed = T => Math.sqrt(sq(edgeSpeed(T)) + 2 * G * LIP);
// Does he know everything this wish takes?
const knows = (s, c) => !s.only || [c.stunt, c.flip && `snow ${c.flip.dir}`, c.spin && 'spin', c.spin > 360 && 'more', ...c.grabs.map(g => g === s.me.up ? 'up' : 'down')].every(w => !w || s.only.has(w));
const say = (s, type, more) => s.events.push({ type, ...more });
// A fall costs time, speed and the row of good landings, but not the run
function fall(s, by) { s.mode = 'fall'; s.by = by; s.rest = 0; s.tumble = s.dir; s.air = null; s.hang = null; s.arm = null; s.flipNext = null; s.spinNext = 0; s.popped = s.perfect = false; s.rise = s.flow = s.perfectRow = s.lastT = 0; s.call = null; s.wait = 1; s.stats.falls++; say(s, 'crash', { by }); }
function lying(s) {
  const was = s.rest; s.rest += DT; s.bend = 0; s.face += (s.dir - s.face) * .15; if (was < LIE && s.rest >= LIE) say(s, 'up');
  if (s.rest < UP) { s.p *= exp(-DT * 3.4 * Math.min(1, s.rest * 3)); s.v = 0; return; }
  if (s.left <= 0) { s.by = ''; s.mode = 'run'; return; } // the bell rang while he lay there
  s.v = s.dir * Math.sqrt(Math.max(0, sq((s.slow || SLOW) * Math.min(1, (s.rest - UP) / (GO - UP))) - 2 * G * ground(s.p).y)); s.p += s.v * DT; if (s.rest >= GO) { s.by = ''; s.mode = 'run'; }
}
// Seconds until the edge, or Infinity when he is on the way down or can't get there
export function toEdge(s) { if (s.air || s.p * s.v <= 0) return Infinity; const left = EDGE - Math.abs(s.p); return left / Math.max(1, Math.abs(s.v)); }
export const reaches = (s, extra = 0) => sq(Math.abs(s.v) + extra) > 2 * G * (LIP - ground(s.p).y);

// What we see is a little behind, and so is the touch of a phone. Who lets go as he sees the rider at the edge is really late, so there is more room after the edge (LATE) than before it (PERFECT)
const count = s => { s.stats.perfect++; s.stats.perfectRow = Math.max(s.stats.perfectRow, ++s.perfectRow); };
function late(s) {
  const a = s.air; if (!a?.held || a.t > LATE * s.pipe.win - DT / 2) return; a.held = false; a.perfect = true; s.popped = true; count(s);
  a.vz += POP; a.T = a.t + (a.vz + Math.sqrt(a.vz * a.vz + 2 * AIR_G * a.h)) / AIR_G; // the push comes now, and he flies nearly as long as if he had let go in time
  say(s, 'pop', { q: 1, perfect: true });
}
function letGo(s) {
  late(s); if (s.hang) return; const w = s.pipe.win, t = toEdge(s), arm = s.arm, wall = arm?.dir === 'wall'; s.arm = null; s.rise = 1;
  if (s.air) { if (arm) startFlip(s, arm); else if (s.air.spin) s.air.spin.on = false; return; }
  if (wall && (t > FLIP_WINDOW * w || !reaches(s, POP))) { say(s, 'stand'); return; } // no harm in not getting up there
  if (arm && t > FLIP_WINDOW * w) return fall(s, s.p * s.v > 0 && !reaches(s, POP) ? 'slow' : 'early');
  if (t > POP_WINDOW * w || s.popped) { say(s, 'stand'); return; }
  const q = t <= PERFECT * w ? 1 : 1 - (t / w - PERFECT) / (POP_WINDOW - PERFECT) * .8; if (arm && !wall && !reaches(s, POP * q)) return fall(s, 'slow');
  s.popped = true; s.v += Math.sign(s.v) * POP * q; s.flipNext = arm; const perfect = q === 1 && !wall; if (wall) { /* to stay on the edge is no jump, so it is never a perfect one, and it breaks no row of them */ } else if (perfect) { s.perfect = true; count(s); } else s.perfectRow = 0; say(s, 'pop', { q, perfect });
}
const flipRate = (s, n) => 360 / (s.me.flipT * [1, .8, .72][n - 1]);
function startFlip(s, { dir }) { if (dir === 'out') { s.air.out = { id: s.me.out, done: 0, goal: OUT }; say(s, 'flip'); return; } s.air.flip = { dir, n: 1, done: 0, goal: 360, rate: flipRate(s, 1) }; say(s, 'flip'); }

// A thumb that lies still in the air keeps him flipping, for those who can. A touch that begins with a swipe belongs to that trick,
// but whoever holds first can swipe on without lifting. There is no more than one turn at a time, and only while there is time to finish it:
// when it is short he tucks in and turns up to TUCK times as fast
export const STILL = .16, TUCK = 1.4;
function flipOn(s) {
  const a = s.air, f = a.flip; if (!s.held) { s.still = 0; s.swiped = false; return; } if (s.swiped) return; s.still += DT;
  if (!f || s.still < STILL || f.n >= s.me.flips || f.done < 360 * (f.n - 1) + (f.n > 1 ? 150 : 0) || f.done > 360 * f.n - 20) return;
  const n = f.n + 1, rate = flipRate(s, n), needed = (360 * n - f.done) / Math.max(.01, a.T - a.t - .05); if (needed > rate * TUCK) return; f.n = n; f.goal = 360 * n; f.rate = Math.max(rate, needed); say(s, 'more', { n });
}
export function swipe(s, way) { // up, down, left, right
  if (s.mode !== 'run' || s.hang) return; const a = s.air, side = way === 'right' ? 1 : way === 'left' ? -1 : 0;
  if (side && !a && s.popped) { if (may(s, 'spin')) s.spinNext = side; return; } // a moment too early for a spin: it comes when he is up
  if (a && s.still < STILL) s.swiped = true;
  if (side && a && s.arm) { startFlip(s, s.arm); s.arm = null; }
  if (!a || s.arm) { // on the snow (or still holding a wound-up flip): wind up. Sideways: towards the wall he rides to, or away from it
    if (!s.held) return; if (!may(s, side ? side === s.dir ? 'wall' : 'out' : `snow ${way}`)) return; if (side) { s.arm = { dir: side === s.dir ? 'wall' : 'out', n: 1 }; say(s, 'arm'); return; }
if (s.arm?.dir === way) return; s.arm = { dir: way, n: 1 }; say(s, 'arm'); return;
  }
  if (a.out && a.out.done < a.out.goal) { if (!side) a.wait = s.me[way]; return; } // busy. A grab waits for its turn
  const long = !s.only || s.only.has('more'); if (!a.spin || !side) if (!may(s, side ? 'spin' : way)) return;
  if (side) { const d = way === 'right' ? 1 : -1; if (!a.spin) a.spin = { dir: d, done: 0, goal: 360, on: s.held && long }; else if (!long) return; else if (a.spin.dir === d && a.spin.goal < 1800) { if (a.spin.on) return; a.spin.goal += 360; a.spin.on = s.held; } else return; say(s, 'spin'); return; }
  const id = s.me[way]; if (a.grab) { if (a.grab.t > GRAB * .4 && a.grab.id !== id) a.next = id; } else if (!a.did.includes(id)) { a.grab = { id, t: 0 }; say(s, 'grab'); }
}

// ---- the crowd asks for a trick, and he has two jumps to show it ----
const draw = s => (s.luck = s.luck * 48271 % 2147483647) / 2147483647, pick = (s, list) => list[Math.floor(draw(s) * list.length)];
export const gust = (s, dir) => s.wind ? dir === s.wind ? 1.35 : .7 : 1;
export const fits = (call, jump) => !!jump && (!call.stunt || jump.stunt === call.stunt) && (!call.flip || jump.flip?.dir === call.flip.dir && jump.flip.n >= call.flip.n) && jump.spin >= call.spin && call.grabs.every(g => jump.grabs.includes(g));
export function takes(s, c) { if (c.stunt === 'wall') return 0; if (c.stunt) return OUT + (c.grabs.length ? GRAB + .25 : .1); return Math.max(c.flip ? s.me.flipT * [1, 1.72, 2.38][c.flip.n - 1] : 0, (c.flip?.n > 1 ? .22 : 0) + c.spin / 360 * s.me.spinT / (s.wind ? 1.35 : 1) + (c.spin ? .15 : 0), (c.flip?.n > 1 && c.grabs.length ? .22 : 0) + c.grabs.length * GRAB + (c.grabs.length ? .25 : 0)); }
function ask(s) {
  const level = s.stats.pleased, parts = level < 1 ? 1 : level < 4 ? 2 : 3;
  for (let i = 0; i < 30; i++) {
    const kinds = ['flip', 'spin', 'grab'], c = { stunt: null, flip: null, spin: 0, grabs: [], left: 2 }; if (s.asked && draw(s) < .3) { kinds.length = 0; c.stunt = draw(s) < .5 ? 'wall' : 'out'; if (c.stunt === 'out' && level > 1 && draw(s) < .5) c.grabs = [pick(s, [s.me.up, s.me.down])]; } while (kinds.length > parts) kinds.splice(Math.floor(draw(s) * kinds.length), 1);
    if (kinds.includes('flip')) c.flip = { dir: pick(s, ['up', 'down']), n: level > 1 && s.me.flips > 1 && draw(s) < .5 ? 2 : 1 };
    if (kinds.includes('spin')) c.spin = 360 * (1 + Math.floor(draw(s) * Math.min(4, 1 + level * .6)));
    if (kinds.includes('grab')) c.grabs = level > 2 && draw(s) < .4 ? [s.me.up, s.me.down] : [pick(s, [s.me.up, s.me.down])];
    if (!knows(s, c)) continue; const id = JSON.stringify(c); if (id === s.last || takes(s, c) > s.lastT - .12) continue; s.last = id; s.call = c; s.asked++; say(s, 'call'); return;
  }
}
function crowd(s, jump, pts) {
  if (!s.call) { if (s.free) return; if (--s.wait <= 0) ask(s); return; }
  if (fits(s.call, jump)) { const n = ++s.stats.pleased, more = Math.round(pts / 20) * 10 + 1000 * n; s.score += more; s.call = null; s.wait = 1; say(s, 'pleased', { more, n }); } else if (--s.call.left <= 0) { s.call = null; s.wait = 1; say(s, 'missed'); }
}

function land(s) {
  const a = s.air, side = a.side, flipLeft = a.flip ? a.flip.goal - a.flip.done : 0, spinLeft = a.spin ? a.spin.goal - a.spin.done : 0, outLeft = a.out ? a.out.goal - a.out.done : 0; s.p = side * EDGE; s.v = -side * Math.abs(a.vz); s.dir = -side; s.popped = false; s.arm = null; s.stats.height = Math.max(s.stats.height, a.top / METER);
  if (outLeft > .12 * s.pipe.tol) return fall(s, 'out'); if (flipLeft > 32 * s.pipe.tol) return fall(s, 'flip'); if (spinLeft > 50 * s.pipe.tol) return fall(s, 'spin'); if (a.grab && a.grab.t < GRAB - .1) return fall(s, 'grab');
  if (a.grab) a.did.push(a.grab.id); s.air = null; s.v *= .98; s.lastT = a.T; if (s.pipe.wind && draw(s) < .5) s.wind = -s.wind; // the knees bend by themselves
  const parts = []; let base = 0; const st = s.stats;
  if (a.out) { parts.push(TRICKS[a.out.id][0]); base += TRICKS[a.out.id][1]; st.outs++; }
  if (a.flip) { const n = a.flip.n; parts.push(`${['', 'Double ', 'Triple '][n - 1]}${a.flip.dir === 'up' ? 'frontflip' : 'backflip'}`); base += FLIPS[n - 1]; st.flips += n; if (n > 1) st.double++; st.flipKinds[a.flip.dir] = 1; }
  if (a.spin) { const n = a.spin.goal / 360; parts.push(String(a.spin.goal)); base += SPIN * n * (1 + (n - 1) * .35); st.spins += n; st.maxSpin = Math.max(st.maxSpin, a.spin.goal); }
  for (const id of a.did) { parts.push(TRICKS[id][0]); base += TRICKS[id][1]; st.grabs++; st.grabCount[id] = (st.grabCount[id] || 0) + 1; }
  const m = a.top / METER; if (!parts.length) { s.flow = 0; s.score += Math.round(m * 10); say(s, 'land', { pts: Math.round(m * 10) }); crowd(s, null, 0); return; }
  const rough = flipLeft > 14 || spinLeft > 25 || outLeft > .05; if (rough) s.v *= .8;
  award(s, parts, base, { rough, perfect: a.perfect, id: a.out?.id, jump: { stunt: a.out ? 'out' : null, flip: a.flip && { dir: a.flip.dir, n: a.flip.n }, spin: a.spin?.goal || 0, grabs: a.did, top: m } });
}
function award(s, parts, base, { rough = false, perfect, jump, id }) {
  const st = s.stats, tea = jump.spin === 720 && jump.grabs.includes('tea'); // the trick that gave the game its name
  let name = parts.join(' + ').replace(/^720 \+ Tea break$/, 'Tea Break 720'); name = name[0].toUpperCase() + name.slice(1);
  const times = s.seen[name] = (s.seen[name] || 0) + 1, fresh = [1, .5, .25, .1][Math.min(3, times - 1)]; st.kinds = Object.keys(s.seen).length; st.landed++;
  if (rough) s.flow = 0; const flow = 1 + s.flow * .1, pts = Math.round(base * (1 + (parts.length - 1) * .25) * (1 + jump.top / 12) * fresh * flow * (rough ? .5 : 1) * (perfect ? 1.2 : 1) * s.pipe.pts / 10) * 10;
  if (!rough) s.flow = Math.min(5, s.flow + 1); s.score += pts; if (pts > st.best) { st.best = pts; st.bestName = name; }
  say(s, 'trick', { name, pts, rough, again: times > 1, jump, id, tea: tea && !rough }); crowd(s, jump, pts);
}
// Up on the edge. The thumb decides how long, within reason
function stay(s) {
  const h = s.hang; h.t += DT; s.bend = 0; if (h.end === null) { if (h.t >= TIRED) return fall(s, 'tired'); if (h.t >= STAY && !s.held) h.end = 0; else return; }
  h.end += DT; if (h.end < BLEND) return; s.hang = null; s.p = h.side * EDGE; s.v = -h.side * Math.max(90, h.vz * .9); s.dir = -h.side; s.popped = false; s.lastT = 1.8 * h.vz / AIR_G; s.stats.walls++;
  award(s, [TRICKS[h.id][0]], TRICKS[h.id][1] + 500 * Math.max(0, h.t - STAY), { id: h.id, jump: { stunt: 'wall', flip: null, spin: 0, grabs: [], top: 0 } });
}

// input: { held, press, release, swipes: [] }. The caller empties press, release and swipes after each step.
export function step(s, input) {
  s.events = []; if (s.mode === 'over') return s; s.tick++;
  if (s.mode === 'glide') { s.rest += DT; s.p *= exp(-DT * 3.4 * Math.min(1, s.rest * 3)); s.bend = 0; s.face += (s.dir - s.face) * .15; if (s.rest > 1.5) { s.mode = 'over'; say(s, 'over'); } return s; }
  const was = Math.ceil(s.left); if (!s.free) s.left = Math.max(0, MINUTE - s.tick * DT); if (s.left < 5.01 && s.left > 0 && Math.ceil(s.left) !== was) say(s, 'tick');
  if (s.mode === 'fall') { if (input.press) s.held = true; if (input.release) s.held = false; lying(s); if (s.mode === 'fall') return s; input = {}; }
  if (input.press) { s.held = true; s.still = 0; s.swiped = false; } for (const w of input.swipes || []) swipe(s, w); if (input.release && s.held) { s.held = false; letGo(s); } if (s.mode !== 'run') return s;
  s.bend += ((s.held ? 1 : 0) - s.bend) * .25; s.rise = Math.max(0, s.rise - DT * 3);
  if (s.hang) stay(s); else if (s.air) {
    const a = s.air; a.t += DT; a.vz -= AIR_G * DT; a.h += a.vz * DT; a.top = Math.max(a.top, a.h);
    flipOn(s); if (a.flip) a.flip.done = Math.min(a.flip.goal, a.flip.done + a.flip.rate * DT);
    if (a.spin) { const q = a.spin; if (q.on) q.goal = Math.min(1800, Math.max(q.goal, (Math.floor(q.done / 360) + 1) * 360)); q.done = Math.min(q.goal, q.done + 360 / s.me.spinT * gust(s, q.dir) * DT); } // a held thumb keeps him turning
    if (a.out) { a.out.done = Math.min(a.out.goal, a.out.done + DT); if (a.out.done >= a.out.goal && a.wait) { if (a.T - a.t > GRAB && !a.did.includes(a.wait)) { a.grab = { id: a.wait, t: 0 }; say(s, 'grab'); } a.wait = null; } }
    if (a.grab) { a.grab.t += DT; if (a.grab.t >= GRAB) { a.did.push(a.grab.id); a.grab = a.next && !a.did.includes(a.next) ? { id: a.next, t: 0 } : null; a.next = null; } }
    if (!a.grab && a.T - a.t < .3) s.face += (-a.side - s.face) * .16;
    if (a.h <= 0 && a.vz < 0) land(s);
  } else {
    const e = ground(s.p); s.v -= G * sin(e.a) * DT; if (Math.abs(s.v) > 4) { const d = Math.sign(s.v); if (d !== s.dir) { s.dir = d; s.popped = false; s.spinNext = 0; if (s.arm?.dir === 'wall') s.arm = null; if (s.arm) { fall(s, 'slow'); return s; } } } // turned back below the edge with a flip wound up
    s.v += (s.held ? s.dir * PUSH * s.me.push * s.pipe.push : -Math.sign(s.v) * Math.min(Math.abs(s.v), 28)) * DT; s.v -= s.v * Math.abs(s.v) * DRAG * DT; s.p += s.v * DT; s.face += (s.dir - s.face) * .15;
    if (Math.abs(s.p) >= EDGE && s.p * s.v > 0) {
      const side = Math.sign(s.p), vz = Math.abs(s.v); s.p = side * EDGE;
      if ((s.flipNext || s.arm)?.dir === 'wall') { s.hang = { id: s.me.wall, side, vz, t: 0, end: null }; s.v = 0; s.perfect = false; s.flipNext = s.arm = null; s.spinNext = 0; say(s, 'hang'); return s; }
      s.air = { side, h: 0, vz, t: 0, T: 2 * vz / AIR_G, top: 0, did: [], out: null, wait: null, flip: null, spin: null, grab: null, next: null, perfect: s.perfect, held: s.held && !s.popped }; s.perfect = false; say(s, 'launch', { vz });
      s.still = 0; s.swiped = false; const flip = s.flipNext || s.arm; s.flipNext = s.arm = null; if (flip) startFlip(s, flip); // held over the edge: he flips, but without the extra height
      if (s.spinNext) { const w = s.spinNext > 0 ? 'right' : 'left'; s.spinNext = 0; swipe(s, w); }
    }
  }
  if (s.left <= 0 && !s.air && !s.hang && s.mode === 'run') { s.mode = 'glide'; s.rest = 0; s.arm = null; say(s, 'done'); } // in the air when the bell rings: the last trick counts if it is landed
  return s;
}

// Plays well, with one thumb and the same swipes as people. For the tests, and for setting goals that can be reached.
// plan: what to do in each jump, { flip: { dir, n }, spin, grabs: ['up'] }. crowd: do what the crowd asks for
export function bot(who, { late = .03, plan = MIX, only, crowd: listen = true, where, seed, each } = {}) {
  const s = create(who, where, seed); if (only) s.only = only; let n = 0, want = {}, flying = false, sent = 0;
  while (s.mode !== 'over') {
    const i = { swipes: [] }, t = toEdge(s), a = s.air;
    if (s.hang) { flying = true; if (want.hold && !s.held && s.hang.t < .5) i.press = true; if (s.held && (!want.hold || s.hang.t > want.hold)) i.release = true; } else if (!a) {
      if (flying) { flying = false; n++; } if (!s.held && t > .3) i.press = true;
      if (s.held && t < .12 * s.pipe.win && !s.arm) { const c = listen && s.call, p = c || plan[n % plan.length], T = airTime(s); want = { stunt: p.stunt, hold: p.hold, flip: p.flip, spin: p.spin || 0, grabs: (p.grabs || []).map(g => g === s.me.up ? 'up' : g === s.me.down ? 'down' : g) };
        if (want.stunt === 'out' && takes(s, { stunt: 'out', grabs: want.grabs }) > T - .05) { want.stunt = null; want.grabs = []; } if (want.stunt) i.swipes.push((want.stunt === 'wall' ? s.dir : -s.dir) > 0 ? 'right' : 'left');
        if (want.flip && takes(s, { flip: want.flip, spin: 0, grabs: [] }) > T - .05) want.flip = null; while (want.spin && takes(s, { spin: want.spin, grabs: [] }) > T - .1) want.spin -= 360; if (want.flip) i.swipes.push(want.flip.dir); sent = 0; }
      if (s.held && t < Math.min(late, .11 * s.pipe.win)) i.release = true;
    } else {
      flying = true; const room = a.T - a.t, turns = a.flip && want.flip ? want.flip.n : 1, more = turns > 1 && a.flip.n < turns, free = !more || a.flip.n > 1; if (more && !s.held && a.t < .1) i.press = true; if (want.spin && !a.spin && a.t > .03 && free) { if (!s.held) i.press = true; i.swipes.push(s.wind < 0 ? 'left' : 'right'); }
      if (s.held && !more && (a.spin ? a.spin.on && a.spin.done > want.spin - 330 : turns > 1 && !want.spin)) i.release = true; if (!a.grab && sent < (want.grabs || []).length && a.t > .1 && free && !(a.out && a.out.done < a.out.goal) && room > GRAB + .05) i.swipes.push(want.grabs[sent++]);
    }
    step(s, i); each?.(s);
  }
  return s;
}
const MIX = [{ spin: 720 }, { flip: { dir: 'down', n: 1 }, spin: 360 }, { grabs: ['up', 'down'] }, { flip: { dir: 'up', n: 1 }, grabs: ['down'] }, { spin: 1080, grabs: ['up'] }];
