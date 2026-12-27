/* The figure: one skeleton, any number of bodies, two renderers (canvas for the game, SVG for pictures and icons).
   0,0 is the ground between the feet, y is negative upwards, the figure is about 200 units tall.
   A pose is a flat list of numbers, so any two poses can be mixed. Angles are degrees.
   turn: 0 faces us, 80 faces screen right, -80 screen left. L and R are the sides of the SCREEN when it faces us. */
import { P } from './art.js';
const LINE = '#1c1235', RAD = Math.PI / 180, W = 4.4, n = v => Math.round(v * 100) / 100;
export const TALL = 200;

// The riders themselves. Clothes are laid over with dress()
export const LOOKS = {
  billie: { broad: 0, skin: '#ffc793', skinShade: '#ee9a6b', hair: '#c4482a', hairLight: '#ef7a48', long: 1, top: '#ffcf2e', topShade: '#e59a12', legs: '#3b2a78', legsShade: '#291b5a', shoe: '#f4f1ff', sole: '#bdb6df', glove: '#e8344e', hat: 'pom', hatC: '#e8344e', hatC2: '#fff3e0', lens: '#35c9e8', board: '#e8344e', board2: '#fff3e0' },
  tank: { broad: 1, skin: '#b9774a', skinShade: '#965a32', hair: '#2a1a2e', hairLight: '#50354f', beard: '#2a1a2e', long: 0, top: '#e2542b', topShade: '#b23a1c', legs: '#6b7a3a', legsShade: '#4e5a28', shoe: '#2f2a4a', sole: '#8e88b4', glove: '#2f2a4a', hat: 'helmet', hatC: '#2f2a4a', hatC2: '#ffcf2e', lens: '#ff9a2e', board: '#ffcf2e', board2: '#2f2a4a' },
  gerd: { broad: 0, skin: '#ffd9c2', skinShade: '#eeb094', hair: '#e4e2f0', hairLight: '#ffffff', long: 0, bun: 1, blush: '#ff9d9d', top: '#d25ba8', topShade: '#a63d86', legs: '#4f8f8b', legsShade: '#376d6c', shoe: '#8a4a3a', sole: '#e9c9a0', glove: '#fff3e0', hat: 'none', hatC: '#d25ba8', hatC2: '#fff3e0', lens: '#b98cff', deco: 'pearls', board: '#4f8f8b', board2: '#ffd3ea' },
  yeti: { broad: 1, fur: 1, skin: '#7fb6ee', skinShade: '#5a90cf', hair: '#f3f7ff', hairLight: '#ffffff', long: 0, top: '#f3f7ff', topShade: '#c3d2ef', legs: '#f3f7ff', legsShade: '#c3d2ef', shoe: '#7fb6ee', sole: '#5a90cf', glove: '#7fb6ee', hat: 'none', hatC: '#e8344e', hatC2: '#ffffff', lens: '#ff5f8f', deco: 'belly', board: '#8a5a34', board2: '#c98f58' }
};
export const OUTFITS = {
  own: { name: 'Own clothes' },
  neon: { name: 'Neon', top: '#ff3fa4', topShade: '#cf1f83', legs: '#1fc7b6', legsShade: '#12958c', glove: '#e9ff3a', shoe: '#e9ff3a', sole: '#a9bd12', hat: 'band', hatC: '#e9ff3a', hatC2: '#ff3fa4', lens: '#8d5bff', deco: 'zigzag', decoC: '#e9ff3a', board: '#1fc7b6', board2: '#e9ff3a' },
  lumber: { name: 'Lumberjack', top: '#d13b33', topShade: '#9c2424', legs: '#3f5f94', legsShade: '#2c4570', glove: '#a86b3a', shoe: '#a86b3a', sole: '#5f3a1e', hat: 'cuff', hatC: '#2f5a46', hatC2: '#467c62', lens: '#ffb347', deco: 'checks', decoC: '#7a1a1e', board: '#c98f58', board2: '#8a5a34' },
  bee: { name: 'Bumblebee', top: '#ffc61a', topShade: '#dd9a0c', legs: '#2b2140', legsShade: '#1c1530', glove: '#2b2140', shoe: '#2b2140', sole: '#ffc61a', hat: 'bee', hatC: '#2b2140', hatC2: '#ffc61a', lens: '#ff7a3c', deco: 'stripes', decoC: '#2b2140', board: '#ffc61a', board2: '#2b2140' },
  tux: { name: 'Black tie', top: '#2c2744', topShade: '#1d1930', legs: '#2c2744', legsShade: '#1d1930', glove: '#ffffff', shoe: '#1c1730', sole: '#8f88b4', hat: 'top', hatC: '#2c2744', hatC2: '#e8344e', lens: '#9fd8ff', deco: 'tie', decoC: '#e8344e', board: '#ffffff', board2: '#2c2744' },
  gold: { name: 'Solid gold', top: '#ffc933', topShade: '#d6900f', legs: '#f0ae1e', legsShade: '#bf7a08', glove: '#fff0a8', shoe: '#fff0a8', sole: '#d6900f', hat: 'crown', hatC: '#ffc933', hatC2: '#e8344e', lens: '#ff5f8f', deco: 'medal', decoC: '#e8344e', board: '#ffe98a', board2: '#d6900f' }
};
Object.assign(OUTFITS, {
  pyjamas: { name: 'Pyjamas', top: '#9fd4f7', topShade: '#6fb0e0', legs: '#9fd4f7', legsShade: '#6fb0e0', glove: '#fff3e0', shoe: '#ff8fb4', sole: '#ffd3e2', hat: 'night', hatC: '#6f8fe8', hatC2: '#fff3e0', lens: '#ffb3d0', deco: 'dots', decoC: '#ffffff', board: '#6f8fe8', board2: '#ffe14d' },
  space: { name: 'Astronaut', top: '#f4f6ff', topShade: '#c5cce6', legs: '#f4f6ff', legsShade: '#c5cce6', glove: '#ff7a3c', shoe: '#ff7a3c', sole: '#c9501c', long: 0, hat: 'space', hatC: '#f4f6ff', hatC2: '#ff7a3c', lens: '#ffb52e', deco: 'panel', decoC: '#ff7a3c', board: '#ff7a3c', board2: '#f4f6ff' },
  disco: { name: 'Disco', top: '#8d5bff', topShade: '#6a3bd6', legs: '#e8eaff', legsShade: '#b6b9e6', glove: '#ff5fc0', shoe: '#ff5fc0', sole: '#ffffff', hat: 'ball', hatC: '#cfd6ff', hatC2: '#ff5fc0', lens: '#ffe14d', deco: 'spark', decoC: '#ffe14d', board: '#ff5fc0', board2: '#ffe14d' }
});
export const dress = (who, outfit) => ({ ...LOOKS[who], ...(OUTFITS[outfit] || {}) });

