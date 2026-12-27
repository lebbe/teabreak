// The title screen: half a tea cup is a half pipe. Three riders skim over the tea, and the town has climbed up on the rim to watch.
// Everything follows from the time alone. One unit is a hundredth of the cup's radius, and 0,0 is the middle of the opening.
import { INK, shape, flat, line, oval, put } from './art.js';
import { LOOKS, POSES, PROPS, mix, mirror, draw } from './figure.js';
import { fan, visit } from './crowd.js';
const TAU = Math.PI * 2, clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), soft = t => t * t * (3 - 2 * t), frac = v => v - Math.floor(v);
const hash = i => { const v = Math.sin(i * 127.1 + 11.7) * 43758.5453; return v - Math.floor(v); };
const DEEP = 86, TEA = 72, RY = 21, STILL = [.86, .2, 7.05], TOWN = 7206; // how deep the cup is, where the tea stands, how much we look down into it, and the best moment of each rider for a still picture

// ---- where everything goes ----
export function layout({ w, h, d = 1, top = 0, bottom = 0 }) {
  const room = Math.max(60 * d, h - top - bottom), u = Math.min(w * .37, room * .4) / 100, x = w / 2 - 8 * u, y = Math.min(h - bottom - 134 * u, top + room * .66), tall = 46 * u;
  return { u, x, y, tall, high: clamp((y - top - tall * 1.02) / u, 30, 160) };
}

// ---- the ride: down one wall, over the tea, up the other and into the air ----
export const RIDE = 1.5, AIR = 1.6, LAP = 2 * (RIDE + AIR);
const FLAT = 44, BOW = 56, STRAIGHT = 16, HALF = FLAT + BOW * Math.PI / 2 + STRAIGHT;
function wall(p) { const s = Math.sign(p) || 1, q = Math.abs(p); if (q < FLAT) return [p, TEA, 0]; const a = Math.min((q - FLAT) / BOW, Math.PI / 2); return [s * (FLAT + BOW * Math.sin(a)), TEA - BOW * (1 - Math.cos(a)) - Math.max(0, q - FLAT - BOW * Math.PI / 2), -s * a * 360 / TAU]; }
const TRICKS = { // [pose, turns, flips, what is in the hand]
  billie: [['method', 0, 1], ['starfish', 2, 0], ['indy', 0, 0], ['nose', 1, 0]], tank: [['tuck', 0, -2], ['indy', 1, 0], ['tail', 0, 1], ['starfish', 0, 0]], gerd: [['tea', 2, 0, 1], ['tea', 1, 0, 1]]
}, CREW = ['billie', 'gerd', 'tank'], LANE = [.1, .36, .6];
export function rider(i, time, high = 120) {
  const t = time + i * LAP / 3 + 60 * LAP, n = Math.floor(t / (LAP / 2)), at = t - n * LAP / 2, dir = n % 2 ? -1 : 1, id = CREW[i], list = TRICKS[id], v = 4 * high / AIR;
  if (at < RIDE) { const q = at / RIDE, m = v * RIDE, s = -HALF * (1 - 2 * soft(q)) + m * (q * (1 - q) * (1 - 2 * q)), [x, y, a] = wall(clamp(s, -HALF, HALF) * dir); return { id, x, y, a, dir, face: dir, at, up: 0, speed: 1 }; }
  const q = (at - RIDE) / AIR, up = 4 * q * (1 - q), k = Math.sin(Math.PI * q), spin = soft(clamp((q - .06) / .86)); return { id, x: dir * (100 - 16 * Math.min(1, k * 1.6)), y: -high * up, a: -dir * 90 * (1 - .66 * k), dir, face: dir * (1 - 2 * soft(clamp((q - .3) / .4))), at, q, up, spin, trick: list[(n >> (list.length > 2 ? 0 : 1)) % list.length] };
}
function poseOf(r) {
  const both = q => mix(mirror(q), q, (r.face + 1) / 2); if (!r.trick) { const e = Math.min(r.at, RIDE - r.at) / RIDE; return both(mix(r.at > RIDE / 2 ? POSES.pop : POSES.crouch, mix(POSES.ride, POSES.crouch, .45), soft(clamp(e * 4)))); }
  const [id, turns, flips] = r.trick, w = soft(clamp(Math.min(r.q / .16, (1 - r.q) / .18))), q = both(mix(r.q < .5 ? POSES.pop : POSES.crouch, POSES[id], w)); q.turn += r.dir * turns * 360 * r.spin; q.rot += -r.dir * flips * 360 * r.spin; return q;
}

