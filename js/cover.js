// The title screen: we lie in the bottom of the pipe and look up it. Riders come into sight far away at the top, ride down from wall to wall, and pass us. The lines they ride stay behind them for a while. Now and then one of them stops right in front of us so that the snow hits the camera, or rides so close that all goes dark.
// Meanwhile a day goes by: low sun, dusk, night with a moon, and a blue morning with snow. Like a printed poster: flat tones, silhouettes, and a strong colour for each rider's line.
// Everything is a real place in the room (x across, y up, z towards the mountain), and only a function of time.
import { INK } from './art.js';
import { ground, EDGE, LIP, WALL } from './sim.js';

const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), soft = t => t * t * (3 - 2 * t), RAD = Math.PI / 180, mod = (a, n) => ((a % n) + n) % n;
const hash = i => { let h = Math.imul(i ^ 0x5bd1e995, 0x27d4eb2d); h ^= h >>> 15; return (Math.imul(h, 0x85ebca6b) >>> 0) / 4294967296; };

// ---- the ride. z is measured in focal lengths, so that a thing at z is 1 / z times its own size ----
// All come down at the same speed, one every EVERY seconds. t is counted from the last landing we see well: before that he is above us, after it he passes.
export const EVERY = 3.6, FLY = 1.95, SNOW = 1.3, STAYS = 3.8, TOP = 13, PACE = .483; // FLY, SNOW: seconds in the air and on the snow. STAYS: how long the line can be seen. TOP: where they come into sight
const LONG = 500, BEAT = FLY + SNOW, GONE = .13;
export const LIES = 1.5, RISE = 2.5, AWAY = 3.3; // the one who falls: lies still, begins to get up, rides on
export const STOP = 1.75, CLEAR = 3.4; // the one who stops: when he stands still, and how long it takes before the camera is clean again
export const HIT = 1.5, DARK = .4, LIGHT = .4; // the one who comes too close: when he is at the camera, how long it is dark, how long before we see again
// wall: where that landing is (1 right, -1 left), at: how far away. A jump on the right is seen best, the left wall is outside the picture when it is near
const sort = (wall, at, end) => ({ wall, at, from: (at - TOP) / PACE, end: end || (at - GONE) / PACE });
export const SORTS = {
  big: sort(1, 1.43), // the big jump in front of the sun, and then past us on the left
  right: sort(-1, 1.45), // rides across from the left and passes on the right
  near: sort(-1, .85), // the same, but so near that he fills half the picture
  stop: sort(1, 2.1, STOP + .45), // straight at us, and stops
  dark: sort(1, 2.1, HIT), // straight at us, and does not stop
  slam: sort(1, 1.43, 5) // like big, but the landing goes wrong
};
const ORDER = ['big', 'near', 'right', 'stop', 'big', 'right', 'near', 'dark'], isBig = kind => kind === 'big' || kind === 'slam';
const sortOf = n => mod(n, 40) === 20 ? 'slam' : ORDER[mod(n, 8)]; // somebody falls about every two and a half minutes
export const TALL = 88, HERO = -FLY / 2, OPEN = HERO - .7; // the top of the big jump, and where the first one is when the game opens
const glide = (a, va, b, vb, T, t) => { const u = t / T; return a * (1 + 2 * u) * (1 - u) ** 2 + va * T * u * (1 - u) ** 2 + b * u * u * (3 - 2 * u) + vb * T * u * u * (u - 1); }; // from a to b in T seconds, with the speeds va and vb at the ends
/* Where a rider is: { side, air: 0..1 or null, p, h, x, y, z, k }. side: the wall he is on his way to, or in the air above. k: number of jumps from the last landing, -1 is the one before it */
export function path({ kind, n }, t) {
  const K = SORTS[kind], high = k => k === -1 && isBig(kind) ? 142 : 100 + 26 * hash(n * 9 + k + 400), rides = (side, p, z, k) => { const q = ground(p); return { side, air: null, p, h: 0, x: q.x, y: q.y, z, k }; }, down = -4 * high(-1) / FLY;
  if (t > 0) {
    if (kind === 'stop') { const s = Math.min(t, STOP); return rides(-1, glide(EDGE, down, 88, -30, STOP, s), glide(K.at, -PACE, .66, -.35, STOP, s), 0); }
    if (kind === 'dark') { const s = Math.min(t, HIT); return rides(-1, glide(EDGE, down, EYE.x, -10, HIT, s), glide(K.at, -PACE, .05, -1, HIT, s), 0); }
    if (kind === 'slam') { if (t < AWAY) { const s = Math.min(t, LIES); return rides(-1, glide(EDGE, down, 50, 0, LIES, s), glide(K.at, -PACE, 1.15, 0, LIES, s), 0); } const s = Math.min(t, 5) - AWAY; return rides(-1, glide(50, 0, -330, -260, 1.7, s), glide(1.15, 0, .85, -.2, 1.7, s), 0); }
  }
  const z = K.at - t * PACE, k = Math.floor(t / BEAT), s = t - k * BEAT, side = mod(k, 2) ? K.wall : -K.wall, top = high(k);
  if (s >= SNOW) { const u = (s - SNOW) / FLY, h = 4 * top * u * (1 - u); return { side, air: u, p: side * (EDGE + h), h, x: side * (WALL - 22 * Math.sin(Math.PI * u)), y: LIP + h, z, k }; }
  const u = s / SNOW, a = 4 * high(k - 1) / FLY * SNOW / (2 * EDGE), b = 4 * top / FLY * SNOW / (2 * EDGE), g = a * u + (3 - 2 * a - b) * u * u + (a + b - 2) * u ** 3; return rides(side, side * EDGE * (2 * g - 1), z, k); // as fast off one wall as he landed, as fast up the other as he will jump
}
// Everybody who can be seen, or whose line or snow can
export function riders(time) {
  const out = []; for (let n = Math.floor((time + 32) / EVERY), i = 0; i < 14; i++, n--) { const kind = sortOf(n), K = SORTS[kind], t = time + OPEN - n * EVERY + (K.at - SORTS.big.at) / PACE; if (t >= K.from && t < K.end + STAYS) out.push({ kind, n, t }); }
  return out;
}