// Hands are measured from the shoulder they hang from. The feet are strapped to the board, and the board is placed with bx, by and br (turned).
// gripL and gripR (0..1) pull a hand to the spot gl / gr along the board: 60 is the nose on the right side of the screen, -60 the other end.
export const BASE = {
  turn: 0, hip: 82, hipX: 0, lean: 0, head: 0, rot: 0, stance: 26,
  bx: 0, by: 0, br: 0, gripL: 0, gripR: 0, gl: 0, gr: 0,
  handLx: -34, handLy: 26, handRx: 34, handRy: 20, hairX: 0, hairUp: 0, blink: 0,
  mouth: 'smile', handL: 'open', handR: 'open', // open, grip, point
  armL: 'auto', armR: 'auto' // auto, back (behind the body), front (over the body and the head)
};
const p = o => ({ ...BASE, ...o });
// All poses are for a rider on his way to the right. mirror() turns them.
export const POSES = {
  stand: p({ turn: 14, hip: 94, handLx: -20, handLy: 50, handRx: 24, handRy: 48 }),
  ride: p({ turn: 24, hip: 88, lean: 5, handLx: -42, handLy: 16, handRx: 44, handRy: 14, hairX: -8, hairUp: 6 }),
  crouch: p({ turn: 26, hip: 50, lean: 20, head: -12, handLx: -40, handLy: 12, handRx: 38, handRy: 26, hairX: -16, hairUp: 14, mouth: 'grit' }),
  pop: p({ turn: 20, hip: 95, lean: -2, handLx: -40, handLy: -26, handRx: 42, handRy: -34, hairUp: -6, mouth: 'open' }),
  air: p({ turn: 20, hip: 70, lean: 6, handLx: -46, handLy: -6, handRx: 46, handRy: -4, hairUp: 20, mouth: 'open' }),
  tuck: p({ turn: 12, hip: 40, lean: 12, head: 8, handLx: -28, handLy: 34, handRx: 26, handRy: 36, hairUp: 16, mouth: 'grit' }),
  spin: p({ turn: 8, hip: 76, lean: 0, handLx: -24, handLy: 24, handRx: 24, handRy: 26, hairUp: 26, mouth: 'oh' }),
  indy: p({ turn: 16, hip: 34, lean: 26, head: -16, gripL: 1, gl: 2, handRx: 46, handRy: -30, hairUp: 18, handL: 'grip', mouth: 'smile' }),
  method: p({ turn: 16, hip: 46, lean: 24, head: -14, by: -10, br: -24, gripR: 1, gr: 34, handLx: -48, handLy: -34, hairUp: 18, handR: 'grip', mouth: 'open' }),
  nose: p({ turn: 24, hip: 40, lean: 20, head: -10, br: -26, by: -6, gripR: 1, gr: 56, handLx: -50, handLy: -20, handR: 'grip', mouth: 'grit' }),
  tail: p({ turn: 6, hip: 40, lean: -20, head: 12, br: 26, by: -6, gripL: 1, gl: -56, handRx: 50, handRy: -26, handL: 'grip', mouth: 'open' }),
  tea: p({ turn: 14, hip: 42, lean: -10, head: 6, by: -4, br: -8, handLx: -34, handLy: 32, handRx: 34, handRy: 4, handR: 'grip', mouth: 'smile' }),
  selfie: p({ turn: 6, hip: 68, lean: -8, head: 8, br: -8, handLx: -38, handLy: 14, handRx: 46, handRy: -34, handR: 'grip', mouth: 'open' }),
  starfish: p({ turn: 0, hip: 92, lean: 0, stance: 34, handLx: -50, handLy: -34, handRx: 50, handRy: -34, hairUp: 24, mouth: 'open' }),
  superman: p({ turn: 34, hip: 66, lean: 58, head: -44, bx: -34, by: 4, br: 34, handLx: -14, handLy: 34, handRx: 58, handRy: -14, handR: 'grip', mouth: 'smile', hairX: -14 }),
  cheer: p({ turn: 0, hip: 94, lean: -3, head: 5, handLx: -32, handLy: -50, handRx: 34, handRy: -50, mouth: 'open', hairUp: 6 }),
  crash: p({ turn: 14, hip: 19, hipX: -30, lean: -16, head: 14, bx: 34, by: -12, br: -34, handLx: -36, handLy: 40, handRx: 36, handRy: -6, hairUp: 14, mouth: 'oh' })
};
// The tricks that are swiped before the jump. u: 0..1, how far he has come. time: seconds, for what sways and waves
Object.assign(POSES, {
  handplant: p({ turn: 10, hip: 122, by: -68, br: 14, rot: 170, lean: 10, head: -62, gripL: 1, gl: -20, handL: 'grip', handRx: 22, handRy: -60, armR: 'front', hairUp: -30, mouth: 'open' }),
  headstand: p({ turn: 0, hip: 124, by: -46, rot: 180, handLx: -52, handLy: -18, handRx: 52, handRy: -18, mouth: 'grit' }),
  sitdown: p({ turn: 10, hip: 16, by: 54, br: 4, lean: -4, head: 8, handLx: 2, handLy: 26, handRx: -2, handRy: 28, handL: 'grip', handR: 'grip', armL: 'front', armR: 'front', mouth: 'smile' }),
  roar: p({ turn: 0, hip: 82, stance: 36, lean: 0, handLx: 12, handLy: 26, handRx: -12, handRy: 26, handL: 'grip', handR: 'grip', armL: 'front', armR: 'front', mouth: 'grit' }),
  mctwist: p({ turn: 14, hip: 40, lean: 18, head: -8, br: -10, gripL: 1, gl: 4, handL: 'grip', handRx: 40, handRy: -34, hairUp: 24, mouth: 'open' }),
  cannonball: p({ turn: 20, hip: 32, lean: 24, head: 4, handLx: -10, handLy: 40, handRx: 22, handRy: 40, hairUp: 22, mouth: 'grit' }),
  rocking: p({ turn: 24, hip: 44, hipX: -14, lean: -34, head: 16, handLx: -20, handLy: -30, handRx: 18, handRy: -34, armL: 'back', armR: 'back', mouth: 'smile' }),
  angel: p({ turn: 0, hip: 90, stance: 36, handLx: -56, handLy: 0, handRx: 56, handRy: 0, mouth: 'smile' })
});
const smooth = v => { v = Math.max(0, Math.min(1, v)); return v * v * (3 - 2 * v); };
export function stunt(id, u = .5, time = 0) {
  const q = { ...POSES[id] }, w = Math.sin(time * 9);
  if (id === 'handplant') { q.rot += Math.sin(time * 5) * 4; q.br += w * 5; }
  if (id === 'headstand') q.turn = time * 420 % 360;
  if (id === 'sitdown') { q.br += Math.sin(time * 5) * 9; q.handLy += w * 3; q.handRy -= w * 3; q.head += Math.sin(time * 2.5) * 5; }
  if (id === 'roar') { // beats his chest, then throws his arms out and roars, over and over
    const v = time % 1.25, out = smooth(Math.min((v - .7) / .1, (1.25 - v) / .1)), beat = Math.sin(time * 27);
    q.handLx -= 26 * Math.max(0, beat); q.handLy -= 12 * Math.max(0, beat); q.handRx += 26 * Math.max(0, -beat); q.handRy -= 12 * Math.max(0, -beat); q.hip += beat * 2; q.head = beat * 3;
    for (const [k, v1] of Object.entries({ handLx: -50 - w * 3, handLy: -30, handRx: 50 + w * 3, handRy: -30, hip: 92, lean: -4, head: -8 + w * 5, hairUp: 26 })) q[k] += (v1 - q[k]) * out; if (out > .4) q.mouth = 'open';
  }
  if (id === 'mctwist') { q.rot -= 360 * u; q.turn += 360 * u; }
  if (id === 'cannonball') q.rot += 720 * u;
  if (id === 'rocking') q.rot = -28 + Math.sin(u * Math.PI * 4) * 30;
  if (id === 'angel') { q.rot = -78; q.handLy = q.handRy = -4 + Math.sin(u * Math.PI * 6) * 42; q.stance += Math.sin(u * Math.PI * 6) * 9; }
  return q;
}
export function mix(a, b, t) { const o = {}; for (const k in BASE) o[k] = typeof BASE[k] === 'number' ? a[k] + (b[k] - a[k]) * t : t < .5 ? a[k] : b[k]; return o; }
// Turn a pose the other way. Use this, never a mirrored canvas: light, hair parting and text on clothes stay right.
export function mirror(a) {
  const o = { ...BASE, ...a }, q = { ...o };
  for (const k of ['turn', 'hipX', 'lean', 'head', 'rot', 'hairX', 'bx', 'br']) o[k] = -q[k];
  for (const [l, r, k] of [['handLx', 'handRx', -1], ['handLy', 'handRy', 1], ['gripL', 'gripR', 1], ['gl', 'gr', -1]]) { o[l] = q[r] * k; o[r] = q[l] * k; }
  for (const [l, r] of [['handL', 'handR'], ['armL', 'armR']]) { o[l] = q[r]; o[r] = q[l]; }
  return o;
}
export function idle(time) { return { ...POSES.stand, hip: 93 + Math.sin(time * 2.6) * 1.4, handLy: 50 + Math.sin(time * 2.6 + .6) * 1.6, handRy: 48 + Math.sin(time * 2.6 + .3) * 1.6, head: Math.sin(time * 1.3) * 3 }; }

