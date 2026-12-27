// Draws the world, for the game and for the picture. Only looks at the state, never changes it.
// We stand at the bottom of the hill and look up along the pipe. The rider is at depth 0, and what he has passed gets smaller behind him.
import { INK, shape, flat, line, oval, put, words } from './art.js';
import { Stamps } from './stamps.js';
import { fan, buzz, visit } from './crowd.js';
import { draw, idle, mix, mirror, POSES, PROPS, TALL, stunt } from './figure.js';
import { ground, toEdge, reaches, FLAT, R, VERT, LIP, WALL, EDGE, FLIP_WINDOW, GRAB, DT, LIE, UP, GO, BLEND, STAY, TIRED } from './sim.js';
export const STAND = 138, SPEED = 380, VP = 350; // the rider's height, how fast he rides down the hill, and the height where all lines meet
const F = 520, NEAR = -260, FAR = 3400, k = z => F / (F + z), RAD = Math.PI / 180, clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), soft = t => t * t * (3 - 2 * t);
const at = (x, y, z) => [x * k(z), -(VP + (y - VP) * k(z))]; // world to flat. y is up in the world and down on the canvas
const steps = (from, to, n) => Array.from({ length: n + 1 }, (_, i) => from + (to - from) * i / n);
const U = steps(-EDGE, EDGE, 34).map(p => ({ p, ...ground(p) }));
const rgb = h => { const m = h[0] === '#' ? [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)) : h.match(/[\d.]+/g).slice(0, 3).map(Number); return m; };
const mixed = new Map(), blend = (a, b, t) => { const q = Math.round(clamp(t) * 48), key = a + b + q; let v = mixed.get(key); if (!v) { if (mixed.size > 6000) mixed.clear(); const x = rgb(a), y = rgb(b); mixed.set(key, v = `rgb(${x.map((n, i) => Math.round(n + (y[i] - n) * q / 48))})`); } return v; };
const hash = i => { let h = Math.imul(i ^ 0x5bd1e995, 0x27d4eb2d); h ^= h >>> 15; return (Math.imul(h, 0x85ebca6b) >>> 0) / 4294967296; };

// ---- the four pipes. Each has its own light, and the minute moves from the first to the last column ----
const LOOK = {
  sunny: { // low sun from the right: the left wall glows, the right one lies in blue shade
    sky: ['#1874dd', '#5a6fe0', '#3a2488'], low: ['#ffe7b0', '#ffc09a', '#ff7d5e'], far: ['#8fb0ea', '#a08ad6', '#a4548f'], lit: ['#dbe8ff', '#ffd3c4', '#ff9d85'], mid: ['#5f8ed8', '#7a69c4', '#6a3b8c'],
    floor: ['#fffaf0', '#fff0e2', '#ffd9c4'], wallL: ['#ffe6b8', '#ffd0a4', '#ffa07f'], wallR: ['#7aa2f0', '#8480e2', '#6b52b8'], deck: ['#ffffff', '#fff2ea', '#ffdccd'], tree: ['#1f7566', '#2c5f72', '#3a3a70'], amb: '#4a63b8', dark: 0, edge: '#ff4060', trail: '70,90,200', snow: .32, sun: true },
  ice: { // polar twilight, northern lights, and lamps under the ice
    sky: ['#08264f', '#101c58', '#1a0f4a'], low: ['#2fc6c9', '#3f9fd4', '#7a5fd8'], far: ['#1f5f8f', '#28508f', '#35408c'], lit: ['#6fd9e6', '#79b4ee', '#a596f0'], mid: ['#164672', '#1c3a72', '#262d6c'],
    floor: ['#c8f8ff', '#b4e6ff', '#b9d2ff'], wallL: ['#4cc4ea', '#46a2e4', '#5b86e0'], wallR: ['#2583c8', '#2a68bc', '#3c50b0'], deck: ['#c9ecfb', '#b7d5f6', '#b5c0f2'], tree: ['#0f4a66', '#133c66', '#1a2f66'], amb: '#123a6e', dark: .35, edge: '#ffffff', trail: '255,255,255', snow: .5, aurora: true, lamps: ['#27f0ff', '#8f6bff', '#2effc0'], under: true },
  storm: { // heavy weather: warm floodlights cut cones into the flying snow
    sky: ['#222b4c', '#1e2544', '#171a37'], low: ['#8292bd', '#6e7ca9', '#5a6394'], far: ['#6d7daa', '#5d6b99', '#4c5785'], lit: ['#a9b6d6', '#94a1c6', '#7c88b0'], mid: ['#4c5a88', '#414d7a', '#353f69'],
    floor: ['#a3b2da', '#92a0cc', '#7f8cbc'], wallL: ['#6b7bb0', '#5d6ca2', '#4f5c92'], wallR: ['#4f5f98', '#445389', '#39477b'], deck: ['#d3dcf2', '#c0cae8', '#aab4da'], tree: ['#2b4a5e', '#263f55', '#20334a'], amb: '#2c3763', dark: .5, edge: '#ff4f6d', trail: '60,70,130', snow: 1, lamps: ['#ffd98a', '#fff1cf'], posts: true },
  night: { // a show: spotlights in colours that sweep over dark snow
    sky: ['#05071f', '#07092a', '#0b0a33'], low: ['#2b2878', '#35267f', '#472a86'], far: ['#191c55', '#1c1a56', '#231a59'], lit: ['#3f45a0', '#4b41a0', '#5a409e'], mid: ['#11133f', '#131240', '#181242'],
    floor: ['#3c4098', '#3d3c94', '#413a92'], wallL: ['#282c78', '#2a2a74', '#2e2872'], wallR: ['#1d2060', '#1f1e5e', '#231d5e'], deck: ['#4a50a8', '#4c4ba4', '#5049a2'], tree: ['#0f1f4c', '#101c4a', '#131a4a'], amb: '#141547', dark: .78, edge: '#ffe98a', trail: '170,205,255', snow: .6, stars: true, lamps: ['#ff3fb4', '#2fd4ff', '#ffd35c', '#8d6bff'], posts: true }
};
const tone = (w, t) => { const L = LOOK[w], C = {}; for (const id in L) C[id] = Array.isArray(L[id]) && L[id].length === 3 && id !== 'lamps' ? t < .5 ? blend(L[id][0], L[id][1], t * 2) : blend(L[id][1], L[id][2], t * 2 - 1) : L[id]; return C; };

