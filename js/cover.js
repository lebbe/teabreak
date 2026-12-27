// The title screen: we lie in the bottom of the pipe and look up it. One rider at a time drops in from the left wall, takes one big jump and rides past us, and the line he rides stays behind him for a while.
// Meanwhile a day goes by: low sun, dusk, night with a moon, and a blue morning with snow. Like a printed poster: flat tones, silhouettes, one strong colour.
// Everything is a real place in the room (x across, y up, z towards the mountain), and only a function of time.
import { INK } from './art.js';
import { ground, EDGE, LIP, WALL } from './sim.js';

const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), soft = t => t * t * (3 - 2 * t), RAD = Math.PI / 180, mod = (a, n) => ((a % n) + n) % n;
const hash = i => { let h = Math.imul(i ^ 0x5bd1e995, 0x27d4eb2d); h ^= h >>> 15; return (Math.imul(h, 0x85ebca6b) >>> 0) / 4294967296; };

// ---- the ride. z is measured in focal lengths, so that a thing at z is 1 / z times its own size ----
export const EVERY = 5.8, FLY = 1.95, SNOW = 1.3, LAST = 1.43, STEP = 1.57, TURNS = 3, GONE = .4; // a new rider every EVERY seconds. LAST: how far away the big jump is, STEP: how far he comes for each jump
const LONG = 500, BEAT = FLY + SNOW, PACE = STEP / BEAT, START = LAST + STEP * TURNS, STAYS = 3.8;
export const RIDE = (START - GONE) / PACE, TALL = 88;
export const HERO = (TURNS - 1) * BEAT + SNOW + FLY / 2, OPEN = HERO - .7; // when he is at the top of the big jump
/* Rider n, t seconds after he came into sight: { side, air: 0..1 or null, p, h, x, y, z }. side: the wall he is on his way to, or in the air above */
export function path(n, t) {
  const z = START - t * PACE, b = t / BEAT, i = Math.floor(b), s = (b - i) * BEAT, side = i % 2 ? -1 : 1, top = i === TURNS - 1 ? 142 : 100 + 26 * hash(n * 9 + i);
  if (s < SNOW) { const u = s / SNOW, e = 4 * top / FLY * SNOW / (2 * EDGE), g = e * u + (3 - 3 * e) * u * u + (2 * e - 2) * u ** 3, p = side * EDGE * (2 * g - 1), q = ground(p); return { side, air: null, p, h: 0, x: q.x, y: q.y, z, i }; }
  const u = (s - SNOW) / FLY, h = 4 * top * u * (1 - u); return { side, air: u, p: side * (EDGE + h), h, x: side * (WALL - 22 * Math.sin(Math.PI * u)), y: LIP + h, z, i };
}
export const IN = (TURNS - 1) * BEAT - .35; // he is not seen before he comes over the left lip for the big jump: far away he would only be a speck
export const riders = time => { const out = []; for (let n = Math.floor((time + OPEN) / EVERY), k = 0; k < 3; k++, n--) { const t = time + OPEN - n * EVERY; if (t >= IN && t < RIDE + STAYS) out.push({ n, t }); } return out; }; // when the game opens, somebody is just leaving the lip