// ---- shapes ----
export const circ = (x, y, r, q = r) => `M${n(x - r)} ${n(y)}a${n(r)} ${n(q)} 0 1 0 ${n(2 * r)} 0a${n(r)} ${n(q)} 0 1 0 ${n(-2 * r)} 0Z`;
export function cap(x1, y1, r1, x2, y2, r2) { // a limb: round ends, straight or tapering sides
  const dx = x2 - x1, dy = y2 - y1, d = Math.hypot(dx, dy); if (d <= Math.abs(r1 - r2) + .1) return r1 > r2 ? circ(x1, y1, r1) : circ(x2, y2, r2);
  const a = Math.atan2(dy, dx), b = Math.acos((r1 - r2) / d), q = (x, y, r, t) => `${n(x + r * Math.cos(t))} ${n(y + r * Math.sin(t))}`, big = b < Math.PI / 2 ? 1 : 0;
  return `M${q(x1, y1, r1, a + b)}A${n(r1)} ${n(r1)} 0 ${big} 1 ${q(x1, y1, r1, a - b)}L${q(x2, y2, r2, a - b)}A${n(r2)} ${n(r2)} 0 ${1 - big} 1 ${q(x2, y2, r2, a + b)}Z`;
}
// Two bones from a to b. `to` is the way the joint wants to point. In between, the limb points at us and looks short, so it never snaps over.
function bend(ax, ay, bx, by, A, B, [wx, wy]) {
  let dx = bx - ax, dy = by - ay, d = Math.hypot(dx, dy) || .01; const far = (A + B) * .985;
  if (d > far) { dx *= far / d; dy *= far / d; d = far; } // out of reach: the hand stops here. Always ask where it ended up, see `at`
  const u = Math.max(-1, Math.min(1, (A * A + d * d - B * B) / (2 * A * d))), along = A * u, off = A * Math.sqrt(1 - u * u), ux = dx / d, uy = dy / d, k = Math.max(-1, Math.min(1, (-uy * wx + ux * wy) * 4));
  return { jx: ax + ux * along - uy * off * k, jy: ay + uy * along + ux * off * k, x: ax + dx, y: ay + dy };
}

/* Returns { parts, at }. parts: a flat list { d, f: fill, s: stroke, w: width, m: matrix }. at: where things really ended up
   (handL, handR, head, crown, hip), so that props are placed from the figure and never by eye.
   opt.hold: { L: { parts, a }, R: ... }: a thing in the hand, drawn round 0,0 and turned a degrees. It goes between palm and fingers. */