// ---- the riders: slim, without faces, and nobody in particular. A skeleton in the room, seen as a silhouette ----
// x runs along the board towards the nose, y up from the board, z out over the toes. One is as tall as 100. hip, neck and the two hands (front, back)
const POSE = {
  ride: [[-2, 33, -9], [5, 57, 7], [33, 52, 16], [-25, 47, 9]], flop: [[0, 31, -4], [9, 52, 6], [32, 70, 10], [-27, 66, -14]], stop: [[4, 24, -12], [-6, 46, -2], [30, 58, 10], [-36, 52, -4]], low: [[-5, 25, -11], [7, 47, 5], [37, 46, 10], [-29, 53, -4]], pop: [[0, 45, -3], [2, 73, 4], [27, 90, 8], [-29, 78, 2]],
  indy: [[2, 21, -15], [-3, 43, 6], [27, 68, -4], [-5, 3, 6]], method: [[2, 24, 11], [-4, 49, 19], [12, 4, -6], [-31, 71, 24]], nose: [[5, 21, -12], [14, 43, 4], [38, 5, 3], [-16, 66, -10]], tail: [[-4, 22, -11], [-14, 43, 3], [15, 64, -6], [-38, 6, 2]], spin: [[0, 30, -8], [0, 55, 4], [15, 41, 17], [-13, 43, 16]]
};
const TRICKS = [['method', 0, 0, 34], ['spin', 720, 0, 10], ['tail', 0, 0, 24], ['indy', 360, 0, 18], ['nose', 0, 0, 22], ['indy', 0, -360, 12]]; // the grab, the extra turns, somersaults, and how much of the bottom of the board we see
const blend = (a, b, t) => a.map((v, i) => v.map((q, j) => q + (b[i][j] - q) * t));
// All turning comes from the take-off, as in real life: he turns from the lip until he lands, a bit faster while he is tucked in
export const turned = u => u - .32 * Math.sin(2 * Math.PI * u) / (2 * Math.PI);
export function pose({ kind, n }, t, r) { // { j: joints, yaw, tip, a }: turned round himself, tipped towards us, and turned in the picture
  const half = r.side < 0 ? 180 : 0, wall = -ground(r.p).a / RAD;
  if ((kind === 'stop' || kind === 'dark') && t > 0) { const u = clamp(t / STOP), brake = kind === 'stop' ? soft(clamp((t - STOP + .42) / .34)) : 0; return { j: blend(blend(POSE.ride, POSE.low, .7 * Math.sin(Math.PI * clamp(u * 1.3))), POSE.stop, brake), yaw: 180 - 88 * soft(clamp(u * 2.2)) - 92 * brake, tip: -30 * brake, a: wall * (1 - brake) }; } // the board points at us, and then he throws it across
  if (kind === 'slam' && t > 0) { // over and over down the wall, flat on the back, and up again. mid: he turns round his middle and not round his feet
    const e = 1 - (1 - clamp(t / LIES)) ** 2, g = soft(clamp((t - RISE) / (AWAY - RISE))), u = clamp((t - AWAY) / 1.7);
    return { j: blend(blend(POSE.flop, POSE.low, g), POSE.ride, soft(clamp(u * 3))), yaw: 180 + 360 * e, tip: 0, a: -90 - 360 * e + 90 * g + wall * soft(clamp(u * 4)), mid: soft(clamp(t / .15)) * (1 - g), up: 10 + 14 * (1 - e) };
  }
  if (r.air === null) { const u = mod(t, BEAT) / SNOW, a = blend(POSE.ride, POSE.low, Math.sin(Math.PI * clamp(u * 1.15)) * .8); return { j: blend(a, POSE.pop, soft(clamp((u - .82) / .18)) * .75), yaw: half - r.side * 48 * Math.sin(Math.PI * u), tip: 10 * Math.sin(Math.PI * u), a: wall }; }
  const u = r.air, big = isBig(kind) && r.k === -1, [id, spin, flip, tip] = TRICKS[kind === 'slam' && big ? 1 : mod(big ? Math.floor(n / 4) : n * 2 + r.k, TRICKS.length)], on = soft(clamp(Math.min((u - .1) / .2, (.9 - u) / .2))), up = Math.sin(Math.PI * u);
  const j = blend(blend(blend(POSE.ride, POSE.pop, .75), POSE.ride, soft(clamp(u * 5))), POSE[id], on); // out of the wall with the nose up, back into it with the nose down: half a turn at least
  if (kind === 'slam' && big) j.forEach((v, i) => v.forEach((q, k) => { v[k] += (POSE.flop[i][k] - q) * soft(clamp((u - .72) / .2)); })); // he knows before we do
  return { j, yaw: half + r.side * (spin + 180) * turned(u), tip: tip * on, a: -r.side * 90 * (1 - .74 * up) + r.side * flip * turned(u) }; // the way he already carved up the wall
}