// ---- the riders: slim, without faces, and nobody in particular. A skeleton in the room, seen as a silhouette ----
// x runs along the board towards the nose, y up from the board, z out over the toes. One is as tall as 100. hip, neck and the two hands (front, back)
const POSE = {
  ride: [[-2, 33, -9], [5, 57, 7], [33, 52, 16], [-25, 47, 9]], low: [[-5, 25, -11], [7, 47, 5], [37, 46, 10], [-29, 53, -4]], pop: [[0, 45, -3], [2, 73, 4], [27, 90, 8], [-29, 78, 2]],
  indy: [[2, 21, -15], [-3, 43, 6], [27, 68, -4], [-5, 3, 6]], method: [[2, 24, 11], [-4, 49, 19], [12, 4, -6], [-31, 71, 24]], nose: [[5, 21, -12], [14, 43, 4], [38, 5, 3], [-16, 66, -10]], tail: [[-4, 22, -11], [-14, 43, 3], [15, 64, -6], [-38, 6, 2]], spin: [[0, 30, -8], [0, 55, 4], [15, 41, 17], [-13, 43, 16]]
};
const TRICKS = [['method', 0, 0, 34], ['spin', 720, 0, 10], ['tail', 0, 0, 24], ['indy', 360, 0, 18], ['nose', 0, 0, 22], ['indy', 0, -360, 12]]; // the grab, the extra turns, somersaults, and how much of the bottom of the board we see
const blend = (a, b, t) => a.map((v, i) => v.map((q, j) => q + (b[i][j] - q) * t));
export function pose(n, t, r) { // { j: joints, yaw, tip, a }: turned round himself, tipped towards us, and turned in the picture
  const half = 180 * mod(r.i, 2), wall = -ground(r.p).a / RAD;
  if (r.air === null) { const u = mod(t, BEAT) / SNOW, a = blend(POSE.ride, POSE.low, Math.sin(Math.PI * clamp(u * 1.15)) * .8); return { j: blend(a, POSE.pop, soft(clamp((u - .82) / .18)) * .75), yaw: half - r.side * 48 * Math.sin(Math.PI * u), tip: 10 * Math.sin(Math.PI * u), a: wall }; }
  const u = r.air, big = TURNS - 1 === r.i, [id, spin, flip, tip] = TRICKS[mod(big ? n : n * 2 + r.i, TRICKS.length)], on = soft(clamp(Math.min((u - .1) / .2, (.9 - u) / .2))), up = Math.sin(Math.PI * u);
  const j = blend(blend(blend(POSE.ride, POSE.pop, .75), POSE.ride, soft(clamp(u * 5))), POSE[id], on); // out of the wall with the nose up, back into it with the nose down: half a turn at least
  return { j, yaw: half + (spin ? (spin + 180) * soft(clamp((u - .05) / .9)) : 26 * soft(clamp(u / .4)) + 154 * soft(clamp((u - .58) / .38))), tip: tip * on, a: -r.side * 90 * (1 - .74 * up) + r.side * flip * soft(clamp((u - .1) / .8)) };
}