// ---- finished layers ----
const kept = new Map();
function layer(id, key, w, h, paint) { let v = kept.get(id); if (!v || v.key !== key) { const g = v?.g || document.createElement('canvas'); g.width = w; g.height = h; const c = g.getContext('2d'); c.lineJoin = c.lineCap = 'round'; paint(c); kept.set(id, v = { key, g }); } return v.g; }
const fade = (c, x0, y0, x1, y1, stops) => { const g = c.createLinearGradient(x0, y0, x1, y1); stops.forEach(([t, col]) => g.addColorStop(t, col)); return g; };
const arc = (y, k, side = 1) => `M${-100 * k} ${y}A${100 * k} ${RY * k} 0 0 ${side} ${100 * k} ${y}`; // the back half of a circle in the cup
const INNER = `M-100 0V20A66 66 0 0 0 -34 ${DEEP}H34A66 66 0 0 0 100 20V0`, OUTER = 'M110 0V20A76 76 0 0 1 40 96L43 107H-43L-40 96A76 76 0 0 1 -110 20V0';
const GLAZE = '#ff5a4d', GLAZE2 = '#d63a48', CLAY = '#fff0dc';
function sky(c, w, h, { y, u }) {
  c.fillStyle = fade(c, 0, 0, 0, y + 40 * u, [[0, '#5cc3f5'], [.46, '#b4e4fc'], [.68, '#fbf4e2'], [.82, '#ffe3b4'], [1, '#ffbf8a']]); c.fillRect(0, 0, w, h);
}
function land(c, w, h, { x, y, u }) {
  c.translate(x, y); c.scale(u, u); const L = -x / u - 4, R = (w - x) / u + 4, B = (h - y) / u + 4;
  const peak = (X, Y, W, base, shade, lit) => { flat(c, `M${X - W} ${base}L${X} ${Y}L${X + W} ${base}Z`, shade); flat(c, `M${X} ${Y}L${X + W} ${base}H${X + W * .2}L${X - W * .04} ${Y + (base - Y) * .55}L${X + W * .1} ${Y + (base - Y) * .3}Z`, lit); const s = (base - Y) * .3; flat(c, `M${X} ${Y}L${X + W * .3} ${Y + s}L${X + W * .15} ${Y + s * .8}L${X + W * .03} ${Y + s * 1.3}L${X - W * .1} ${Y + s * .85}L${X - W * .3} ${Y + s}Z`, '#fff'); };
  for (const q of [[-150, -52, 80], [-88, -14, 70], [150, -64, 90], [84, -8, 66]]) peak(...q, 60, '#9aa4e6', '#c3c4f4'); for (const q of [[-118, 6, 70], [118, 2, 66], [170, 8, 60]]) peak(...q, 64, '#7a83d2', '#a2a3e6');
  flat(c, `M${L} 44Q-100 30 -40 50T80 48T${R} 38V${B}H${L}Z`, '#cfd9ff');
  for (const [X, Y, k] of [[-139, 52, .3], [-124, 50, .24], [-151, 60, .38], [140, 50, .3], [152, 56, .36], [127, 49, .22]]) put(c, X, Y, k, 0, () => { shape(c, 'M-6 -20H6V2H-6Z', '#7a4a34', 8); for (const [q, W] of [[-14, 40], [-52, 32], [-88, 23]]) { shape(c, `M0 ${q - 62}L${W} ${q}Q0 ${q + 12} ${-W} ${q}Z`, '#2f8f86', 9); flat(c, `M0 ${q - 62}L${W * .5} ${q - 31}L${W * .15} ${q - 38}L${-W * .15} ${q - 28}L${-W * .5} ${q - 31}Z`, '#fff'); } });
  c.fillStyle = fade(c, 0, 58, 0, B, [[0, '#ffffff'], [.5, '#eaf1ff'], [1, '#d3e2ff']]); c.beginPath(); c.moveTo(L, 74); c.quadraticCurveTo(-60, 54, 10, 62); c.quadraticCurveTo(90, 70, R, 60); c.lineTo(R, B); c.lineTo(L, B); c.fill();
  oval(c, 8, 122, 132, 21, 'rgba(82,92,190,.25)', 0);
}
function cup(c) { // half of it. The front is gone, so that we can see in
  shape(c, 'M106 12Q138 -2 139 30Q138 66 90 73L94 60Q123 52 123 32Q122 15 107 26Z', GLAZE, 8); flat(c, 'M112 14Q131 8 134 25Q129 14 113 19Z', '#ffb0a0'); // the handle
  oval(c, 0, 111, 118, 21, GLAZE2, 7); oval(c, 0, 106, 118, 20, GLAZE, 7); oval(c, 0, 106, 108, 17, '#fff', 0); oval(c, 0, 107, 84, 11, '#dfe4ff', 0); oval(c, 4, 109, 54, 7, '#a9b3ea', 0); // the saucer
  shape(c, `M-110 0A110 ${RY * 1.25} 0 0 1 110 0Z`, CLAY, 7); shape(c, `${INNER}A100 ${RY} 0 0 0 -100 0Z`, '#fff', 4);
  c.save(); c.clip(new Path2D(`${INNER}A100 ${RY} 0 0 0 -100 0Z`)); flat(c, 'M20 -30Q70 30 10 90H110V-30Z', '#e6eaff'); flat(c, 'M62 -30Q96 26 50 90H110V-30Z', '#c6cefa'); flat(c, 'M-110 -30H-88Q-94 40 -46 92H-110Z', '#fff1d8');
  for (const [y, k] of [[30, .985], [44, .94]]) line(c, arc(y, k), 'rgba(90,100,200,.16)', 1.6);
  line(c, arc(5.500, 1), GLAZE, 4.500); let z = ''; for (let i = 0; i <= 44; i++) { const a = Math.PI * (1 - i / 44); z += `${i ? 'L' : 'M'}${Math.cos(a) * 100} ${15 - Math.sin(a) * RY + (i % 2 ? 4 : -1)}`; } line(c, z, '#3a7be0', 2.4);
  c.restore();
}
const cube = (c, x, y, a) => put(c, x, y, 1, a, () => { shape(c, 'M-9 -13L-4 -18H13V-4L9 1H-9Z', '#cfd8ff', 4); flat(c, 'M-9 -13H9V1H-9Z', '#fff'); flat(c, 'M-9 -13L-4 -18H13L9 -13Z', '#f3f6ff'); line(c, 'M-9 -13H9V1M9 -13L13 -18', 'rgba(90,100,200,.35)', 1.4); });
function rim(c) { // the edge where it broke
  const cut = `${OUTER}Q-105 -5 -100 0${INNER.slice(6)}Q105 -5 110 0Z`; c.lineWidth = 7; c.strokeStyle = INK; c.stroke(new Path2D(cut)); flat(c, cut, GLAZE);
  flat(c, `M-106 0Q-103 -3 -100 0${INNER.slice(6)}Q103 -3 106 0V20A72 72 0 0 1 36 92H-36A72 72 0 0 1 -106 20Z`, CLAY); line(c, 'M-36 101H20', '#ffb0a0', 2.6);
  line(c, 'M-100 14L-92 18L-95 25L-86 30', INK, 1.5); line(c, 'M98 30L91 33L92 40L84 43', INK, 1.5);
}

