// Draws the world, for the game and for the picture. Only looks at the state, never changes it.
// We stand at the bottom of the hill and look up along the pipe. The rider is at depth 0, and what he has passed gets smaller behind him.
import { INK, P, shape, flat, line, oval, put, words } from './art.js';
import { draw, idle, mix, mirror, POSES, PROPS, TALL } from './figure.js';
import { ground, toEdge, reaches, FLAT, R, VERT, LIP, WALL, EDGE, FLIP_WINDOW, GRAB, DT } from './sim.js';
export const STAND = 138, SPEED = 380, VP = 350; // the rider's height, how fast he rides down the hill, and the height where all lines meet
const F = 520, NEAR = -260, FAR = 3400, k = z => F / (F + z), RAD = Math.PI / 180, clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), soft = t => t * t * (3 - 2 * t);
const at = (x, y, z) => [x * k(z), -(VP + (y - VP) * k(z))]; // world to flat. y is up in the world and down on the canvas
const U = (() => { const o = []; for (let i = -9; i <= 9; i++) { const p = Math.sign(i) * (Math.abs(i) <= 1 ? Math.abs(i) * FLAT : FLAT + (Math.abs(i) - 1) / 7 * R * Math.PI / 2); o.push(Math.abs(i) === 9 ? { x: Math.sign(i) * WALL, y: LIP, a: Math.sign(i) * Math.PI / 2 } : ground(p)); } return o; })();
const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), blend = (a, b, t) => { const p = rgb(a), q = rgb(b); return `rgb(${p.map((v, i) => Math.round(v + (q[i] - v) * t))})`; };
// The afternoon goes in a minute: the sky is the clock
const DAY = { sky: '#2a9fe0', low: '#c9efff', far: '#8fb9ea', mid: '#6d9adb', wallL: '#bfe0ff', wallR: '#8dbcf2', floor: '#f2faff', deck: '#ffffff', tree: '#2f7d6d' };
const PINK = { ...DAY, sky: '#7d86ea', low: '#ffd0e2' };
const DUSK = { sky: '#4b2a86', low: '#ff9a6e', far: '#c06a9c', mid: '#7f4a92', wallL: '#b9a6ea', wallR: '#8d78cf', floor: '#ffe3d6', deck: '#ffeee4', tree: '#38407a' };
const LOOK = {
  sunny: [DAY, PINK, DUSK],
  ice: [{ ...DAY, sky: '#17a8c4', low: '#d6fbff', far: '#86c6e6', mid: '#58a6d4', wallL: '#8fe2fa', wallR: '#46b4e6', floor: '#d9fbff', tree: '#1f6f86' }, { ...PINK, sky: '#4f9be0', low: '#e2e6ff' }, { ...DUSK, sky: '#2c3f9a', low: '#b7a6ff', far: '#7a86d0', mid: '#4f62b4', wallL: '#8bb8ff', wallR: '#5f86e6', floor: '#dfe9ff' }],
  night: [0, 1, 2].map(() => ({ sky: '#0b0f33', low: '#333a86', far: '#252c6e', mid: '#1b2158', wallL: '#2e3784', wallR: '#222a6b', floor: '#4a55ab', deck: '#8f9be6', tree: '#12305a' })),
  storm: [{ ...DAY, sky: '#7286b2', low: '#dfe6f4', far: '#a9b8d6', mid: '#8a9cc2', wallL: '#c2d0ea', wallR: '#9db0d6', floor: '#f1f5fd', tree: '#3d6a74' }, { sky: '#66759f', low: '#cdd5ea' }, { ...DUSK, sky: '#39406f', low: '#a9aed0', far: '#7680aa', mid: '#5a648f', wallL: '#9aa6cf', wallR: '#7884b2', floor: '#dde2f2', deck: '#eef1fa', tree: '#2c4560' }]
};
const hash = i => { let h = Math.imul(i ^ 0x5bd1e995, 0x27d4eb2d); h ^= h >>> 15; return (Math.imul(h, 0x85ebca6b) >>> 0) / 4294967296; };