// ---- the day. Each hour has the same colours in the same order, and they flow into each other ----
export const DAY = 96; const HOLD = .35;
const HOURS = [ // low sun, sunset, the last light, night, blue morning, first light
  { sky: ['#ffe9b8', '#ffd09a', '#f9b08f', '#b79bc9', '#7d93d8', '#5a83d6'], disc: '#fffdf0', far: ['#7f8fd0', '#ffe3cf'], near: ['#4c59ae'], lit: ['#fff6e6', '#ffe4c6'], shade: ['#c6d0f8', '#a9b7f2', '#8b9ae6', '#7181d6', '#5a69c4', '#4a57b0'], rim: '#fff3d0', line: '#ff4060', sil: INK, haze: '#ffe2c0', dark: 0, snow: .3 },
  { sky: ['#ffc37a', '#ff8f6b', '#ee5f78', '#b64a8e', '#7a3f95', '#543a8f'], disc: '#fff0c4', far: ['#5b3b8c', '#ff9d85'], near: ['#3b2a72'], lit: ['#ffd9bd', '#ffb79c'], shade: ['#c3a6e6', '#a486d8', '#866bc8', '#6c55b4', '#54429e', '#43348a'], rim: '#ffd6a0', line: '#ffe14d', sil: INK, haze: '#ff9d7c', dark: .2, snow: .3 },
  { sky: ['#f59ac0', '#cf78c4', '#9f60bd', '#7c57b6', '#644ca8', '#56439c'], disc: '#fff3d6', far: ['#3b2f82', '#c07fd2'], near: ['#2a2266'], lit: ['#dcbcf4', '#bf9be6'], shade: ['#aaa0ec', '#8d80dc', '#7166c8', '#5a50b2', '#463e9a', '#383184'], rim: '#ffd0ee', line: '#ffb84d', sil: INK, haze: '#e58cc4', dark: .55, snow: .3 },
  { sky: ['#6f7fe0', '#5b69d0', '#4d59bc', '#444fac', '#3d479f', '#363f92'], disc: '#fff6d8', far: ['#232a72', '#7f8fe6'], near: ['#181c58'], lit: ['#b3c0ff', '#96a5f4'], shade: ['#909eee', '#7583dc', '#5c69c6', '#4752ae', '#374095', '#2b327f'], rim: '#dfe8ff', line: '#ff5fc0', sil: '#120b2c', haze: '#6f7fe0', dark: 1, snow: .3 },
  { sky: ['#c4f4ec', '#93dfe2', '#66bfd8', '#4a9aca', '#3a78b6', '#32609f'], disc: '#ffffff', far: ['#2f6aa6', '#c2f2f2'], near: ['#1f4c84'], lit: ['#e6fbff', '#c4eefa'], shade: ['#b4e0f6', '#93c8ee', '#72ade2', '#5792d2', '#4379be', '#3563a8'], rim: '#ffffff', line: '#ff4f6d', sil: INK, haze: '#c4f4ec', dark: .1, snow: 1 },
  { sky: ['#fff2dc', '#ffdccb', '#f3c2cc', '#b9b4dc', '#86a6de', '#6192d6'], disc: '#fffdf4', far: ['#6f8fd2', '#ffe6dc'], near: ['#4163ae'], lit: ['#fff4ee', '#ffe0d6'], shade: ['#c4dafa', '#a6c2f4', '#87a7e8', '#6b8dda', '#5474c8', '#435fb4'], rim: '#fff6e4', line: '#ff4a64', sil: INK, haze: '#ffe4d6', dark: 0, snow: .55 }
];
const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), HR = HOURS.map(H => Object.fromEntries(Object.entries(H).map(([k, v]) => [k, typeof v === 'number' ? v : Array.isArray(v) ? v.map(rgb) : rgb(v)])));
const flow = (a, b, t) => typeof a === 'number' ? a + (b - a) * t : Array.isArray(a[0]) ? a.map((v, i) => flow(v, b[i], t)) : `rgb(${a.map((v, i) => Math.round(v + (b[i] - v) * t))})`;
export const hour = time => { const u = mod(time / DAY, 1) * 6, i = Math.floor(u); return [i, (i + 1) % 6, soft(clamp((u - i - HOLD) / (1 - HOLD)))]; };
export function light(time) { const [a, b, t] = hour(time), o = {}; for (const k in HR[0]) o[k] = flow(HR[a][k], HR[b][k], t); return o; }
const between = (a, b, t) => { const p = a.match(/\d+/g), q = b.match(/\d+/g); return `rgb(${p.map((v, i) => Math.round(+v + (q[i] - v) * t))})`; }; // two colours that are already flowing

// ---- where we stand. The point where all lines meet is low and to the left, and the right wall rises over us ----
export function layout({ w, h, d = 1, top = 0, bottom = 0 }) { const room = h - top - bottom, u = Math.min(w / 350, room / 400), x = w * .35, y = h - bottom - room * .25; return { u, x, y, room }; }
const EYE = { x: 62, y: 44 };