// Soft round light, made once for each colour and stretched to what is needed
const glows = new Map();
function glow(c, x, y, rx, ry, col, a = 1) { let g = glows.get(col); if (!g) { g = document.createElement('canvas'); g.width = g.height = 96; const q = g.getContext('2d'), [r, v, b] = rgb(col), f = q.createRadialGradient(48, 48, 0, 48, 48, 48); for (const [t, o] of [[0, 1], [.25, .62], [.5, .26], [.75, .07], [1, 0]]) f.addColorStop(t, `rgba(${r},${v},${b},${o})`); q.fillStyle = f; q.fillRect(0, 0, 96, 96); glows.set(col, g); } c.globalAlpha = a; c.drawImage(g, x - rx, y - ry, rx * 2, ry * 2); c.globalAlpha = 1; }
const curtains = new Map(), curtain = col => { let g = curtains.get(col); if (!g) { g = document.createElement('canvas'); g.width = 2; g.height = 128; const q = g.getContext('2d'), [r, v, b] = rgb(col), f = q.createLinearGradient(0, 0, 0, 128); f.addColorStop(0, `rgba(${r},${v},${b},0)`); f.addColorStop(.72, `rgba(${r},${v},${b},.75)`); f.addColorStop(.86, `rgba(${r},${v},${b},.5)`); f.addColorStop(1, `rgba(${r},${v},${b},0)`); q.fillStyle = f; q.fillRect(0, 0, 2, 128); curtains.set(col, g); } return g; };
// Light (or shade) that lies on the snow and follows the curve of the pipe. p: along the U, z: up the hill
function pool(c, p, z, rp, rz, col, a, n = 4) { c.fillStyle = col; c.globalAlpha = a / n; for (let j = n; j > 0; j--) { const f = j / n; c.beginPath(); for (let i = 0; i < 26; i++) { const w = i / 26 * Math.PI * 2, q = ground(clamp(p + Math.cos(w) * rp * f, -EDGE, EDGE)), [X, Y] = at(q.x, q.y, Math.max(NEAR, z + Math.sin(w) * rz * f)); i ? c.lineTo(X, Y) : c.moveTo(X, Y); } c.closePath(); c.fill(); } c.globalAlpha = 1; }
const beam = (c, x, y, X, Y, w, col, a) => { const [r, g, b] = rgb(col), f = c.createLinearGradient(x, y, X, Y), d = Math.hypot(X - x, Y - y) || 1, nx = -(Y - y) / d, ny = (X - x) / d; f.addColorStop(0, `rgba(${r},${g},${b},${a})`); f.addColorStop(1, `rgba(${r},${g},${b},0)`); c.fillStyle = f; c.beginPath(); c.moveTo(x - nx * 4, y - ny * 4); c.lineTo(X - nx * w, Y - ny * w); c.lineTo(X + nx * w, Y + ny * w); c.lineTo(x + nx * 4, y + ny * 4); c.fill(); };