// ---- the tea and the steam ----
const amber = 'rgba(196,92,28,.93)';
function tea(c, time, front) {
  const y = TEA + 1.500, k = .79, wave = x => Math.sin(x * .13 + time * 3.1) * .8 + Math.sin(x * .07 - time * 2.3) * .9;
  if (!front) { shape(c, `M${-100 * k} ${y}A${100 * k} ${RY * k} 0 0 1 ${100 * k} ${y}Z`, '#e08a35', 3.500); c.save(); c.clip(new Path2D(`M${-100 * k} ${y}A${100 * k} ${RY * k} 0 0 1 ${100 * k} ${y}Z`)); for (let i = 0; i < 3; i++) { const q = frac(time * .28 + i / 3); c.globalAlpha = (1 - q) * .75; c.lineWidth = 1.8; c.strokeStyle = '#ffd28a'; c.beginPath(); c.ellipse(-6, y - 5, 74 * q, 15 * q, 0, 0, TAU); c.stroke(); } c.restore(); return; }
  c.beginPath(); c.moveTo(-78, y); for (let x = -76; x <= 76; x += 8) c.lineTo(x, y + wave(x)); c.lineTo(78, y); c.quadraticCurveTo(62, DEEP, 34, DEEP); c.lineTo(-34, DEEP); c.quadraticCurveTo(-62, DEEP, -78, y); c.fillStyle = '#b8531f'; c.fill(); c.beginPath(); for (let x = -76; x <= 76; x += 8) c.lineTo(x, y + wave(x)); c.lineWidth = 2; c.strokeStyle = '#ffd28a'; c.stroke();
}
function steam(c, time, tall, front) { // a ribbon that turns twice on its way up: 720 degrees
  const N = 72, pts = []; for (let i = 0; i <= N; i++) { const s = i / N, a = s * TAU * 2 - time * 1.25, wide = 13 + 40 * s; pts.push([Math.cos(a) * wide + Math.sin(time * .7 + s * 4) * 9 * s, TEA - 7 - tall * s ** .92 + Math.sin(a) * wide * .24, Math.sin(a), 15 * Math.min(1, .3 + s * 4) * (1 - s) ** .5 * (.5 + .5 * Math.abs(Math.sin(a)))]); }
  const rgb = front ? '255,255,255' : '208,221,255'; c.fillStyle = fade(c, 0, TEA, 0, TEA - tall, [[0, `rgba(${rgb},0)`], [.12, `rgba(${rgb},.75)`], [.5, `rgba(${rgb},.75)`], [.8, `rgba(${rgb},.4)`], [1, `rgba(${rgb},0)`]]);
  for (let i = 0; i < N; i++) { if (pts[i][2] > 0 !== front) continue; let j = i; while (j < N && pts[j][2] > 0 === front) j++; c.beginPath(); for (let n = i; n <= j; n++) c.lineTo(pts[n][0], pts[n][1] - pts[n][3]); for (let n = j; n >= i; n--) c.lineTo(pts[n][0], pts[n][1] + pts[n][3]); c.fill(); i = j; }
}
function splash(c, i, r) { // drops when he hits the tea and when he leaves it
  if (r.trick) return; for (const [t0, x] of [[.25, -58], [.76, 62]]) { const t = (r.at / RIDE - t0) * RIDE; if (t < .02 || t > .75) continue; c.beginPath();
    for (let n = 0; n < 12; n++) { const f = n / 11 * 2 - 1, vx = f * 125 + (hash(n + i * 12) - .5) * 60, vy = 50 + hash(n * 3 + i) * 150, X = r.dir * (x + f * 16 + vx * t), Y = TEA + 1 - vy * t + 290 * t * t, z = (1 + hash(n + 30) * 1.9) * Math.min(1, t * 14); if (Y > TEA + 1 || Math.hypot(Math.max(0, Math.abs(X) - 34), Math.max(0, Y - 20)) > 63) continue; c.moveTo(X + z, Y); c.ellipse(X, Y, z, z * 1.25, vx * t * .02, 0, TAU); }
    c.lineWidth = 2; c.strokeStyle = INK; c.stroke(); c.fillStyle = '#f0a043'; c.fill(); }
}