const LEG = 25, ARM = 17.5;
const joint = (a, b, l, w) => { const d = b.map((v, i) => v - a[i]), D = Math.hypot(...d) || 1, k = Math.min(1, l * 1.98 / D), e = d.map((v, i) => a[i] + v * k), m = Math.sqrt(Math.max(0, l * l - (D * k / 2) ** 2)), q = w[0] * d[0] / D + w[1] * d[1] / D + w[2] * d[2] / D, o = w.map((v, i) => v - q * d[i] / D), O = Math.hypot(...o) || 1; return [a.map((v, i) => (v + e[i]) / 2 + o[i] / O * m), e]; }; // two bones, and the way the knee or the elbow points
function rider(c, q, x, y, size, C, d) {
  const k = size / 100, cy = Math.cos(q.yaw * RAD), sy = Math.sin(q.yaw * RAD), ct = Math.cos(q.tip * RAD), st = Math.sin(q.tip * RAD), ca = Math.cos(q.a * RAD), sa = Math.sin(q.a * RAD);
  const at = ([X, Y, Z]) => { const u = X * cy + Z * sy, v = Z * cy - X * sy, t = Y * ct + v * st; return [(u * ca + t * sa) * k, (u * sa - t * ca) * k]; };
  const [hip, neck, front, back] = q.j, limbs = [], dir = neck.map((v, i) => v - hip[i]), D = Math.hypot(...dir), up = dir.map(v => v / D);
  for (const s of [1, -1]) { const foot = [s * 17, 7, 0], [knee] = joint([hip[0] + s * 5, hip[1], hip[2]], foot, LEG, [s * .32, .3, 1]); limbs.push([11.8, [hip[0] + s * 4, hip[1], hip[2]], knee], [9.4, knee, foot], [9, [s * 17, 4.5, -3], [s * 17, 4.5, 6]]); const sh = [neck[0] + s * 8.5, neck[1] - 3, neck[2]], [elbow, hand] = joint(sh, s > 0 ? front : back, ARM, [s * .3, -.6, -.7]); limbs.push([8.6, sh, elbow], [7, elbow, hand], [7.6, hand, hand]); }
  limbs.push([16.5, hip.map((v, i) => v + up[i] * 2), neck.map((v, i) => v - up[i] * 6)], [14, [neck[0] - 6, neck[1] - 4, neck[2]], [neck[0] + 6, neck[1] - 4, neck[2]]], [7, neck, neck.map((v, i) => v + up[i] * 8)], [14.5, neck.map((v, i) => v + up[i] * 11), neck.map((v, i) => v + up[i] * 13.5)]);
  const deck = []; for (let i = 0; i < 28; i++) { const w = i / 28 * Math.PI * 2, X = Math.cos(w), Z = Math.sin(w), l = Math.sign(X) * Math.abs(X) ** .62 * 45; deck.push(at([l, 1.5 + Math.max(0, Math.abs(l) - 31) ** 1.5 * .1, Math.sign(Z) * Math.abs(Z) ** .7 * 7.5])); }
  const print = (X, Y, col) => { c.save(); c.translate(X, Y); c.fillStyle = c.strokeStyle = col; c.beginPath(); deck.forEach((p, i) => i ? c.lineTo(...p) : c.moveTo(...p)); c.closePath(); c.lineWidth = 2.6 * k; c.stroke(); c.fill(); for (const [w, a, b] of limbs) { const p = at(a), e = at(b); c.lineWidth = w * k; c.beginPath(); c.moveTo(...p); c.lineTo(e[0] + .01, e[1]); c.stroke(); } c.restore(); };
  const e = Math.max(.5 * d, size * .018); print(x + e * .7, y - e, C.rim); print(x, y, C.sil); // the light from behind draws a thin edge
}
const FIRS = Array.from({ length: 120 }, (_, i) => [-330 + i * 6.3 + hash(i + 3) * 4, 11 + 19 * hash(i + 60) ** 2]); // the forest under the mountain
const PEAKS = [ // x, y in units from the point where the lines meet: the outline, what the sun shines on, and the shade behind each spur
  ['far', [-330, 0, -330, 95, -262, 150, -226, 128, -150, 236, -128, 214, -72, 292, -40, 246, -18, 256, 34, 176, 62, 186, 128, 100, 420, 60, 420, 0],
    [[-72, 292, -40, 246, -18, 256, 34, 176, 62, 186, 128, 100, 420, 60, 420, 0, -34, 0, -62, 58, -44, 104, -80, 150, -60, 206, -86, 240], [-150, 236, -128, 214, -110, 150, -124, 92, -96, 0, -178, 0, -158, 66, -178, 118, -154, 172], [-262, 150, -226, 128, -204, 70, -214, 0, -276, 0, -252, 56, -272, 98]],
    [[-40, 246, -18, 256, -23, 222, -7, 184, -16, 122, -33, 178, -31, 214], [34, 176, 62, 186, 57, 156, 74, 116, 63, 58, 47, 112, 45, 148]]]
];