const COATS = ['#ff5a4d', '#ffcf2e', '#1fc7b6', '#8d5bff', '#ff7fb8', '#3a7be0'];
const TREE = [-56, -190, 112, 200], trees = new Stamps(40, TREE[2], TREE[3], 1.7);
function drawTree(c, leaf, deep, snow, trunk) { c.translate(-TREE[0], -TREE[1]); shape(c, 'M-8 -30H8V2H-8Z', trunk, 5); for (const [y, w] of [[-22, 48], [-66, 38], [-108, 27]]) { shape(c, `M0 ${y - 74}L${w} ${y}Q0 ${y + 14} ${-w} ${y}Z`, leaf, 6); flat(c, `M0 ${y - 74}L${-w} ${y}Q${-w * .5} ${y + 8} ${-w * .1} ${y + 7}Z`, deep); flat(c, `M0 ${y - 74}L${w * .45} ${y - 40}L${w * .16} ${y - 48}L0 ${y - 36}L${-w * .18} ${y - 47}L${-w * .45} ${y - 40}Z`, snow); } }
const THINGS = { // dim(colour): how the colour looks in the light that falls there
  tree(c, i, C, time, joy, dim) { const w0 = C.wind ? Math.sin(time * 5 + i) * 2 + C.wind * 3 : 0, colours = [C.tree, blend(C.tree, '#0b1238', .35), '#ffffff', '#7a4a34'].map(dim); oval(c, 6, 0, 46, 9, 'rgba(20,14,60,.22)', 0); c.rotate(w0 * RAD); c.drawImage(trees.get(colours.join(), q => drawTree(q, ...colours)), ...TREE); },
  flag(c, i, C, time, joy, dim) { line(c, 'M0 0V-120', INK, 9); line(c, 'M0 -2V-118', dim('#ffffff'), 3.5); const w = Math.sin(time * (C.wind ? 14 : 5) + i) * 5; if (C.wind < 0) c.scale(-1, 1); shape(c, `M3 -118Q24 ${-124 + w} 50 ${-112 + w}V${-78 + w}Q24 ${-90 + w} 3 -84Z`, dim(COATS[Math.abs(i) % 6]), 5); }
};
const ridge = (c, peaks, base, shade, lit, cap) => { for (const [x, h, w] of peaks) { flat(c, `M${x - w} ${-base}L${x} ${-base - h}L${x + w} ${-base}Z`, shade); flat(c, cap ? `M${x} ${-base - h}L${x + w} ${-base}H${x + w * .12}L${x - w * .1} ${-base - h * .5}L${x + w * .06} ${-base - h * .72}Z` : `M${x} ${-base - h}L${x + w} ${-base}H${x + w * .1}Z`, lit); if (cap) flat(c, `M${x} ${-base - h}L${x + w * .3} ${-base - h * .7}L${x + w * .13} ${-base - h * .76}L${x + w * .02} ${-base - h * .62}L${x - w * .12} ${-base - h * .74}L${x - w * .28} ${-base - h * .72}Z`, cap); } };
const FAR_PEAKS = [[-560, 250, 260], [-300, 330, 250], [-70, 250, 210], [180, 290, 230], [400, 390, 270], [640, 260, 240]], NEAR_PEAKS = [[-480, 120, 300], [-190, 150, 260], [120, 105, 250], [350, 140, 280], [620, 110, 260]];

// Where the rider is on the canvas (y down), and how he is turned
export const raised = h => soft(clamp(Math.min(h.t / BLEND, h.end === null ? 1 : 1 - h.end / BLEND))); // 0 on the snow, 1 up on the edge
export function place(s) {
  if (s.mode === 'ready') return { x: -(WALL + 6), y: -LIP, a: 0 }; // on the edge, waiting for the countdown
  if (s.hang) { const k = raised(s.hang), d = s.hang.side; return { x: d * (WALL + (s.hang.id === 'claws' ? -14 : 10) * k), y: -LIP, a: -d * 90 * (1 - k) }; }
  if (!s.air) { const g = ground(s.p); return { x: g.x, y: -g.y, a: -g.a / RAD }; }
  const a = s.air, t = clamp(a.t / a.T), up = Math.sin(Math.PI * t); return { x: a.side * (WALL - 34 * Math.min(1, up * 1.6)), y: -(LIP + Math.max(0, a.h)), a: -a.side * 90 * (1 - .62 * up) };
}
// How fast the pipe goes by: he stops when he falls, and gets going again
export const pace = s => s.mode === 'run' ? 1 : s.mode === 'fall' ? s.rest < UP ? clamp(1 - s.rest / .7) : clamp((s.rest - UP) / (GO - UP)) : s.mode === 'glide' ? clamp(1 - s.rest / 1.1) : 0;
const both = (q, face) => mix(mirror(q), q, (soft((face + 1) / 2)));
export function poseOf(s, time) { // one place decides how the rider looks, whatever the state
  if (s.mode === 'idle') return idle(time); if (s.mode === 'ready') return mix(idle(time), POSES.ride, .45);
  if (s.mode === 'fall' && s.rest >= UP) return both(mix(POSES.crouch, POSES.ride, clamp((s.rest - UP) / (GO - UP))), s.face);
  if (s.mode === 'fall') { const t = clamp(s.rest / .8), q = both(mix(POSES.tuck, POSES.crash, clamp(s.rest / .35)), s.tumble); q.rot = s.tumble * 360 * soft(t) * (s.by === 'slow' ? 0 : 1); return s.rest < LIE ? q : mix({ ...q, rot: 0 }, both(POSES.crouch, s.face), soft(clamp((s.rest - LIE) / (UP - LIE)))); }
  if (s.mode === 'glide' || s.mode === 'over') return mix(both(POSES.ride, s.face), POSES.cheer, clamp(s.rest / .5));
  if (s.hang) { const h = s.hang, k = raised(h), q = both(mix(POSES.pop, stunt(h.id, 0, h.t), k), h.side); q.rot += Math.sin(h.t * 17) * 13 * Math.max(0, h.t - TIRED + .9) * k; return q; } // he sways before he tips over
  const low = mix(POSES.ride, POSES.crouch, s.bend); if (!s.air) return both(mix(low, POSES.pop, s.rise), s.face);
  const a = s.air, left = a.T - a.t, inAir = clamp(a.t / .14); let q = mix(low, POSES.air, inAir), turn = 0, rot = 0;
  const busy = (o, d) => clamp(Math.min(o.done / d, (o.goal - o.done) / d));
  if (a.spin) { q = mix(q, POSES.spin, busy(a.spin, 60)); turn = a.spin.dir * a.spin.done; } if (a.flip) { q = mix(q, POSES.tuck, busy(a.flip, 70)); rot = (a.flip.dir === 'up' ? 1 : -1) * a.side * a.flip.done; }
  if (a.out) { const o = a.out, r = stunt(o.id, o.done / o.goal, o.done), w = busy(o, .14), whole = o.id === 'mctwist' || o.id === 'cannonball', f = POSES[o.id]; rot += r.rot * a.side * (whole ? 1 : w); turn += (r.turn - f.turn) * a.side; q = mix(q, { ...r, rot: 0, turn: f.turn }, w); }
  if (a.grab) q = mix(q, POSES[a.grab.id], soft(clamp(Math.min(a.grab.t / .12, (GRAB - a.grab.t) / .12)))); else if (left < .22) q = mix(q, POSES.crouch, clamp(1 - left / .22) * .8);
  q = both(q, s.face); q.turn += turn; q.rot += rot; return q;
}
export function holdOf(s) { const g = s.hang || s.air?.grab, h = g && PROPS[g.id]; if (!h || g.t < .06) return undefined; return s.hang || s.face > 0 ? h : { L: { ...h.R, a: -h.R.a } }; }