const COATS = ['#ff5a4d', '#ffcf2e', '#1fc7b6', '#8d5bff', '#ff7fb8', '#3a7be0'];
const THINGS = {
  tree(c, i, C) { oval(c, 6, 0, 46, 9, 'rgba(28,18,53,.18)', 0); shape(c, 'M-8 -30H8V2H-8Z', '#7a4a34', 5); for (const [y, w] of [[-22, 48], [-66, 38], [-108, 27]]) { shape(c, `M0 ${y - 74}L${w} ${y}Q0 ${y + 14} ${-w} ${y}Z`, C.tree, 6); flat(c, `M0 ${y - 74}L${w * .45} ${y - 40}L${w * .16} ${y - 48}L0 ${y - 36}L${-w * .18} ${y - 47}L${-w * .45} ${y - 40}Z`, '#ffffff'); } },
  fan(c, i, C, time, joy) { const up = joy > 0 ? Math.abs(Math.sin(time * 11 + i)) * 12 * joy : Math.sin(time * 2 + i) * 1.2, coat = COATS[Math.floor(hash(i) * 6)], cap = COATS[Math.floor(hash(i + 50) * 6)]; oval(c, 3, 0, 20, 5, 'rgba(28,18,53,.2)', 0); c.translate(0, -Math.max(0, up));
    shape(c, 'M-10 -26H10V0H2V-14H-2V0H-10Z', '#3b2a78', 4.5); const h = joy > 0 ? -76 : -34; line(c, `M-13 -48L-24 ${h}M13 -48L24 ${h}`, INK, 13); line(c, `M-13 -48L-24 ${h}M13 -48L24 ${h}`, coat, 7); shape(c, 'M-14 -54Q0 -62 14 -54L15 -20H-15Z', coat, 4.5); oval(c, 0, -70, 12, 13, hash(i + 9) < .5 ? '#ffc793' : '#b9774a', 4.5); shape(c, 'M-13 -72Q-13 -88 0 -88Q13 -88 13 -72Q0 -77 -13 -72Z', cap, 4.5); if (joy > 0) oval(c, 0, -64, 4, 4.5, '#6b0f2f', 0); else line(c, 'M-4 -65q4 3 8 0', INK, 2.2); },
  flag(c, i, C, time) { line(c, 'M0 0V-120', INK, 9); line(c, 'M0 -2V-118', '#ffffff', 3.5); const w = Math.sin(time * (C.wind ? 14 : 5) + i) * 5; if (C.wind < 0) c.scale(-1, 1); shape(c, `M3 -118Q24 ${-124 + w} 50 ${-112 + w}V${-78 + w}Q24 ${-90 + w} 3 -84Z`, COATS[i % 6 < 0 ? 0 : i % 6], 5); }
};

// Where the rider is on the canvas (y down), and how he is turned
export function place(s) {
  if (!s.air) { const g = ground(s.p); return { x: g.x, y: -g.y, a: -g.a / RAD }; }
  const a = s.air, t = clamp(a.t / a.T), up = Math.sin(Math.PI * t); return { x: a.side * (WALL - 34 * Math.min(1, up * 1.6)), y: -(LIP + Math.max(0, a.h)), a: -a.side * 90 * (1 - .62 * up) };
}
const both = (q, face) => mix(mirror(q), q, (soft((face + 1) / 2)));
export function poseOf(s, time) { // one place decides how the rider looks, whatever the state
  if (s.mode === 'idle') return idle(time);
  if (s.mode === 'fall' || s.mode === 'over' && s.by) { const t = clamp(s.rest / .8), q = both(mix(POSES.tuck, POSES.crash, clamp(s.rest / .35)), s.tumble); q.rot = s.tumble * 360 * soft(t) * (s.by === 'slow' ? 0 : 1); return q; }
  if (s.mode === 'glide' || s.mode === 'over') return mix(both(POSES.ride, s.face), POSES.cheer, clamp(s.rest / .5));
  const low = mix(POSES.ride, POSES.crouch, s.bend); if (!s.air) return both(mix(low, POSES.pop, s.rise), s.face);
  const a = s.air, left = a.T - a.t, inAir = clamp(a.t / .14); let q = mix(low, POSES.air, inAir), turn = 0, rot = 0;
  const busy = (o, d) => clamp(Math.min(o.done / d, (o.goal - o.done) / d));
  if (a.spin) { q = mix(q, POSES.spin, busy(a.spin, 60)); turn = a.spin.dir * a.spin.done; } if (a.flip) { q = mix(q, POSES.tuck, busy(a.flip, 70)); rot = (a.flip.dir === 'up' ? 1 : -1) * a.side * a.flip.done; }
  if (a.grab) q = mix(q, POSES[a.grab.id], soft(clamp(Math.min(a.grab.t / .12, (GRAB - a.grab.t) / .12)))); else if (left < .22) q = mix(q, POSES.crouch, clamp(1 - left / .22) * .8);
  q = both(q, s.face); q.turn += turn; q.rot += rot; return q;
}
export function holdOf(s) { const id = s.air?.grab?.id, h = id && PROPS[id]; if (!h || s.air.grab.t < .06) return undefined; return s.face > 0 ? h : { L: { ...h.R, a: -h.R.a } }; }