export function build(pose, { look = LOOKS.mia, hold = {} } = {}) {
  const q = { ...BASE, ...pose }, C = { gloveShade: look.fur ? '#5a90cf' : 'rgba(28,18,53,.3)', ...look }, he = C.broad, parts = [], at = {}, t = q.turn * RAD, co = Math.cos(t), si = Math.sin(t), face = Math.sign(si) || 1;
  let M = [1, 0, 0, 1, 0, 0];
  const mul = (a, b) => [a[0] * b[0] + a[2] * b[1], a[1] * b[0] + a[3] * b[1], a[0] * b[2] + a[2] * b[3], a[1] * b[2] + a[3] * b[3], a[0] * b[4] + a[2] * b[5] + a[4], a[1] * b[4] + a[3] * b[5] + a[5]];
  const inside = (x, y, deg, k, fn) => { const o = M, c = Math.cos(deg * RAD), s = Math.sin(deg * RAD); M = mul(M, [c * k, s * k, -s * k, c * k, x, y]); fn(); M = o; };
  const spot = (x, y) => [M[0] * x + M[2] * y + M[4], M[1] * x + M[3] * y + M[5]];
  const add = (d, f, s, w) => parts.push({ d, f: f || null, s: s || null, w: w || 0, m: M });
  const ink = (d, w = W * .6) => add(d, null, LINE, w), group = list => { for (const [d] of list) add(d, LINE, LINE, W * 2); for (const [d, f] of list) add(d, f); }; // one outline round many shapes
  const LEN = he ? 58 : 54, px = q.hipX, py = -q.hip, tilt = q.lean * RAD, body = (x, y) => [px + x * Math.cos(tilt) - y * Math.sin(tilt), py + x * Math.sin(tilt) + y * Math.cos(tilt)];
  const wide = w => w * (.62 + .38 * Math.abs(co)); // seen from the side, a body is narrower but not flat

  // the board. Turned away from us it looks shorter
  const bc = Math.cos(q.br * RAD), bs = Math.sin(q.br * RAD), short = (co < 0 ? -1 : 1) * Math.max(.24, Math.abs(co)), onBoard = (u, up = 0) => [q.bx + u * short * bc + up * bs, q.by - 5 + u * short * bs - up * bc];
  const board = () => inside(q.bx, q.by - 5, q.br, 1, () => { // seen a little from above: the deck they stand on, and the edge under it
    const x = v => n(v * short), deck = `M${x(-67)} -11C${x(-63)} -5 ${x(-55)} -4 ${x(-46)} -4H${x(46)}C${x(55)} -4 ${x(63)} -5 ${x(67)} -11C${x(71)} -5 ${x(64)} 1 ${x(56)} 3.500Q${x(51)} 5 ${x(44)} 5H${x(-44)}Q${x(-51)} 5 ${x(-56)} 3.500C${x(-64)} 1 ${x(-71)} -5 ${x(-67)} -11Z`;
    add(deck, C.board, LINE, W * 1.7); add(deck, C.board); for (const v of [-1, 1]) add(`M${x(v * 47)} -4L${x(v * 53)} -4L${x(v * 49)} 5L${x(v * 43)} 5Z`, C.board2); add(`M${x(-56)} 2.600Q${x(-51)} 4 ${x(-44)} 4H${x(44)}Q${x(51)} 4 ${x(56)} 2.600`, null, C.board2, 2.2);
  });
  // legs: hip, knee, ankle, and the boot that belongs to the same leg. The trousers end in a cuff over the boot
  const hw = (he ? 11 : 10) * co, legs = [-1, 1].map(s => {
    const [x, y] = onBoard(s * q.stance, 2), hx = px + s * hw, r = he ? 14 : 12.5, b = bend(hx, py, x, y - 19, 38, 38, [s * .5 * co + face * Math.abs(si) * .5, -.3]);
    const d = Math.hypot(b.x - b.jx, b.y - b.jy) || 1, ux = (b.x - b.jx) / d, uy = (b.y - b.jy) / d, k = r * .82, e = r * .8, P = (u, v) => `${n(b.jx + ux * u - uy * v)} ${n(b.jy + uy * u + ux * v)}`, end = d + 1;
    const shin = `M${P(0, -k)}L${P(end, -e)}Q${P(end + 4, 0)} ${P(end, e)}L${P(0, k)}Z`;
    return { s, far: s * si, y, cloth: [cap(hx, py, r, b.jx, b.jy, k), shin],
      boot() { const t = si * 9 + s * co * 2.5, w = 9.5 + Math.abs(si) * 3.5; inside(b.x, b.y, q.br, 1, () => { // the toe points where the figure faces
        const w1 = w + .8; group([[`M-8.500 -7H8.500L${n(8.8 + t * .25)} 12H${n(-8.8 + t * .25)}Z`, C.shoe], [`M${n(t - w)} 16C${n(t - w - .5)} 6 ${n(t - w * .55)} 4.500 ${n(t)} 4.500C${n(t + w * .55)} 4.500 ${n(t + w + .5)} 6 ${n(t + w)} 16Z`, C.shoe], [`M${n(t - w1)} 15H${n(t + w1)}V18Q${n(t + w1)} 19.500 ${n(t + w1 - 2)} 19.500H${n(t - w1 + 2)}Q${n(t - w1)} 19.500 ${n(t - w1)} 18Z`, C.sole]]);
        for (const [y, r] of [[10.5, w - .2], [1, 8.4]]) { const m = y > 5 ? t : t * .15, d = `M${n(m - r)} ${y + 1}Q${n(m)} ${y - 2.5} ${n(m + r)} ${y + 1}`; add(d, null, LINE, 6); add(d, null, C.strap || C.board2, 3); } // the bindings hold him to the board
      }); },
      folds() { add(`M${P(6, s * co * -k * .35)}L${P(d - 8, s * co * -e * .2)}`, null, C.legsShade, 3.4); ink(`M${P(end - 4.5, -e * .94)}Q${P(end - .5, 0)} ${P(end - 4.5, e * .94)}`, 2); } };
  }).sort((a, b) => Math.abs(si) > .15 ? b.far - a.far : a.y - b.y); // the far leg first, with its own boot: the near leg covers both
  const seat = () => { const w = Math.abs(hw) + (he ? 13.5 : 12); return `M${n(px - w)} ${n(py - 5)}H${n(px + w)}V${n(py + 5)}Q${n(px)} ${n(py + 13)} ${n(px - w)} ${n(py + 5)}Z`; };
  const trousers = () => {
    const front = Math.abs(si) < .55, all = l => l.cloth.map(d => [d, C.legs]);
    if (front) { for (const l of legs) l.boot(); group([...all(legs[0]), ...all(legs[1]), [seat(), C.legs]]); for (const l of legs) l.folds(); } // both legs grow out of the same hips
    else legs.forEach((l, i) => { l.boot(); group(i ? [...all(l), [seat(), C.legs]] : all(l)); l.folds(); });
  };

  // arms: shoulder, elbow, hand
  const arms = [-1, 1].map(s => {
    const L = s < 0, [x0, y0] = body(s * (he ? 25 : 18.5) * co - si * s * 1, -LEN + (he ? 9 : 8)), ru = he ? 9.6 : 7.6, rl = he ? 6.8 : 5.4;
    const grab = L ? q.gripL : q.gripR, [hx, hy] = onBoard(L ? q.gl : q.gr, 1), fx = x0 + (L ? q.handLx : q.handRx) * co, fy = y0 + (L ? q.handLy : q.handRy);
    const b = bend(x0, y0, fx + (hx - fx) * grab, fy + (hy - fy) * grab, 32, 32, [s * .4 * co - face * Math.abs(si) * .4, .3]), far = s * si > .2, k = L ? q.armL : q.armR;
    const e = Math.atan2(b.y - b.jy, b.x - b.jx) / RAD, kind = L ? q.handL : q.handR, held = hold[L ? 'L' : 'R'];
    at[L ? 'handL' : 'handR'] = [b.x, b.y];
    const upper = cap(x0, y0, ru, b.jx, b.jy, rl + 1), lower = cap(b.jx, b.jy, rl + 1, b.x, b.y, rl);
    const palm = () => { // the hand itself: 0,0 is the middle of the palm, the arm comes in from the left
      if (kind === 'grip') return;
      if (kind === 'point') { if (Math.cos(e * RAD) < 0) M = mul(M, [1, 0, 0, -1, 0, 0]); /* the finger stays on top when it points left */ group([[cap(3, 0, 7, 8, 1, 6.4), C.glove], [cap(9, -2.4, 2.8, 23, -2.4, 2.5), C.glove]]); add('M9 2.500h5M8 6h4.500', null, C.gloveShade, 1.8); return; }
      const up = e < 0 ? 1 : -1; group([[cap(2, 0, 6.2, 10, 0, 5.6), C.glove], [cap(3, up * s * -4, 2.8, 8, up * s * -9.500, 2.6), C.glove]]);
    };
    // Closed round something. We see the palm side: palm, then the thing, then the fingers that come round it and the thumb.
    const grip = () => {
      const a = held?.a ?? 0, k = he ? .74 : .66;
      inside(b.x, b.y, a, k, () => group([['M-7 -12C5 -14 13 -9 13 0C13 9 5 14 -7 12Z', C.glove]]));
      if (held) inside(b.x, b.y, a, 1, () => { for (const o of held.parts) add(o.d, o.f, o.s, o.w); });
      inside(b.x, b.y, a, k, () => { const turn = Math.cos((e - a) * RAD) > 0 ? -1 : 1, f = [[2, 12, -9.6], [0, 13.5, -3.2], [0, 13.5, 3.2], [2, 11, 9.4]].map(([u, v, y]) => cap(-turn * u * -1, y, 3.3, -turn * v * -1, y, 3.3)); group(f.map(d => [d, C.glove])); for (const y of [-6.4, 0, 6.3]) ink(`M${turn * 1} ${y}H${turn * 14}`, 1.8); add(cap(-turn * 7, -9, 3.6, turn * 1, -10.500, 3.4), C.glove, LINE, 2.6); });
    };
    const hand = () => kind === 'grip' ? grip() : inside(b.x, b.y, e, 1, palm);
    return { s, x0, y0, b, k: k !== 'auto' ? k : far ? 'back' : 'mid', upper, lower, ru, rl, hand,
      whole() { if (kind !== 'grip') hand(); group([[upper, C.top], [lower, C.top]]); cuff(this); if (kind === 'grip') hand(); } };
  });
  const cuff = a => { const { jx, jy, x, y } = a.b, d = Math.hypot(x - jx, y - jy) || 1, ux = (x - jx) / d, uy = (y - jy) / d, r = a.rl; add(`M${n(x - ux * 5 - uy * r)} ${n(y - uy * 5 + ux * r)}L${n(x - ux * 5 + uy * r)} ${n(y - uy * 5 - ux * r)}`, null, C.topShade, 3); };

  const sh = wide(he ? 29 : 21), wa = wide(he ? 21 : 16.5), hi = wide(he ? 26.5 : 24), T = -LEN;
  const torso = `M0 ${T - 2}C${n(sh * .5)} ${T - 2} ${n(sh)} ${T} ${n(sh)} ${T + 12}C${n(sh)} ${T + 24} ${n(wa)} -28 ${n(wa)} -20C${n(wa)} -10 ${n(hi)} -6 ${n(hi)} 9Q0 17 ${n(-hi)} 9C${n(-hi)} -6 ${n(-wa)} -10 ${n(-wa)} -20C${n(-wa)} -28 ${n(-sh)} ${T + 24} ${n(-sh)} ${T + 12}C${n(-sh)} ${T} ${n(-sh * .5)} ${T - 2} 0 ${T - 2}Z`;
  const [nx, ny] = body(si * 2, T - 1), headAt = fn => inside(nx, ny, q.lean * .4 + q.head, 1, fn);
  const lock = (x, y, w, tx, ty) => { const s = Math.sign(x) || 1, a = -s * q.hairUp * 1.3 * RAD, vx = tx - x, vy = ty - y, ex = x + vx * Math.cos(a) - vy * Math.sin(a) + q.hairX, ey = y + vx * Math.sin(a) + vy * Math.cos(a); return `M${x - w} ${y}Q${n((x + ex) / 2 - w - s * 3)} ${n((y + ey) / 2)} ${n(ex)} ${n(ey)}Q${n((x + ex) / 2 + w - s * 3)} ${n((y + ey) / 2)} ${x + w} ${y}Z`; };

  // what is on the jacket. Widths follow the body, so it reaches the edge in every pose
  const edge = y => { const u = (y - T) / -T; return u < .3 ? sh : u < .62 ? sh + (wa - sh) * (u - .3) / .32 : wa + (hi - wa) * Math.max(0, (u - .7) / .3); }, backs = co < -.15;
  const late = C.deco === 'tie' || C.deco === 'medal';
  const deco = () => {
    const c = C.decoC, bar = (y, w) => add(`M${n(-edge(y) + 1)} ${y - 2}Q0 ${y + 5} ${n(edge(y) - 1)} ${y - 2}`, null, c, w), up = [-46, -36, -26, -16, -6];
    if (C.deco === 'stripes') for (const y of [-38, -22, -6]) bar(y, 7.5);
    else if (C.deco === 'checks') { for (const y of up) bar(y, 2.6); for (const u of [-.55, 0, .55]) add(`M${n(sh * u)} ${T + 3}Q${n(wa * u)} -20 ${n(hi * u)} 6`, null, c, 2.6); }
    else if (C.deco === 'zigzag') { const w = edge(-30) - 2; add(`M${n(-w)} -28L${n(-w * .6)} -36L${n(-w * .2)} -26L${n(w * .2)} -36L${n(w * .6)} -26L${n(w)} -34`, null, c, 5); }
    else if (C.deco === 'dots') for (const [u, y] of [[-.55, -42], [.1, -45], [.6, -36], [-.2, -32], [.35, -22], [-.55, -18], [-.05, -8], [.65, -7]]) add(circ(u * edge(y), y, 3), c);
    else if (backs) return;
    else if (C.deco === 'pearls') for (const [x, y] of [[-10, -50], [-6, -45], [0, -43], [6, -45], [10, -50]]) add(circ(x * (.6 + .4 * co) + si * 4, y, 3), '#fffdf4', LINE, 2.4);
    else if (C.deco === 'panel') { const x = si * 5; add(`M${n(x - 9)} -34h18v13h-18Z`, '#5a6390', LINE, 3); add(circ(x - 4, -28, 2.2), '#ffe14d'); add(circ(x + 4, -28, 2.2), c); }
    else if (C.deco === 'spark') { const x = si * 5; add(`M${n(x)} -46L${n(x + 4)} -34L${n(x + 14)} -30L${n(x + 4)} -26L${n(x)} -14L${n(x - 4)} -26L${n(x - 14)} -30L${n(x - 4)} -34Z`, c, LINE, 3); }
    else if (C.deco === 'belly') { add(circ(si * 5, -16, wa * .62, 16), C.topShade); }
    else if (C.deco === 'tie') { const x = si * 6; add(`M${n(x - 11)} ${T + 1}L${n(x)} -22L${n(x + 11)} ${T + 1}Z`, '#fff', LINE, 2.6); add(`M${n(x)} -46L${n(x - 9)} -51V-41ZM${n(x)} -46L${n(x + 9)} -51V-41Z`, c, LINE, 3); add(circ(x, -14, 1.8) + circ(x, -7, 1.8), '#fff'); }
    else if (C.deco === 'medal') { const x = si * 5; add(`M${n(x - 12)} ${T + 1}L${n(x)} -28L${n(x + 12)} ${T + 1}`, null, LINE, 7); add(`M${n(x - 12)} ${T + 1}L${n(x)} -28L${n(x + 12)} ${T + 1}`, null, c, 4); add(circ(x, -24, 7.5), '#fff3b8', LINE, 3); }
  };
  // everything is drawn round the hips when the figure turns over (rot)
  const all = () => {
    if (C.long) headAt(() => { const h = -si * 9; group([[circ(h, -32, 28, 27), C.hair], ...[[-14, -31, 12, -31, 22], [14, -31, 12, 31, 22], [-5, -26, 12, -14, 33], [5, -26, 12, 14, 33]].map(([x, y, w, a, b]) => [lock(x + h, y, w, a * (.6 + .4 * co) + h * 1.6, b), C.hair])]); });
    for (const a of arms) if (a.k === 'back') a.whole();
    board(); trousers();
    // the neck, the body and the upper arms share one outline, so the arms grow out of the shoulders
    const mid = arms.filter(a => a.k === 'mid'); const collar = !C.fur && !late && (backs || C.deco !== 'pearls'), low = collar ? -4 : 6; headAt(() => add(cap(0, -14, he ? 9 : 6.4, 0, low, he ? 10.5 : 7), LINE, LINE, W * 2));
    for (const a of mid) add(a.upper, LINE, LINE, W * 2); inside(px, py, q.lean, 1, () => { add(torso, LINE, LINE, W * 2); add(torso, C.top); add(`M${n(hi * .3)} 12.700Q${n(hi * .8)} 11.500 ${n(hi)} 9C${n(hi)} -6 ${n(wa)} -10 ${n(wa)} -20C${n(wa)} -28 ${n(sh)} ${T + 24} ${n(sh)} ${T + 12}Q${n(wa * .6)} -26 ${n(hi * .3)} 12.700Z`, C.topShade); if (!C.fur) ink(`M${n(-hi * .985)} 3.500Q0 11 ${n(hi * .985)} 3.500`, 2.4); if (!late) deco(); });
    headAt(() => { add(cap(0, -14, he ? 9 : 6.4, 0, low, he ? 10.5 : 7), C.skin); add(`M${he ? -9 : -6} -9Q0 1 ${he ? 9 : 6} -9V-14H${he ? -9 : -6}Z`, C.skinShade); });
    if (collar) headAt(() => { const u = he ? 13 : 10, d = `M${-u} -8Q0 -1 ${u} -8L${u + 2} 3Q0 11 ${-u - 2} 3Z`; add(d, C.topShade, LINE, W * 1.2); add(d, C.topShade); });
    if (late) inside(px, py, q.lean, 1, deco);
    for (const a of mid) { // then only the inner edge of the upper arm is inked, and the forearm, which can cross the body, gets a whole outline
      const { jx, jy } = a.b, d = Math.hypot(jx - a.x0, jy - a.y0) || 1, ux = (jx - a.x0) / d, uy = (jy - a.y0) / d, i = -a.s * Math.sign(ux * 0 + uy || 1), e = u => { const r = a.ru + (a.rl + 1 - a.ru) * u + 1.8; return `${n(a.x0 + ux * d * u - uy * r * -i * Math.sign(uy || 1))} ${n(a.y0 + uy * d * u + ux * r * -i * Math.sign(uy || 1))}`; };
      if (a.b && a.lower) { const grip = (a.s < 0 ? q.handL : q.handR) === 'grip'; if (!grip) a.hand(); add(a.lower, LINE, LINE, W * 2); add(a.upper, C.top); add(a.lower, C.top); ink(`M${e(.42)}L${e(1)}`, W); cuff(a); a.late = grip; }
    }
    headAt(() => {
      const k = si * 9, eye = -26, r = he ? 25 : 24; at.head = spot(k * .4, -30); at.crown = spot(-k * .2, -59);
      const skull = `M${-r} -34C${-r} -62 ${r} -62 ${r} -34C${r} -19 ${n((he ? 17 : 13) + k * .5)} -6 ${n(k * .7)} -5C${n((he ? -17 : -13) + k * .5)} -6 ${-r} -19 ${-r} -34Z`;
      for (const s of [-1, 1]) if (s * si < .5 && !C.fur) { add(circ(s * (r + 1) * (s * si < -.5 ? .25 : 1) - k * .3, -29, 4.6, 6), C.skin, LINE, W); }
      add(skull, C.skin, LINE, W * 2); add(skull, C.skin);
      add(`M${r - 1} -32C${r - 1} -20 ${n((he ? 17 : 13) + k * .5)} -7 ${n(k * .7)} -6Q${r - 8} -13 ${r - 6} -34Z`, C.skinShade);
      if (Math.abs(si) > .5 && !C.long && !backs) { add(circ(-face * 13, -29, 4.6, 6), C.skin, LINE, 2.8); add(`M${-face * 14} -31q${face * 3} 2 0 5`, null, C.skinShade, 2); } // the ear we see from the side
      if (!backs) {
        if (C.blush) for (const s of [-1, 1]) add(circ(k * 1.1 + s * 13 * (.5 + .5 * co), -16, 4, 2.8), C.blush);
        add(`M${n(k * 1.35 - 2)} -18q2.500 2 4.500 0`, null, C.skinShade, 2.6);
        const X = k * 1.1, Y = -11.5; if (C.beard) { const d = `M${-r + 1} -26Q${n(-r * .7 + k * .5)} -18 ${n(X - 8)} -17Q${n(X)} -20 ${n(X + 8)} -17Q${n(r * .7 + k * .5)} -18 ${r - 1} -26C${r} -8 ${n(12 + k * .5)} 3 ${n(k * .7)} 3C${n(-12 + k * .5)} 3 ${-r} -8 ${-r + 1} -26Z`; add(d, C.beard, LINE, W * .8); }
        const lip = C.beard ? '#ffe1c8' : LINE; if (q.mouth === 'smile') add(`M${n(X - 6)} ${Y - 1}q6 5.500 12 0`, null, lip, 2.8); else if (q.mouth === 'open') { add(`M${n(X - 7)} ${Y - 2.500}h14q0 9 -7 9t-7 -9Z`, '#6b0f2f', LINE, 2.6); add(`M${n(X - 5)} ${Y - 1.400}h10v2h-10Z`, '#fff'); } else if (q.mouth === 'grit') { add(`M${n(X - 7)} ${Y - 3}h14v6h-14Z`, '#fff', LINE, 2.6); ink(`M${n(X - 2.4)} ${Y - 3}v6M${n(X + 2.4)} ${Y - 3}v6`, 1.4); } else add(circ(X, Y, 3.6, 4.6), '#6b0f2f', LINE, 2.6);
        if (C.fur && q.mouth !== 'oh') add(`M${n(X - 7)} ${Y + 1}l2 -6 2.500 5ZM${n(X + 7)} ${Y + 1}l-2 -6 -2.500 5Z`, '#fff', LINE, 1.6);
      }
      const h = -si * 5, hat = C.hat, bare = hat === 'none' || hat === 'band' || hat === 'crown';
      const shag = `M${-r - 2} -26L${-r - 7} -36L${-r - 3} -40L${-r - 7} -51L${-r + 2} -53L${-r + 3} -63L${-r + 13} -59L-3 -69L5 -60L${r - 12} -65L${r - 7} -56L${r + 4} -56L${r + 2} -46L${r + 7} -40L${r + 3} -36L${r + 6} -26L${r - 4} -36L${n(12 + k)} -45L${n(4 + k)} -39L${n(-4 + k)} -46L${n(-12 + k)} -39L${-r + 4} -40Z`;
      const top = C.long ? `M${-r - 2} -30C${-r - 5} -70 ${r + 5} -70 ${r + 2} -30Q${n(r - 5 + h)} -44 ${n(4 + k)} -48Q${n(-14 + k)} -40 ${-r - 2} -30Z` : `M${-r - 1} -34C${-r - 6} -70 ${r + 6} -72 ${r + 1} -34Q${r - 3} -44 ${n(12 + k)} -47L${n(5 + k)} -42L${n(-3 + k)} -48L${n(-11 + k)} -42Q${-r + 3} -44 ${-r - 1} -34Z`;
      if (C.bun && bare) add(circ(h * 2, -65, 11, 10), C.hair, LINE, W * 1.6), add(circ(h * 2, -65, 11, 10), C.hair), ink(`M${n(h * 2 - 6)} -66q6 -6 12 0`, 2);
      if (C.fur && hat !== 'space') { if (bare) for (const s of [-1, 1]) add(`M${s * (r - 11)} -57Q${s * (r - 1)} -62 ${s * (r + 1)} -76Q${s * (r + 11)} -62 ${s * (r + 2)} -48Z`, '#8d7fa8', LINE, W); }
      const cover = C.fur ? shag : top; if (backs) { const nape = `M${-r - 1} -36C${-r - 6} -70 ${r + 6} -70 ${r + 1} -36L${r - 1} -16Q0 ${C.long ? 4 : -4} ${-r + 1} -16Z`; add(nape, C.hair, LINE, W * 1.6); add(nape, C.hair); }
      if (hat !== 'space') { add(cover, C.hair, LINE, W * 1.6); add(cover, C.hair); } if (bare && !C.fur) add(`M${n(-13 + h)} -56Q${n(-3 + h)} -63 ${n(8 + h)} -60`, null, C.hairLight, 3.4);
      // goggles: the strap all the way round, the glass only when he looks our way
      add(`M${-r - 1} -31Q0 -27 ${r + 1} -31`, null, LINE, 10); add(`M${-r} -31Q0 -27 ${r} -31`, null, C.hatC === '#2c2744' ? '#6a638f' : C.hatC, 5.5);
      if (!backs) { const x = k * 1.2, w = 20 * (.5 + .5 * Math.max(0, co)); const g = `M${n(x - w)} -35Q${n(x)} -41 ${n(x + w)} -35Q${n(x + w + 1)} -21 ${n(x + w * .55)} -20Q${n(x + 2)} -20 ${n(x)} -23.500Q${n(x - 2)} -20 ${n(x - w * .55)} -20Q${n(x - w - 1)} -21 ${n(x - w)} -35Z`; add(g, '#fffdf8', LINE, W * 1.3 + 3); add(g, null, '#fffdf8', 4); add(g, C.lens); add(`M${n(x - w * .6)} -25L${n(x - w * .2)} -34M${n(x - w * .22)} -25L${n(x + w * .02)} -31`, null, '#ffffffb8', 2.8); }
      const H = (d, f, w = W * 1.5) => { add(d, f, LINE, w); add(d, f); }, dome = `M${-r - 2} -38C${-r - 7} -73 ${r + 7} -73 ${r + 2} -38Q0 -46 ${-r - 2} -38Z`, cuff = `M${-r - 3} -45Q0 -54 ${r + 3} -45L${r + 3} -36Q0 -44 ${-r - 3} -36Z`;
      if (hat === 'pom') { H(circ(h * 1.5, -72, 8.5), C.hatC2); H(dome, C.hatC); H(cuff, C.hatC2); }
      else if (hat === 'cuff') { H(dome, C.hatC); H(cuff, C.hatC2); for (const u of [-16, -8, 0, 8, 16]) ink(`M${u} -47v6`, 1.8); }
      else if (hat === 'helmet') { H(dome.replace('Z', `Z`), C.hatC); add(`M${n(-7 + h)} -64Q${n(-6 + k)} -54 ${n(-5 + k)} -45H${n(5 + k)}Q${n(6 + k)} -54 ${n(7 + h)} -64Q${n(h)} -66 ${n(-7 + h)} -64Z`, C.hatC2); for (const s of [-1, 1]) if (s * si < .5) H(circ(s * (r + 1) * (s * si < -.5 ? .4 : 1), -29, 6, 8.5), C.hatC, W); }
      else if (hat === 'bee') { for (const s of [-1, 1]) { ink(`M${n(s * 8 + h)} -62Q${n(s * 10 + h)} -76 ${n(s * 17 + h)} -78`, 3.4); H(circ(s * 18 + h, -79, 5), C.hatC2, W); } H(dome, C.hatC); H(cuff, C.hatC2); }
      else if (hat === 'top') { H(`M${-r + 5} -50L${-r + 2} -86Q0 -92 ${r - 2} -86L${r - 5} -50Z`, C.hatC); add(`M${-r + 6} -58Q0 -53 ${r - 6} -58L${r - 6} -51H${-r + 6}Z`, C.hatC2); H(`M${-r - 9} -50Q0 -60 ${r + 9} -50Q0 -38 ${-r - 9} -50Z`, C.hatC); }
      else if (hat === 'band') { H(`M${-r - 2} -46Q0 -55 ${r + 2} -46L${r + 3} -38Q0 -46 ${-r - 3} -38Z`, C.hatC); }
      else if (hat === 'night') { H(`M${-r - 2} -40C${-r - 4} -72 ${n(h - 6)} -86 ${n(h + 14)} -80Q${r + 16} -72 ${r + 14} -46Q${r + 8} -60 ${r + 2} -56V-40Z`, C.hatC); H(circ(r + 14, -42, 7), C.hatC2, W); H(cuff, C.hatC2); }
      else if (hat === 'ball') { H(dome, C.hatC); add(`M${-r + 1} -52Q0 -58 ${r - 1} -52M${-r + 6} -61Q0 -66 ${r - 6} -61M-12 -42Q-13 -58 -5 -66M0 -44V-67M12 -42Q13 -58 5 -66`, null, '#7d86c9', 2); add(`M-9 -57h6v-5h-6ZM4 -47h6v-5h-6Z`, '#ffffff'); H(cuff, C.hatC2); }
      else if (hat === 'space') { const out = `M0 -72A38 37 0 0 1 0 2A38 37 0 0 1 0 -72Z`, x = k * .9, w = 25 * (.6 + .4 * Math.max(0, co)); if (backs) H(out, C.hatC); else { const d = out + `M${n(x)} -53C${n(x - w * 1.25)} -53 ${n(x - w * 1.25)} -5 ${n(x)} -5C${n(x + w * 1.25)} -5 ${n(x + w * 1.25)} -53 ${n(x)} -53Z`; H(d, C.hatC, W * 1.2); add(`M-26 -52Q-20 -62 -10 -65`, null, C.hatC2, 5); } }
      else if (hat === 'crown') { H(`M${-r + 2} -50L${-r - 1} -73L${-r + 13} -62L0 -78L${r - 13} -62L${r + 1} -73L${r - 2} -50Q0 -57 ${-r + 2} -50Z`, C.hatC); add(circ(0, -61, 3.6), C.hatC2, LINE, 2); }
    });
    for (const a of mid) if (a.late) a.hand();
    for (const a of arms) if (a.k === 'front') a.whole();
  };
  inside(px, py, q.rot, 1, () => { M = mul(M, [1, 0, 0, 1, -px, -py]); for (const k of ['handL', 'handR']) at[k] = spot(...at[k]); at.hip = spot(px, py); all(); });
  return { parts, at };
}