export function cover(c, { w, h, d = 1, time = 0, lite = false, top = 0, bottom = 0 } = {}) {
  const C = light(time), L = layout({ w, h, d, top, bottom }), u = L.u, sway = Math.sin(time * .19) * 9, ex = EYE.x + sway, ey = EYE.y + Math.sin(time * .13 + 1) * 4;
  const at = (x, y, z) => [L.x + (x - ex) * u / z, L.y - (y - ey) * u / z], poly = pts => { c.beginPath(); for (let i = 0; i < pts.length; i++) i ? c.lineTo(pts[i][0], pts[i][1]) : c.moveTo(pts[i][0], pts[i][1]); c.closePath(); };
  c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; c.lineJoin = c.lineCap = 'round';

  // the sky: rings of flat colour round the sun, or round the moon
  const day = mod(time / DAY, 1) * 6, sunUp = day < 3 ? 1 - clamp((day - .4) / 2) : clamp((day - 4.7) / 1.3), moonUp = clamp(Math.min((day - 2.45) / .6, (4.75 - day) / .8)); // the sun is down before the moon comes
  const sx = L.x + 110 * u - sway * .1 * u, rise = v => L.y - (16 + 184 * soft(v)) * u, cy = Math.min(rise(Math.max(sunUp, moonUp)), L.y - 90 * u), R = Math.hypot(w, h) * .74;
  c.fillStyle = C.sky[5]; c.fillRect(0, 0, w, h); for (let i = 4; i >= 0; i--) { c.fillStyle = C.sky[i]; c.beginPath(); c.arc(sx, cy, R * [.15, .27, .42, .6, .81][i], 0, 7); c.fill(); }
  if (C.dark > .3) { c.fillStyle = '#eaf0ff'; for (let i = 0; i < 60; i++) { c.globalAlpha = (C.dark - .3) / .7 * (.35 + .55 * hash(i + 40)); const r = (.8 + hash(i + 80) * 1.2) * d; c.fillRect(hash(i) * w, hash(i + 300) * L.y * .9, r, r); } c.globalAlpha = 1; }
  c.fillStyle = C.disc; for (const v of [sunUp, moonUp]) if (v > 0) { c.beginPath(); c.arc(sx, rise(v), 47 * u, 0, 7); c.fill(); }

  // the mountains, and the slope the pipe comes down from
  for (const [id, line, lit, dim] of PEAKS) { const m = (id === 'far' ? .92 : .9) * u, off = -sway * (id === 'far' ? .15 : .3) * u, pts = a => { const o = []; for (let i = 0; i < a.length; i += 2) o.push([L.x + off + a[i] * m * 1.02, L.y - a[i + 1] * m]); return o; }, o = pts(line); o[0][0] = o[1][0] = Math.min(-9, o[0][0]); o[o.length - 1][0] = o[o.length - 2][0] = Math.max(w + 9, o[o.length - 1][0]); c.fillStyle = C[id][0]; poly(o); c.fill(); c.fillStyle = C[id][1]; for (const a of lit) { poly(pts(a)); c.fill(); } c.fillStyle = C[id][0]; for (const a of dim) { poly(pts(a)); c.fill(); } }

  c.fillStyle = C.near[0]; c.beginPath(); c.moveTo(-9, L.y); for (const [x, y] of FIRS) { const X = L.x + (x - sway * .3) * u, Y = L.y - (17 + 7 * Math.sin(x * .017 + 1)) * u; c.lineTo(X - 5.5 * u, Y); c.lineTo(X, Y - y * u); c.lineTo(X + 5.5 * u, Y); } c.lineTo(w + 9, L.y); c.lineTo(w + 9, L.y + 20 * u); c.lineTo(-9, L.y + 20 * u); c.fill();

  // the pipe: flat strips that all run to the same point. The sun stands behind the right wall, so its shadow lies over the floor and a bit up the left one
  const FARZ = 13, NEARZ = .09, strip = (a, b, col) => { const A = ground(a), B = ground(b), n = Math.ceil((b - a) / 12), near = [], far = []; for (let i = 0; i <= n; i++) { const q = ground(a + (b - a) * i / n); near.push(at(q.x, q.y, NEARZ)); far.unshift(at(q.x, q.y, FARZ)); } c.fillStyle = col; poly([...near, ...far]); c.fill(); };
  const E = EDGE, S = C.shade, bands = [[-E, -E + 60, C.lit[1]], [-E + 60, -112, C.lit[0]], [-112, 120, S[0]], [120, 186, S[1]], [186, 246, S[2]], [246, 300, S[3]], [300, 350, S[4]], [350, E, S[5]]];
  c.fillStyle = C.haze; poly(Array.from({ length: 21 }, (_, i) => { const q = ground(-E + E * i / 10); return at(q.x, q.y, FARZ - .5); })); c.fill();
  for (const [a, b, col] of bands) strip(a - .6, b, col);
  for (const s of [-1, 1]) { const a = at(s * WALL, LIP, NEARZ), b = at(s * WALL, LIP, FARZ), e = at(s * WALL, LIP - 7, NEARZ), f = at(s * WALL, LIP - 7, FARZ); c.fillStyle = C.rim; poly([a, b, f, e]); c.fill(); }

  // the lines in the snow and in the air, then the riders, the farthest first
  const all = riders(time).reverse(); // the oldest is nearest
  for (const { n, t } of all.slice().reverse()) {
    const end = Math.min(t, RIDE), from = Math.max(IN + .2, t - STAYS), A = [], B = [], N = lite ? .06 : .035; if (end <= from) continue;
    for (let s = from; ; s = Math.min(end, s + N)) { const r = path(n, s), q = path(n, s + .01), vp = (q.p * r.side - r.p * r.side) * r.side, vz = (q.z - r.z) * LONG, v = Math.hypot(vp, vz) || 1, wide = 9 * clamp((s - (t - STAYS)) / STAYS) ** .8, a = r.air === null ? ground(r.p).a : 0, op = -vz / v * wide, oz = vp / v * wide / LONG, tx = r.air === null ? Math.cos(a) : 0, ty = r.air === null ? Math.sin(a) : r.side;
      A.push(at(r.x + tx * op, r.y + ty * op, Math.max(.1, r.z + oz))); B.unshift(at(r.x - tx * op, r.y - ty * op, Math.max(.1, r.z - oz))); if (s >= end) break; }
    c.fillStyle = C.line; c.strokeStyle = C.line; poly([...A, ...B]); c.lineWidth = 1.3 * d; c.stroke(); c.fill();
  }
  for (const { n, t } of all.slice().reverse()) if (t < RIDE) { const r = path(n, t), [x, y] = at(r.x, r.y, r.z); c.globalAlpha = clamp((t - IN) / .35); const air = clamp((r.z - 2.6) / (START - 2.6)) ** 1.3; rider(c, pose(n, t, r), x, y, TALL * u / r.z, { rim: C.rim, sil: between(C.sil, C.near[0], air) }, d); c.globalAlpha = 1; } // far away he is as pale as the forest

  // snow: what the board throws up, and what falls.
  c.fillStyle = C.rim; for (const { n, t } of all) for (let i = Math.max(0, Math.floor((t - 1.2) / BEAT - 1)); i < TURNS; i++) for (const lands of [0, 1]) { // out of the lip, and where he comes down again
    const t0 = (i + (lands ? 1 : 0)) * BEAT + (lands ? .06 : SNOW), a = t - t0; if (a < 0 || a > 1 || t0 > RIDE) continue; const r = path(n, t0 + .001), s = (lands ? -1 : 1) * r.side; c.beginPath();
    for (let q = 0; q < (lite ? 9 : 20); q++) { const g = hash(q + i * 31 + n * 7), k = hash(q + 90), v = a * (1 - .35 * a), [X, Y] = at(r.x - s * v * (6 + 74 * g), r.y + v * (150 * k + 20) - 190 * a * a, r.z - .12 * v * k), m = (1.2 + 3.6 * hash(q + 7)) * (1 - a) * u / r.z; c.moveTo(X + m, Y); c.arc(X, Y, m, 0, 7); } c.fill(); }
  c.fillStyle = '#ffffff'; const N = Math.round((lite ? 26 : 60) * (.35 + C.snow)), W = w + 40 * d, H = h + 40 * d;
  for (const far of [1, 0]) { c.globalAlpha = far ? .55 : .85; c.beginPath(); for (let i = far; i < N; i += 2) { const g = hash(i + 700), r = (far ? .8 + g * .7 : 1.4 + g * 1.3) * d, v = (far ? 15 : 30) * (1 + g) * d, x = mod(hash(i) * W + time * v * .55 + Math.sin(time * .7 + i) * 9 * d, W) - 20 * d, y = mod(hash(i + 200) * H + time * v, H) - 20 * d, a = clamp(N - i); c.moveTo(x + r * a, y); c.arc(x, y, r * a, 0, 7); } c.fill(); }
  c.restore();
}