// The line in the snow behind him
export class Trail { constructor() { this.dots = []; } add(s) { const g = ground(s.p); this.dots.push(s.air ? null : { x: g.x, y: g.y, t: s.tick }); if (this.dots.length > 420) this.dots.shift(); } }

/* v: { x, y, scale, cx, cy, w, h }: the point x,y (y down, 0 is the floor) ends up at cx,cy on the canvas */
export function drawScene(c, s, v, { me = place(s), look, fx, trail, time = 0, depth = 0, joy = 0, ceil = 0, grow = 1 } = {}) {
  const t = clamp(s.mode === 'idle' ? .12 : s.tick / 3600), where = s.where || 'sunny', [A, B, Z] = LOOK[where], night = where === 'night', C = Object.fromEntries(Object.keys(DAY).map(id => [id, id === 'sky' || id === 'low' ? t < .5 ? blend(A[id], B[id], t * 2) : blend(B[id], Z[id], t * 2 - 1) : blend(A[id], Z[id], soft(t))])); C.wind = s.wind || 0;
  c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.translate(v.cx, v.cy); c.scale(v.scale, v.scale); c.translate(-v.x, -v.y); c.lineJoin = c.lineCap = 'round';
  const left = v.x - v.cx / v.scale - 5, right = left + v.w / v.scale + 10, top = v.y - v.cy / v.scale - 5, bottom = top + v.h / v.scale + 10, W = right - left;
  let g = c.createLinearGradient(0, Math.min(top, -VP - 700), 0, -VP); g.addColorStop(0, C.sky); g.addColorStop(1, C.low); c.fillStyle = g; c.fillRect(left, top, W, bottom - top);
  if (night) for (let i = 0; i < 46; i++) oval(c, (hash(i) - .5) * 900, -VP - 40 - hash(i + 300) * 900, 1.4 + hash(i + 80) * 2, 1.4 + hash(i + 80) * 2, '#dfe5ff', 0);
  if (where !== 'storm') { const X = 120, Y = -VP - 360 + (night ? -160 + 120 * t : 330 * t); oval(c, X, Y, 44, 44, night ? '#fff3cf' : t > .5 ? '#ffe2a0' : '#fff6c8', 0); if (night) { oval(c, X - 14, Y - 10, 9, 9, '#ead9ac', 0); oval(c, X + 14, Y + 12, 6, 6, '#ead9ac', 0); oval(c, X + 10, Y - 20, 5, 5, '#ead9ac', 0); } }
  for (const [i, x, y, w] of [[0, -150, 470, 60], [1, 200, 250, 44], [2, -40, 330, 36], [3, 60, 620, 52]]) { const X = ((x + time * (4 + i) * (C.wind ? 9 * C.wind : 1) + 84000) % 840) - 420; c.fillStyle = night ? '#8f9be638' : '#ffffffb0'; c.beginPath(); c.ellipse(X, -VP - y, w, w * .3, 0, 0, 7); c.ellipse(X + w * .3, -VP - y - w * .25, w * .5, w * .32, 0, 0, 7); c.fill(); }
  flat(c, 'M-900 -330V-470L-640 -560L-470 -450L-300 -640L-190 -520L-90 -600L40 -430L170 -590L250 -520L370 -680L560 -480L700 -570L900 -440V-330Z', C.far); flat(c, 'M-300 -640L-250 -585L-285 -570L-315 -590L-345 -572ZM-90 -600L-52 -550L-85 -558L-116 -542ZM170 -590L206 -558L176 -552L146 -564ZM370 -680L424 -618L380 -604L350 -622L322 -606Z', night ? '#6f7bc9' : '#ffffff');
  flat(c, 'M-900 -330V-400L-620 -440L-420 -390L-210 -450L-20 -372L160 -440L330 -396L520 -450L900 -390V-330Z', C.mid);
  // decks and the U: straight lines towards the point where everything meets
  const quad = (a, b, f) => { c.fillStyle = f; c.beginPath(); c.moveTo(...at(...a, NEAR)); c.lineTo(...at(...b, NEAR)); c.lineTo(...at(...b, FAR)); c.lineTo(...at(...a, FAR)); c.closePath(); c.fill(); };
  for (const d of [-1, 1]) quad([d * WALL, LIP], [d * 5000, LIP], C.deck);
  for (let i = 0; i < U.length - 1; i++) { const a = U[i], b = U[i + 1], steep = (Math.abs(a.a) + Math.abs(b.a)) / Math.PI, dark = i < 9 ? C.wallL : C.wallR; quad([a.x, a.y], [b.x + .6, b.y], blend('#' + hex(C.floor), '#' + hex(dark), clamp(steep ** .8))); }
  // the snow that glides away behind him
  const cross = (z, w, col) => { c.strokeStyle = col; c.lineWidth = w * k(z); c.beginPath(); U.forEach((q, i) => i ? c.lineTo(...at(q.x, q.y, z)) : c.moveTo(...at(q.x, q.y, z))); c.stroke(); };
  for (let i = 0; i < 24; i++) { const z = NEAR + (((i * 150 + depth) % 3600) + 3600) % 3600; if (z < FAR) cross(z, 5, `rgba(60,70,170,${.13 * clamp(1.2 - z / 2600)})`); }
  if (trail) { c.lineJoin = 'round'; let last = null; for (const d of trail.dots) { if (d) { const z = (s.tick - d.t) * DT * SPEED, q = at(d.x, d.y, z); if (last && z < FAR) { c.strokeStyle = `rgba(70,80,180,${.34 * clamp(1.1 - z / 1700)})`; c.lineWidth = 11 * k(z); c.beginPath(); c.moveTo(...last); c.lineTo(...q); c.stroke(); } last = q; } else last = null; } }
  for (const d of [-1, 1]) { const a = at(d * WALL, LIP, NEAR), b = at(d * WALL, LIP, FAR); c.lineWidth = 1; c.fillStyle = night ? '#ffe98a' : where === 'ice' ? '#1f5fd0' : '#ff4f6d'; c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.lineTo(b[0], b[1] + .8); c.lineTo(a[0], a[1] + 15); c.closePath(); c.fill(); }
  if (where === 'ice') for (const [x1, w] of [[-52, 16], [-22, 6], [40, 10]]) { c.fillStyle = '#ffffff90'; c.beginPath(); c.moveTo(...at(x1, 0, NEAR)); c.lineTo(...at(x1 + w, 0, NEAR)); c.lineTo(...at(x1 + w, 0, FAR)); c.lineTo(...at(x1, 0, FAR)); c.fill(); }
  if (night) for (let i = 0; i < 16; i++) { const z = NEAR + (((i * 230 + depth) % 3680) + 3680) % 3680; if (z < FAR) for (const d of [-1, 1]) { const [X, Y] = at(d * WALL, LIP, z), m = k(z); c.globalAlpha = .07; for (const r of [74, 54, 36, 20]) oval(c, X - d * r * .3 * m, Y + r * .4 * m, r * m, r * .9 * m, '#ffe98a', 0); c.globalAlpha = 1; oval(c, X, Y - 4 * m, 8 * m, 8 * m, '#fff6c8', 4 * m); } }
  // people, trees and flags along the edges, the farthest first
  const GAP = 95, first = Math.floor((NEAR + 90 - depth) / GAP); const row = []; for (let i = first; i < first + 34; i++) { const z = i * GAP + depth; if (z > NEAR + 60 && z < FAR) row.push([z, i]); }
  const things = f => { for (const [z, i] of row.reverse()) { if (!f(z)) continue; for (const d of [-1, 1]) { const n = i * 2 + (d > 0 ? 1 : 0), h = hash(n), kind = h < .4 ? 'tree' : h < (C.wind ? .74 : .9) ? 'fan' : 'flag', x = d * (WALL + (kind === 'tree' ? 120 + hash(n + 7) * 170 : 44 + hash(n + 7) * 60)), [X, Y] = at(x, LIP, z), m = k(z); if (X * d - 60 * m > Math.max(Math.abs(left), Math.abs(right))) continue; c.globalAlpha = clamp((FAR - z) / 700); put(c, X, Y, m, 0, () => THINGS[kind](c, n, C, time, joy)); if (kind === 'fan' && hash(n + 3) < .7) { const [X2, Y2] = at(x + d * 46, LIP, z); put(c, X2, Y2, m, 0, () => THINGS.fan(c, n + 1000, C, time, joy)); } } } c.globalAlpha = 1; row.reverse(); };
  things(z => z >= 0);
  // the right moment: the edge he is on his way to lights up when it is time to let go
  if (s.mode === 'run' && !s.air && !night) { const e = toEdge(s), side = Math.sign(s.v); if (e < .42 && reaches(s)) { const on = e < FLIP_WINDOW * s.pipe.win, r = on ? 20 : 12 + e * 40; c.globalAlpha = on ? 1 : clamp((.42 - e) * 5); oval(c, side * (WALL + 2), -LIP, r, r, on ? '#ffe14d' : '#ffffff', 5); c.globalAlpha = 1; } }
  // the rider
  const g0 = ground(s.p); if (!s.air) put(c, g0.x, -g0.y, 1, -g0.a / RAD, () => oval(c, 0, 1, 50 * grow, 7 * grow, 'rgba(40,40,120,.28)', 0));
  let hands; c.save(); c.translate(me.x, me.y); c.rotate(me.a * RAD); if (s.mode === 'fall' && s.rest < .6 && s.by !== 'slow') c.translate(0, -Math.sin(s.rest / .6 * Math.PI) * 40); hands = draw(c, poseOf(s, time), 0, 0, STAND * grow, { look, hold: holdOf(s) }); c.restore();
  if (s.by && s.rest > .8) for (let i = 0; i < 3; i++) { const a = time * 4 + i * 2.1; put(c, me.x + hands.head[0] + Math.cos(a) * 30 * grow, me.y + hands.head[1] - 34 * grow + Math.sin(a) * 8, .8 * grow, a * 40, () => shape(c, 'M0 -9L2.600 -3L9 -2.600L4 1.600L5.600 8L0 4.400L-5.600 8L-4 1.600L-9 -2.600L-2.600 -3Z', '#ffe14d', 4)); }
  if (s.arm) { const cw = s.arm.dir === 'up' ? s.dir : -s.dir, q = me.a * RAD, X = me.x + Math.sin(q) * 48, Y = me.y - Math.cos(q) * 48; for (let n = 0; n < s.arm.n; n++) put(c, X, Y, 1 + n * .22, me.a, () => { c.scale(cw, 1); const d = 'M-52 -42A67 67 0 0 1 52 -42'; line(c, d, INK, 13); line(c, d, '#ffe14d', 7); shape(c, 'M64 -26L38 -36L62 -58Z', '#ffe14d', 5); }); }
  things(z => z < 0);
  if (C.wind) { c.strokeStyle = '#ffffff'; c.lineCap = 'round'; for (let i = 0; i < 46; i++) { const sp = 420 + hash(i) * 420, X = left + ((((hash(i + 40) * W + C.wind * time * sp) % W) + W) % W), Y = top + ((hash(i + 90) * (bottom - top) + time * 130) % (bottom - top)); c.globalAlpha = .35 + hash(i + 7) * .5; c.lineWidth = 2 + hash(i + 3) * 3; c.beginPath(); c.moveTo(X, Y); c.lineTo(X - C.wind * (18 + hash(i) * 26), Y - 6); c.stroke(); } c.globalAlpha = 1; }
  if (fx) fx.draw(c, ceil + top, left, W);
  c.restore();
}
const hex = s => s.match(/\d+/g).slice(0, 3).map(v => (+v).toString(16).padStart(2, '0')).join('');