// The line in the snow behind him
export class Trail { constructor() { this.dots = []; } add(s, depth) { const g = ground(s.p); this.dots.push(s.air || s.hang || s.mode === 'fall' && s.rest < UP ? null : { x: g.x, y: g.y, t: depth }); if (this.dots.length > 420) this.dots.shift(); } }

/* v: { x, y, scale, cx, cy, w, h }: the point x,y (y down, 0 is the floor) ends up at cx,cy on the canvas
   lite: for phones that can't keep up. noOne: only the place. sharp: a picture to keep, so take the time it takes */
export function drawScene(c, s, v, { me = place(s), look, fx, trail, time = 0, depth = 0, joy = 0, ceil = 0, grow = 1, lite = false, noOne = false, sharp = false } = {}) {
  const where = s.where || 'sunny', t = clamp(s.mode === 'idle' || s.mode === 'ready' || s.free ? .06 : s.tick / 3600), C = tone(where, t), wind = C.wind = s.wind || 0, sweep = time;
  c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.translate(v.cx, v.cy); c.scale(v.scale, v.scale); c.translate(-v.x, -v.y); c.lineJoin = c.lineCap = 'round';
  const left = v.x - v.cx / v.scale - 5, right = left + v.w / v.scale + 10, top = v.y - v.cy / v.scale - 5, bottom = top + v.h / v.scale + 10, W = right - left, H = bottom - top;
  const light = () => { c.globalCompositeOperation = 'lighter'; }, plain = () => { c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1; };

  // the sky
  let g = c.createLinearGradient(0, Math.min(top, -VP - 760), 0, -VP); g.addColorStop(0, C.sky); g.addColorStop(.55, blend(C.sky, C.low, .32)); g.addColorStop(1, C.low); c.fillStyle = g; c.fillRect(left, top, W, H);
  if (C.stars || C.aurora) { c.fillStyle = '#eaf0ff'; for (let i = 0; i < 70; i++) { const r = 1 + hash(i + 80) * 1.8; c.globalAlpha = .35 + .6 * Math.abs(Math.sin(sweep * (.6 + hash(i)) + i)); c.fillRect((hash(i) - .5) * 1000, -VP - 60 - hash(i + 300) * 950, r * 1.6, r * 1.6); } c.globalAlpha = 1; }
  if (noOne) { c.save(); c.translate(0, -VP); c.scale(.45, .45); c.translate(0, VP); } // a small picture has little sky, so sun, moon and mountains are brought down into it
  const wide = noOne ? 2.3 : 1;
  if (C.aurora) { light(); for (const [n, col, y, h] of [[0, '#28ffbe', 300, 300], [1, '#3caaff', 430, 330], [2, '#be5aff', 590, 300]]) for (let i = 0; i < 64; i++) { const x = (-512 + i * 16) * wide, w = Math.sin(i * .13 + sweep * .45 + n * 2) * 58 + Math.sin(i * .37 - sweep * .6 + n) * 16, a = .17 + .08 * Math.sin(i * .21 - sweep * .8 + n * 3) + .05 * Math.sin(i * 1.3 + n); c.globalAlpha = clamp(a); c.drawImage(curtain(col), x, -VP - y - h + w, 32 * wide, h); } plain(); }
  const sx = 175 * wide, sy = -VP - 330 + 290 * t; // the sun sinks while the minute runs out
  if (C.sun) { light(); glow(c, sx, sy, 360, 360, t > .5 ? '#ff9a5c' : '#ffd890', .6); g = c.createRadialGradient(sx, sy, 40, sx, sy, 760); g.addColorStop(0, 'rgba(255,240,200,.16)'); g.addColorStop(1, 'rgba(255,240,200,0)'); const n = 11; for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2 + sweep * .035, w = .07 + .05 * Math.sin(i * 2.4), R0 = 900; c.fillStyle = g; c.beginPath(); c.moveTo(sx, sy); c.lineTo(sx + Math.cos(a - w) * R0, sy + Math.sin(a - w) * R0); c.lineTo(sx + Math.cos(a + w) * R0, sy + Math.sin(a + w) * R0); c.fill(); } plain(); oval(c, sx, sy, 46, 46, t > .6 ? '#ffe0a8' : '#fffbe6', 0); }
  if (C.stars) { c.save(); c.translate(150 * wide - 150, noOne ? 130 : 0); glow(c, 150, -VP - 520 + 90 * t, 170, 170, '#8fa2ff', .5); oval(c, 150, -VP - 520 + 90 * t, 42, 42, '#fff3cf', 0); oval(c, 136, -VP - 530 + 90 * t, 9, 9, '#ead9ac', 0); oval(c, 164, -VP - 508 + 90 * t, 6, 6, '#ead9ac', 0); c.restore(); }
  if (where === 'sunny' || where === 'storm') { const heavy = where === 'storm'; for (let i = 0; i < (heavy ? 9 : 4); i++) { const x = ((hash(i + 11) * 1200 + time * (heavy ? 46 * (wind || 1) : 5 + i)) % 1200 + 1200) % 1200 - 600, y = -VP - 180 - hash(i + 31) * 620, w = (heavy ? 190 : 80) + hash(i + 5) * 90; glow(c, x, y, w, w * .34, heavy ? '#161c38' : '#ffffff', heavy ? .75 : .8); glow(c, x + w * .3, y - w * .1, w * .6, w * .26, heavy ? '#5a678f' : '#ffffff', heavy ? .5 : .7); } }
  ridge(c, FAR_PEAKS, VP - 24, C.far, C.lit, C.dark > .6 ? blend(C.lit, '#ffffff', .25) : '#ffffff'); ridge(c, NEAR_PEAKS, VP - 24, C.mid, blend(C.mid, C.lit, .22)); if (noOne) c.restore(); glow(c, 0, -VP, 620, 130, C.low, .8);

  // the snow. Straight strips from here to the point where everything meets
  const quad = (a, b, f) => { c.fillStyle = f; c.beginPath(); c.moveTo(...at(...a, NEAR)); c.lineTo(...at(...b, NEAR)); c.lineTo(...at(...b, FAR)); c.lineTo(...at(...a, FAR)); c.closePath(); c.fill(); };
  for (const d of [-1, 1]) { quad([d * WALL, LIP], [d * 5000, LIP], C.deck); quad([d * WALL, LIP], [d * (WALL + 34), LIP], blend(C.deck, C.amb, .16)); }
  for (let i = 0; i < U.length - 1; i++) { const a = U[i], b = U[i + 1], steep = (Math.abs(a.a) + Math.abs(b.a)) / Math.PI; quad([a.x, a.y], [b.x + .7, b.y], blend(C.floor, a.p + b.p < 0 ? C.wallL : C.wallR, clamp(steep ** .75))); }
  c.fillStyle = blend(C.low, C.floor, .45); c.beginPath(); U.forEach((q, i) => i ? c.lineTo(...at(q.x, q.y, FAR - 1)) : c.moveTo(...at(q.x, q.y, FAR - 1))); c.closePath(); c.fill(); // the far end fades into the light
  c.strokeStyle = blend(C.floor, C.amb, .5); c.lineWidth = 1.6; c.globalAlpha = .17; c.beginPath(); for (const p of steps(-EDGE * .82, EDGE * .82, lite ? 14 : 30)) { const q = ground(p); c.moveTo(...at(q.x, q.y, NEAR)); c.lineTo(...at(q.x, q.y, 1700)); } c.stroke(); c.globalAlpha = 1; // the tracks of the groomer
  for (let i = 0; i < 16; i++) { const z = NEAR + (((i * 230 + depth) % 3680) + 3680) % 3680; if (z > 2600) continue; c.strokeStyle = `rgba(50,60,160,${.1 * clamp(1.2 - z / 2200)})`; c.lineWidth = 5 * k(z); c.beginPath(); U.forEach((q, j) => j ? c.lineTo(...at(q.x, q.y, z)) : c.moveTo(...at(q.x, q.y, z))); c.stroke(); }

  // light and shade on the snow
  const GAPL = 360, lamps = []; if (C.lamps) for (let i = Math.floor((-200 - depth) / GAPL), n = 0; n < 9; i++, n++) { const z = i * GAPL + depth, side = i % 2 ? 1 : -1, col = C.lamps[((i % C.lamps.length) + C.lamps.length) % C.lamps.length]; lamps.push({ i, z, side, col, p: -side * 120 + Math.sin(sweep * (C.under ? .5 : .95) + i * 1.9) * (C.posts ? 170 : 210) }); }
  const lit = z => C.dark ? clamp(1 - C.dark + lamps.reduce((m, l) => Math.max(m, Math.exp(-(((l.z - z) / 150) ** 2))), 0) * C.dark) : 1;
  if (C.sun) for (let i = Math.floor((-200 - depth) / 430), n = 0; n < 7; i++, n++) { const z = i * 430 + depth; pool(c, 190 + hash(i) * 150, z, 210, 52, '#3b46c4', .22 + .1 * t, lite ? 3 : 8); pool(c, -200 - hash(i + 9) * 60, z + 210, 170, 130, '#fff3cf', .34, lite ? 3 : 8); }
  light(); for (const l of lamps) if (l.z > NEAR && l.z < FAR) { pool(c, l.p, l.z, C.under ? 130 : 165, C.under ? 95 : 130, l.col, C.under ? .42 : where === 'night' ? .85 : .3, lite ? 5 : l.z < 700 ? 18 : 6); } plain();
  if (where === 'ice') { c.strokeStyle = '#ffffff'; for (let i = Math.floor((-200 - depth) / 170), n = 0; n < 12; i++, n++) { const z = i * 170 + depth; if (z < NEAR) continue; c.globalAlpha = .5 * clamp(1.1 - z / 1800); c.lineWidth = 2.6 * k(z); c.beginPath(); let p = (hash(i) - .5) * 520, q = z; for (let j = 0; j < 5; j++) { const o = ground(clamp(p, -EDGE, EDGE)); j ? c.lineTo(...at(o.x, o.y, q)) : c.moveTo(...at(o.x, o.y, q)); p += (hash(i * 7 + j) - .5) * 110; q += 26 + hash(i + j) * 30; } c.stroke(); } c.globalAlpha = 1; light(); const z = ((sweep * 900) % 5200) - 300; if (z < 2600) pool(c, 0, z, EDGE, 70, '#ffffff', .4, 3); plain(); }
  if (trail) { c.lineCap = 'butt'; let last = null; const w = where === 'night' || where === 'ice'; for (const d of trail.dots) { if (d) { const z = depth - d.t, q = at(d.x, d.y, z); if (last && z < FAR) { c.strokeStyle = `rgba(${C.trail},${(w ? .6 : .36) * clamp(1.1 - z / 2400)})`; c.lineWidth = 11 * k(z); c.beginPath(); c.moveTo(...last); c.lineTo(...q); c.stroke(); } last = q; } else last = null; } c.lineCap = 'round'; }
  for (const d of [-1, 1]) { const a = at(d * WALL, LIP, NEAR), b = at(d * WALL, LIP, FAR); c.fillStyle = C.edge; c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.lineTo(b[0], b[1] + .8); c.lineTo(a[0], a[1] + 15); c.closePath(); c.fill(); }
  if (C.dark > .3) { light(); for (let i = 0; i < 18; i++) { const z = NEAR + (((i * 180 + depth) % 3240) + 3240) % 3240; if (z > 2600) continue; for (const d of [-1, 1]) { const [X, Y] = at(d * WALL, LIP, z), m = k(z), hot = .55 + .45 * Math.sin(sweep * 6 - i * .9); glow(c, X, Y, 46 * m, 46 * m, C.under ? '#5cf4ff' : C.edge, .35 + .5 * hot); } } plain(); }

  // people, trees, flags and floodlights along the edges, the farthest first
  const GAP = 95, first = Math.floor((NEAR + 90 - depth) / GAP), row = []; for (let i = first; i < first + (lite ? 22 : 34); i++) { const z = i * GAP + depth; if (z > NEAR + 60 && z < FAR) row.push([z, i]); }
  visit(s.town || 0, sharp ? 999 : lite ? 1 : 2); const mind = buzz(s, joy), folk = (n, x, z) => { if (s.free && (Math.imul(n + 7, 0x9e3779b1) >>> 8) % 26) return; /* nobody gathers to watch someone learn, only a few who happen to pass */ const [X, Y] = at(x, LIP, z); if (X < left - 60 || X > right + 60) return; if (s.hang && z < 110 && Math.sign(x) === s.hang.side) { c.globalAlpha = 1 - raised(s.hang); if (c.globalAlpha < .03) { c.globalAlpha = 1; return; } } const l = lit(z), step = C.dark > .3 ? Math.round(l * 3) / 3 : 1, h = hash(n + 21); fan(c, n, X, Y, k(z) * 1.3, { b: mind, h, time, to: me, tint: where + step, dim: col => blend(C.amb, col, .22 + .78 * step) }); if (s.hang) c.globalAlpha = 1; // those in front make room
    if (joy > 0 && hash(n + Math.floor(time * 7)) > .94) { light(); glow(c, X, Y - 70 * k(z), 60 * k(z), 60 * k(z), '#ffffff', 1); plain(); } };
  const things = f => { for (let r = row.length - 1; r >= 0; r--) { const [z, i] = row[r]; if (!f(z)) continue; const l = C.dark > .3 ? Math.round(lit(z) * 6) / 6 : 1, dim = col => blend(C.amb, col, .22 + .78 * l); for (const d of [-1, 1]) { const n = i * 2 + (d > 0 ? 1 : 0), h = hash(n), fade = clamp((FAR - z) / 700), one = (id, x) => { const [X, Y] = at(x, LIP, z), m = k(z); if (X * d - 60 * m > Math.max(Math.abs(left), Math.abs(right))) return; put(c, X, Y, m, 0, () => THINGS[id](c, n, C, time, joy, dim)); }; c.globalAlpha = fade;
    if (h < .34) one('tree', d * (WALL + 175 + hash(n + 7) * 150)); else if (h > (wind ? .78 : .92)) one('flag', d * (WALL + 40)); if (h < .9) { const crowd = z > 1500 || hash(n + 3) < .35 ? 1 : 2; for (let q = crowd - 1; q >= 0; q--) folk(n * 5 + q, d * (WALL + 44 + q * 52 + hash(n + q * 3) * 18), z + (q % 2) * 26); } } } c.globalAlpha = 1; };
  const posts = f => { if (!C.posts) return; for (const l of [...lamps].reverse()) { if (!f(l.z) || l.z < NEAR + 40 || l.z > FAR) continue; const m = k(l.z), [X, Y] = at(l.side * (WALL + 128), LIP, l.z), [hx, hy] = at(l.side * (WALL + 96), LIP + 268, l.z), o = ground(l.p), [px, py] = at(o.x, o.y, l.z); line(c, `M${X} ${Y}L${X} ${hy}L${hx} ${hy}`, INK, 15 * m); line(c, `M${X} ${Y}L${X} ${hy}L${hx} ${hy}`, blend(C.amb, '#c9d2f4', .6), 7 * m); light(); beam(c, hx, hy, px, py, 105 * m, l.col, where === 'night' ? .5 : .4); glow(c, hx, hy, 78 * m, 78 * m, l.col, 1); glow(c, hx, hy, 26 * m, 26 * m, '#ffffff', 1); plain(); } };
  things(z => z >= 620); posts(z => z >= 620); things(z => z >= 0 && z < 620); posts(z => z >= 0 && z < 620);
  glow(c, 0, -VP + 14, 330, 120, C.low, C.dark > .6 ? .45 : .7); // the air between us and the far end

  // powder that blows off the edges and over the snow
  const drift = (from, to, n, big) => { const dir = wind || 1, col = C.dark > .6 ? '#8f9cf0' : '#ffffff'; for (let i = 0; i < n; i++) { const z = NEAR + 60 + (((hash(i + 500) * 1500 + depth) % 1500) + 1500) % 1500; if (z < from || z >= to) continue; const u = (time * (.22 + hash(i + 77) * .2) * (wind ? 1.9 : 1) + hash(i)) % 1, m = k(z), over = i % 3, x = over ? dir * (-WALL - 40 + u * 330) : dir * (-300 + u * 700), y = over ? LIP + 12 + Math.sin(u * 3 + i) * 26 - u * u * 60 : ground(clamp(x, -WALL, WALL)).y + 10, [X, Y] = at(x, y, z); glow(c, X, Y, (over ? 95 : 150) * m * (.5 + u) * big, (over ? 34 : 20) * m * (.6 + u) * big, col, (C.dark > .6 ? .2 : .5) * Math.sin(u * Math.PI)); } };
  const flakes = lite ? .5 : 1; drift(0, FAR, Math.round((where === 'storm' ? 34 : 18) * flakes), 1);

  // the right moment: the edge he is on his way to lights up when it is time to let go
  if (s.free && s.mode === 'run' && !s.air && !s.hang) { // where to let go. Only in the tutorial: after that the red edge is enough
    const e = toEdge(s), side = Math.sign(s.v); if (e < .42 && reaches(s)) { const now = e < FLIP_WINDOW * s.pipe.win, r = now ? 20 : 12 + e * 40; if (now) { light(); glow(c, side * WALL, -LIP, 110, 110, '#ffe14d', .9); plain(); } c.globalAlpha = now ? 1 : clamp((.42 - e) * 5); oval(c, side * (WALL + 2), -LIP, r, r, now ? '#ffe14d' : '#ffffff', 5); c.globalAlpha = 1; } }
  if (!noOne) {
    // two spotlights never let go of him, so he is always the brightest thing here
    const wx = me.x + Math.sin(me.a * RAD) * 60, wy = me.y - Math.cos(me.a * RAD) * 60, on = s.mode !== 'ready';
    if (C.dark > .3) { light(); pool(c, on ? s.p : -EDGE + 30, 0, 120, 90, '#cfe0ff', where === 'night' ? .7 : .32, lite ? 5 : 11); for (const d of [-1, 1]) beam(c, d * 420, Math.min(top, -1150), wx, wy + 30, 85, '#dfe9ff', where === 'night' ? .3 : .2); glow(c, wx, wy, 150 * grow, 150 * grow, where === 'night' ? '#8fb4ff' : '#cfe4ff', .5); plain(); }
    else { light(); glow(c, wx, wy, 130 * grow, 130 * grow, '#fff0c8', .28); plain(); }
    const g0 = ground(s.p); if (!s.air && !s.hang && on) put(c, g0.x, -g0.y, 1, -g0.a / RAD, () => { const flat0 = clamp(1.25 - Math.abs(s.p) / (FLAT * 1.7)); if (where === 'ice' && !lite && flat0 > 0) { c.save(); c.globalAlpha = .16 * flat0; c.scale(1, -1); draw(c, poseOf(s, time), 0, -8, STAND * grow, { look, hold: holdOf(s) }); c.restore(); } oval(c, 0, 1, 50 * grow, 7 * grow, 'rgba(30,24,100,.34)', 0); });
    let hands; c.save(); c.translate(me.x, me.y); c.rotate(me.a * RAD); if (s.mode === 'fall' && s.rest < .6 && s.by !== 'slow') c.translate(0, -Math.sin(s.rest / .6 * Math.PI) * 40); hands = draw(c, poseOf(s, time), 0, 0, STAND * grow, { look, hold: holdOf(s) }); c.restore();
    if (s.by && s.rest > .6 && s.rest < UP) for (let i = 0; i < 3; i++) { const a = time * 4 + i * 2.1; put(c, me.x + hands.head[0] + Math.cos(a) * 30 * grow, me.y + hands.head[1] - 34 * grow + Math.sin(a) * 8, .8 * grow, a * 40, () => shape(c, 'M0 -9L2.600 -3L9 -2.600L4 1.600L5.600 8L0 4.400L-5.600 8L-4 1.600L-9 -2.600L-2.600 -3Z', '#ffe14d', 4)); }
  }
  things(z => z < 0); posts(z => z < 0); drift(NEAR, 0, 10, 1.25);

  // the snow in the air. Real places in the room, so that it flies past near and far
  const N = Math.round(260 * C.snow * flakes), gust = wind * 520, buckets = [[], [], []];
  for (let i = 0; i < N; i++) { const z = NEAR + 20 + (((hash(i) * 1300 + depth * .55) % 1300) + 1300) % 1300, sp = .6 + hash(i + 9) * .8, x = (((hash(i + 200) * 1500 + (gust + 34) * time * sp) % 1500) + 1500) % 1500 - 750 + Math.sin(time * 1.4 + i) * 22, y = 1250 - (((hash(i + 400) * 1500 + time * (wind ? 300 : 105) * sp) % 1500) + 1500) % 1500, [X, Y] = at(x, y, z); if (X < left - 30 || X > right + 30 || Y < top - 20 || Y > bottom + 20) continue; buckets[z < 0 ? 2 : z < 420 ? 1 : 0].push(X, Y, k(z), sp); }
  c.strokeStyle = c.fillStyle = C.sun ? '#fffbe8' : '#ffffff'; buckets.forEach((b, n) => { c.globalAlpha = [.5, .8, .9][n]; c.lineWidth = [2.2, 3.6, 7][n]; c.beginPath(); for (let i = 0; i < b.length; i += 4) { const X = b[i], Y = b[i + 1], q = b[i + 2] * b[i + 3]; c.moveTo(X, Y); c.lineTo(X - (wind ? wind * 46 * q : 1.2), Y - (wind ? 20 * q : 3 * q)); } c.stroke(); }); c.globalAlpha = 1;
  if (where === 'storm') { const f = (time % 11) - 9.2; if (f > 0 && f < .5) { c.globalAlpha = .2 * (1 - f / .5); c.fillStyle = '#e6ecff'; c.fillRect(left, top, W, H); c.globalAlpha = 1; } }
  if (!noOne) { g = c.createRadialGradient(v.x, top + H * .52, H * .34, v.x, top + H * .52, H * .78); g.addColorStop(0, 'rgba(10,6,50,0)'); g.addColorStop(1, `rgba(10,6,50,${C.dark > .3 ? .6 : .28})`); c.fillStyle = g; c.fillRect(left, top, W, H); }
  if (fx) fx.draw(c, ceil + top, left, W);
  c.restore();
}