// ---- the day. Each hour has the same colours in the same order, and they flow into each other ----
export const DAY = 96; const HOLD = .35;
const HOURS = [ // low sun, sunset, the last light, night, blue morning, first light
  { sky: ['#ffe9b8', '#ffd09a', '#f9b08f', '#b79bc9', '#7d93d8', '#5a83d6'], disc: '#fffdf0', far: ['#7f8fd0', '#ffe3cf'], near: ['#4c59ae'], lit: ['#fff6e6', '#ffe4c6'], shade: ['#c6d0f8', '#a9b7f2', '#8b9ae6', '#7181d6', '#5a69c4', '#4a57b0'], rim: '#fff3d0', lines: ['#ff3b5c', '#00b3a4', '#ff8a00', '#a13cf0'], sil: INK, haze: '#ffe2c0', dark: 0, snow: .3 },
  { sky: ['#ffc37a', '#ff8f6b', '#ee5f78', '#b64a8e', '#7a3f95', '#543a8f'], disc: '#fff0c4', far: ['#5b3b8c', '#ff9d85'], near: ['#3b2a72'], lit: ['#ffd9bd', '#ffb79c'], shade: ['#c3a6e6', '#a486d8', '#866bc8', '#6c55b4', '#54429e', '#43348a'], rim: '#ffd6a0', lines: ['#ffe14d', '#35e6d2', '#ff2f86', '#3f7dff'], sil: INK, haze: '#ff9d7c', dark: .2, snow: .3 },
  { sky: ['#f59ac0', '#cf78c4', '#9f60bd', '#7c57b6', '#644ca8', '#56439c'], disc: '#fff3d6', far: ['#3b2f82', '#c07fd2'], near: ['#2a2266'], lit: ['#dcbcf4', '#bf9be6'], shade: ['#aaa0ec', '#8d80dc', '#7166c8', '#5a50b2', '#463e9a', '#383184'], rim: '#ffd0ee', lines: ['#ffb84d', '#4ff0d8', '#ff4f7d', '#fff1ff'], sil: INK, haze: '#e58cc4', dark: .55, snow: .3 },
  { sky: ['#6f7fe0', '#5b69d0', '#4d59bc', '#444fac', '#3d479f', '#363f92'], disc: '#fff6d8', far: ['#232a72', '#7f8fe6'], near: ['#181c58'], lit: ['#b3c0ff', '#96a5f4'], shade: ['#909eee', '#7583dc', '#5c69c6', '#4752ae', '#374095', '#2b327f'], rim: '#dfe8ff', lines: ['#ff5fc0', '#4df3e0', '#ffd84d', '#ffffff'], sil: '#120b2c', haze: '#6f7fe0', dark: 1, snow: .3 },
  { sky: ['#c4f4ec', '#93dfe2', '#66bfd8', '#4a9aca', '#3a78b6', '#32609f'], disc: '#ffffff', far: ['#2f6aa6', '#c2f2f2'], near: ['#1f4c84'], lit: ['#e6fbff', '#c4eefa'], shade: ['#b4e0f6', '#93c8ee', '#72ade2', '#5792d2', '#4379be', '#3563a8'], rim: '#ffffff', lines: ['#ff4f6d', '#00c9a7', '#ff9d1f', '#b65cff'], sil: INK, haze: '#c4f4ec', dark: .1, snow: 1 },
  { sky: ['#fff2dc', '#ffdccb', '#f3c2cc', '#b9b4dc', '#86a6de', '#6192d6'], disc: '#fffdf4', far: ['#6f8fd2', '#ffe6dc'], near: ['#4163ae'], lit: ['#fff4ee', '#ffe0d6'], shade: ['#c4dafa', '#a6c2f4', '#87a7e8', '#6b8dda', '#5474c8', '#435fb4'], rim: '#fff6e4', lines: ['#ff4a64', '#0fb5a6', '#ff8f1a', '#a848f0'], sil: INK, haze: '#ffe4d6', dark: 0, snow: .55 }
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
  const view = v => clamp((TOP - v) / 1.5); // they come out of the haze at the top of the pipe
  const all = riders(time).map(q => ({ ...q, K: SORTS[q.kind], r: path(q, Math.min(q.t, SORTS[q.kind].end)) })).sort((a, b) => b.r.z - a.r.z);
  for (const q0 of all) {
    const { t, K } = q0; if ((q0.kind === 'stop' || q0.kind === 'dark') && t > K.end) continue; const end = Math.min(t, K.end), stays = STAYS, from = Math.max((K.at - 4.2) / PACE, t - stays), A = [], B = [], N = lite ? .06 : .035; if (end <= from) continue;
    for (let s = from; ; s = Math.min(end, s + N)) { const r = path(q0, s), q = path(q0, s + .01), vp = (q.p * r.side - r.p * r.side) * r.side, vz = (q.z - r.z) * LONG, v = Math.hypot(vp, vz) || 1, wide = 9 * clamp((s - (t - stays)) / stays) ** .8, a = r.air === null ? ground(r.p).a : 0, op = -vz / v * wide, oz = vp / v * wide / LONG, tx = r.air === null ? Math.cos(a) : 0, ty = r.air === null ? Math.sin(a) : r.side;
      A.push(at(r.x + tx * op, r.y + ty * op, Math.max(.1, r.z + oz))); B.unshift(at(r.x - tx * op, r.y - ty * op, Math.max(.1, r.z - oz))); if (s >= end) break; }
    c.fillStyle = c.strokeStyle = C.lines[mod(q0.n, 4)]; poly([...A, ...B]); c.lineWidth = 1.3 * d; c.stroke(); c.fill();
  }
  for (const q of all) if (q.t < q.K.end) { const { r } = q, size = TALL * u / r.z, body = pose(q, q.t, r); let [x, y] = at(r.x, r.y, r.z); c.globalAlpha = view(r.z);
    if (body.mid) { const k = size / 100 * body.mid, a = body.a * RAD, g = ground(r.p).a; x += k * (-32 * Math.sin(a) - body.up * Math.sin(g)); y += k * (32 * Math.cos(a) - body.up * Math.cos(g)); }
    rider(c, body, x, y, size, { rim: C.rim, sil: between(C.sil, C.near[0], clamp((r.z - 2.6) / 3.5)) }, d); c.globalAlpha = 1; } // far away he is as pale as the forest

  // snow: what the board throws up, and what falls.
  c.fillStyle = C.rim; for (const q0 of all) for (const when of [SNOW, BEAT + .06]) { // out of the lip, and where he comes down again
    const { n, t, K } = q0, k = Math.floor((t - when) / BEAT), t0 = k * BEAT + when, a = t - t0; if (a > 1 || t0 > Math.min(K.end, K.wall > 0 && !isBig(q0.kind) ? .1 : 9) || q0.kind === 'slam' && t0 > .1) continue; const r = path(q0, t0 + .001); if (r.z > 6 || r.z < .5) continue; c.beginPath();
    for (let q = 0; q < (lite ? 9 : 20); q++) { const g = hash(q + k * 31 + n * 7), e = hash(q + 90), v = a * (1 - .35 * a), [X, Y] = at(r.x - Math.sign(r.x) * v * (6 + 74 * g), r.y + v * (150 * e + 20) - 190 * a * a, r.z - .12 * v * e), m = (1.2 + 3.6 * hash(q + 7)) * (1 - a) * u / r.z; c.moveTo(X + m, Y); c.arc(X, Y, m, 0, 7); } c.fill(); }
  for (const q of all) if (q.kind === 'slam') [.04, .3, .6, .95].forEach((when, i) => { // clouds of snow all the way down
    const a = (q.t - when) / 1.1; if (a < 0 || a > 1) return; const r = path(q, when); c.globalAlpha = 1 - a * a; c.beginPath();
    for (let j = 0; j < 9; j++) { const g = hash(j + i * 17), w = hash(j + i * 5 + 60) * Math.PI, [X, Y] = at(r.x + Math.cos(w) * (20 + 50 * g) * a ** .5, r.y + 6 + Math.sin(w) * (14 + 44 * g) * a ** .5, r.z), m = (7 + 9 * g) * (.5 + a) * (1 - .5 * a) * u / r.z; c.moveTo(X + m, Y); c.arc(X, Y, m, 0, 7); } c.fill(); c.globalAlpha = 1; });
  c.fillStyle = '#ffffff'; const N = Math.round((lite ? 26 : 60) * (.35 + C.snow)), W = w + 40 * d, H = h + 40 * d;
  for (const far of [1, 0]) { c.globalAlpha = far ? .55 : .85; c.beginPath(); for (let i = far; i < N; i += 2) { const g = hash(i + 700), r = (far ? .8 + g * .7 : 1.4 + g * 1.3) * d, v = (far ? 15 : 30) * (1 + g) * d, x = mod(hash(i) * W + time * v * .55 + Math.sin(time * .7 + i) * 9 * d, W) - 20 * d, y = mod(hash(i + 200) * H + time * v, H) - 20 * d, a = clamp(N - i); c.moveTo(x + r * a, y); c.arc(x, y, r * a, 0, 7); } c.fill(); }
  for (const q of all) if (q.kind === 'stop' && q.t > STOP - .16) { const r = path(q, STOP), [x, y] = at(r.x, r.y, r.z); lens(c, q.n, q.t - STOP + .16, x, y, { w, h, d }, C); }
  // so near that we see nothing but him, and then he is past
  for (const q of all) if (q.kind === 'dark' && q.t > HIT - .15 && q.t < HIT + DARK + LIGHT) {
    const F = Math.hypot(w, h), o = clamp((q.t - HIT - DARK) / LIGHT) ** 2, near = path(q, Math.min(q.t, HIT)), [x, y] = q.t < HIT ? at(near.x, 38, near.z) : [w * .4, h * .55]; // grows out of his body, and leaves to the left as he does
    c.globalAlpha = 1; c.fillStyle = C.sil; c.beginPath(); c.arc(x - o * F * 1.9, y + o * F * .9, q.t < HIT ? 5 * u + F * clamp((q.t - HIT + .15) / .15) ** 3 : F, 0, 7); c.fill();
  }
  c.restore();
}
// The snow on the camera, t seconds after the first of it left the board at x, y. Lumps fly out to a place each, cover everything, and slide off
export const COLS = 7, ROWS = 11;
export const lump = (n, i, t, x, y, { w, h }) => { // [x, y, size], or null
  const a = hash(n * 131 + i), b = hash(n * 57 + i + 900), X = (i % COLS + .5 + (a - .5) * .7) / COLS * w, Y = (Math.floor(i / COLS) + .5 + (b - .5) * .7) / ROWS * h, far = Math.hypot(X - x, Y - y) / Math.hypot(w, h), size = Math.max(w / COLS, h / ROWS) * (1 + .35 * a);
  const out = clamp((t - far * .16 - b * .05) / .24), off = Math.max(0, t - .7 - 1.1 * hash(n + i % COLS * 5 + 77) * .6 - .45 * (1 - Y / h) - .3 * b); if (!out) return null; const e = 1 - (1 - out) ** 2, k = e * clamp(1 - off / 1.15); return k ? [x + (X - x) * e, y + (Y - y) * e + off * off * h * .42, size * k] : null;
};
function lens(c, n, t, x, y, S, C) {
  const all = []; for (let i = 0; i < COLS * ROWS; i++) { const q = lump(n, i, t, x, y, S); if (q) all.push([...q, i]); }
  const blobs = (dx, dy, k) => { c.beginPath(); for (const [X, Y, R, i] of all) for (let j = 0; j < 4; j++) { const g = hash(i * 7 + j), w = g * 7 + j * 1.7, q = j ? .55 + .2 * g : 1, a = R * q * k, o = j ? R * .72 : 0, px = X + Math.cos(w) * o + dx * R, py = Y + Math.sin(w) * o + dy * R; c.moveTo(px + a, py); c.arc(px, py, a, 0, 7); } c.fill(); };
  c.globalAlpha = 1; c.fillStyle = C.shade[0]; blobs(.05, .13, 1); c.fillStyle = '#ffffff'; blobs(0, 0, 1); // white, with a soft shadow under each lump
  c.fillStyle = C.shade[0]; c.globalAlpha = .28; for (const [X, Y, R, i] of all) if (hash(i + n) < .3) { c.beginPath(); c.arc(X, Y, R * .62, .1, 2.6); c.arc(X - R * .1, Y - R * .16, R * .62, 2.3, .4, true); c.fill(); } c.globalAlpha = 1;
}