export class Effects { // snow that flies, and words in the air. Decoration only, so chance is allowed here
  constructor() { this.bits = []; this.text = null; }
  puff(x, y, n, up = 160, col = '#ffffff') { for (let i = 0; i < n; i++) this.bits.push({ x, y, vx: (Math.random() - .5) * 260, vy: -Math.random() * up, r: 3 + Math.random() * 6, t: .5 + Math.random() * .4, col }); if (this.bits.length > 260) this.bits.splice(0, 80); }
  say(a, b = '', col = '#fff', stay = 1.5) { this.text = { a, b, col, t: 1.5 - stay, from: 1.5 - stay }; }
  step(dt) { for (const b of this.bits) { b.t -= dt; b.vy += 500 * dt; b.x += b.vx * dt; b.y += b.vy * dt; } this.bits = this.bits.filter(b => b.t > 0); if (this.text && (this.text.t += dt) > 1.5) this.text = null; }
  draw(c, y, left, W) { for (const b of this.bits) { c.globalAlpha = clamp(b.t * 3); oval(c, b.x, b.y, b.r, b.r, b.col, 0); } c.globalAlpha = 1; const q = this.text; if (q) { c.globalAlpha = clamp((1.5 - q.t) * 5); const pop = q.t - q.from < .15 ? .7 + (q.t - q.from) * 2 : 1, x = left + W / 2; put(c, x, y + 46, pop, 0, () => { words(c, q.a, 0, 0, 42, q.col, W - 40); if (q.b) words(c, q.b, 0, 40, 32, '#fff', W - 40); }); c.globalAlpha = 1; } }
}