// Feet at x,y. Returns where the hands, head and hips are on the canvas you draw on.
export function draw(c, pose, x, y, height, opt) {
  const { parts, at } = build(pose, opt), k = height / TALL; c.save(); c.translate(x, y); c.scale(k, k); c.lineJoin = c.lineCap = 'round';
  for (const o of parts) { c.save(); c.transform(...o.m); const q = P(o.d); if (o.s) { c.strokeStyle = o.s; c.lineWidth = o.w; c.stroke(q); } if (o.f) { c.fillStyle = o.f; c.fill(q); } c.restore(); }
  c.restore(); return Object.fromEntries(Object.entries(at).map(([id, [u, v]]) => [id, [x + u * k, y + v * k]]));
}

// The same drawing as SVG, for icons, share images and pages
export function svg(pose, opt = {}) {
  const [x, y, w, h] = opt.box || [-90, -215, 180, 230];
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${x} ${y} ${w} ${h}" stroke-linejoin="round" stroke-linecap="round">${opt.under || ''}${build(pose, opt).parts.map(o => `<path d="${o.d}" fill="${o.f || 'none'}"${o.s ? ` stroke="${o.s}" stroke-width="${o.w}"` : ''}${o.m.every((v, i) => v === [1, 0, 0, 1, 0, 0][i]) ? '' : ` transform="matrix(${o.m.map(n).join(' ')})"`}/>`).join('')}</svg>`;
}
// Things in the hand. The parts are { d, f, s, w }, round 0,0 = the middle of the fist
export const PROPS = {
  sitdown: { // knitting: a needle in each hand, and a scarf that grows
    L: { a: 0, parts: [{ d: 'M-9 9L18 -24', s: LINE, w: 6 }, { d: 'M-9 9L18 -24', s: '#ffe14d', w: 2.8 }] },
    R: { a: 0, parts: [{ d: 'M-15 -8H3V24L-1 30L-5 25L-9 31L-15 25Z', f: '#35c9e8', s: LINE, w: 4 }, { d: 'M-14 2H2M-14 12H2M-14 21H2', s: '#fff3e0', w: 3 }, { d: 'M9 9L-18 -24', s: LINE, w: 6 }, { d: 'M9 9L-18 -24', s: '#ffe14d', w: 2.8 }] } },
  tea: { R: { a: 0, parts: [{ d: 'M8 -12q15 1 11 11q-3 7 -13 7', s: LINE, w: 8 }, { d: 'M8 -12q15 1 11 11q-3 7 -13 7', s: '#fffdf8', w: 3.5 }, { d: 'M-15 -20H13L9 10H-11Z', f: '#fffdf8', s: LINE, w: 4 }, { d: 'M-15 -20H13L12 -14H-14Z', f: '#a5562c' }, { d: 'M-6 -28q-5 -6 0 -12t0 -11M5 -28q-5 -6 0 -12t0 -11', s: '#ffffffcc', w: 3 }] } },
  selfie: { R: { a: 14, parts: [{ d: 'M-9 -27Q-9 -30 -6 -30H8Q11 -30 11 -27V12Q11 15 8 15H-6Q-9 15 -9 12Z', f: '#2b2140', s: LINE, w: 4 }, { d: 'M-5.500 -25H7.500V8H-5.500Z', f: '#7fe0ff' }] } }
};