export class Effects { // snow that flies, fireworks, and words in the air. Decoration only, so chance is allowed here
  constructor() { this.bits = []; this.text = null; this.shake = 0; }
  puff(x, y, n, up = 160, col = '#ffffff', side = 0) { for (let i = 0; i < n; i++) { const soft = i % 3 === 0; this.bits.push({ x, y, vx: (Math.random() - .5) * 260 + side, vy: -Math.random() * up, r: soft ? 16 + Math.random() * 26 : 2.5 + Math.random() * 5, t: .5 + Math.random() * .5, col, soft, g: soft ? 120 : 500 }); } if (this.bits.length > 420) this.bits.splice(0, 120); }
  firework(x, y) { const col = ['#ffd35c', '#ff3fb4', '#2fd4ff', '#8dff8a'][Math.floor(Math.random() * 4)]; for (let i = 0; i < 34; i++) { const a = i / 34 * Math.PI * 2, q = 190 + Math.random() * 130; this.bits.push({ x, y, vx: Math.cos(a) * q, vy: Math.sin(a) * q, r: 9, t: .9 + Math.random() * .5, col, fire: true, g: 170 }); } }
  say(a, b = '', col = '#fff', stay = 1.5) { this.text = { a, b, col, t: 1.5 - stay, from: 1.5 - stay }; }
  // Big letters with an outline are slow to draw, so they are written once
  write({ a, b, col }, W, scale) { const canvas = this.canvas ||= document.createElement('canvas'), c = canvas.getContext('2d'); canvas.width = Math.ceil(W * scale); canvas.height = Math.ceil(110 * scale); c.scale(scale, scale); c.lineJoin = 'round'; words(c, a, W / 2, 50, 42, col, W - 40); if (b) words(c, b, W / 2, 90, 32, '#fff', W - 40); return canvas; }
  step(dt) { this.shake = Math.max(0, this.shake - dt * 3); for (const b of this.bits) { b.t -= dt; b.vy += b.g * dt; if (b.soft || b.fire) { b.vx *= 1 - dt * 2.4; b.vy *= 1 - dt * 2.4; } b.x += b.vx * dt; b.y += b.vy * dt; if (b.soft) b.r += dt * 40; } this.bits = this.bits.filter(b => b.t > 0); if (this.text && (this.text.t += dt) > 1.5) this.text = null; }
  draw(c, y, left, W) {
    c.globalCompositeOperation = 'lighter'; for (const b of this.bits) if (b.fire) glow(c, b.x, b.y, b.r * 2.4, b.r * 2.4, b.col, clamp(b.t * 1.6)); c.globalCompositeOperation = 'source-over'; // all the light at once: to change back and forth is slow
    for (const b of this.bits) { if (b.fire) continue; if (b.soft) glow(c, b.x, b.y, b.r, b.r, b.col, clamp(b.t * 1.5) * .75); else { c.globalAlpha = clamp(b.t * 3); c.fillStyle = b.col; c.beginPath(); c.arc(b.x, b.y, b.r, 0, 7); c.fill(); } } c.globalAlpha = 1; const q = this.text; if (q) { c.globalAlpha = clamp((1.5 - q.t) * 5); const pop = q.t - q.from < .15 ? .7 + (q.t - q.from) * 2 : 1, x = left + W / 2; q.sign ||= this.write(q, W, c.getTransform().a); put(c, x, y + 46, pop, 0, () => c.drawImage(q.sign, -W / 2, -50, W, 110)); c.globalAlpha = 1; } }
}