// ---- the people: on the rim, and in the snow around the saucer ----
// Her own cup is drawn larger than in the game, because she is so small here
const big = (o, k) => ({ a: o.a, parts: o.parts.map(q => ({ ...q, d: q.d.replace(/-?[\d.]+/g, v => +(v * k).toFixed(2)), w: q.w && q.w * 1.3 })) });
const RIM = Array.from({ length: 13 }, (_, i) => { const a = Math.PI * (.93 - i * .86 / 12); return [Math.cos(a) * 105, -Math.sin(a) * RY * 1.13 + 1, .3, i + 1]; }).sort((a, b) => a[1] - b[1]), SNOW = [[121, 8, .28, 38], [-82, 98.5, .25, 45], [-112, 132, .42, 36], [124, 126, .43, 33], [105, 138, .4, 37]], FULL = big(PROPS.tea.R, 1.7), as = col => col;
function people(c, list, { u, x, y }, time, to) { // the pictures of them are made in the size of the screen, so the scale goes in here and not in the canvas
  const b = { joy: 1.05 + .55 * Math.sin(time * .9) }; for (const [X, Y, m, n] of list) fan(c, n, x + X * u, y + Y * u, m * u, { b, h: hash(n), time, to, tint: 'c', dim: as });
}

export function cover(c, { w, h, d = 1, time = 0, still = false, lite = false, top = 0, bottom = 0 } = {}) {
  if (!(w > 0 && h > 0)) return; if (still) time = 3.3; const at = layout({ w, h, d, top, bottom }), { u, x, y, tall, high } = at, key = [w, h, x, y, u].map(v => v.toFixed(1)).join(), all = CREW.map((_, i) => rider(i, still ? STILL[i] : time, high)), rise = (y - top) / u + TEA + 26;
  const cupped = fn => { c.save(); c.translate(x, y); c.scale(u, u); fn(); c.restore(); };
  c.save(); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; c.lineJoin = c.lineCap = 'round';
  sky(c, w, h, at);
  // the sun, right behind the cup
  const sx = x, sy = y - 36 * u, far = Math.hypot(w, h) * .62; c.fillStyle = 'rgba(255,255,255,.24)'; c.beginPath(); for (let i = 0; i < 12; i++) { const a = i / 12 * TAU + time * .05; c.moveTo(sx, sy); c.lineTo(sx + Math.cos(a - .11) * far, sy + Math.sin(a - .11) * far); c.lineTo(sx + Math.cos(a + .11) * far, sy + Math.sin(a + .11) * far); } c.fill(); oval(c, sx, sy, 84 * u, 84 * u, '#fff3c4', 0); oval(c, sx, sy, 72 * u, 72 * u, '#ffe27a', 0);
  c.drawImage(layer('land', key, w, h, q => land(q, w, h, at)), 0, 0);
  visit(TOWN, still ? 999 : lite ? 2 : 4); let sum = 1e-6, tx = 0, ty = 0; for (const r of all) { const k = r.up * r.up; sum += k; tx += r.x * k; ty += (r.y - 20) * k; } const to = { x: x + tx / sum * u, y: y + ty / sum * u };
  c.drawImage(layer('cup', key, w, h, q => { q.translate(x, y); q.scale(u, u); cup(q); }), 0, 0);
  people(c, RIM, at, time, to);
  cupped(() => { tea(c, time, false); steam(c, time, rise, false); });
  for (const i of [2, 1, 0]) { const r = all[i], k = LANE[i], q = Math.sqrt(1 - k * k); c.save(); c.translate(x + r.x * q * u, y + (r.y - RY * k * .8) * u); c.rotate(r.a * TAU / 360); draw(c, poseOf(r), 0, 0, tall, { look: LOOKS[r.id], hold: r.id === 'gerd' && r.trick ? r.face > 0 ? { R: FULL } : { L: FULL } : undefined }); c.restore(); }
  cupped(() => { all.forEach((r, i) => splash(c, i, r)); tea(c, time, true); });
  c.drawImage(layer('rim', key, w, h, q => { q.translate(x, y); q.scale(u, u); rim(q); cube(q, -82, 115, 0); cube(q, -60, 119, 9); }), 0, 0);
  cupped(() => { steam(c, time, rise, true); });
  people(c, SNOW, at, time, to);
  // snow in the air
  c.fillStyle = '#fff'; c.globalAlpha = .9; c.beginPath(); for (let i = 0, n = lite ? 14 : 30; i < n; i++) { const r = (1.1 + hash(i) * 1.6) * d, X = frac(hash(i + 60) + time * (.008 + hash(i + 7) * .012)) * (w + 20 * d) - 10 * d + Math.sin(time * .8 + i) * 8 * d, Y = frac(hash(i + 90) + time * (.03 + r / d * .012)) * (h + 20 * d) - 10 * d; c.moveTo(X + r, Y); c.arc(X, Y, r, 0, TAU); } c.fill();
  c.restore();
}
