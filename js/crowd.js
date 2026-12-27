// The people along the pipe: how they look, and how they react to what he does. people.js decides who they are.
// Each person in each mood is drawn once and kept as a small picture, so that a whole crowd costs next to nothing.
import { LIE } from './sim.js';
import { person as born } from './people.js';
import { Stamps } from './stamps.js';
import { INK, shape, flat, line, oval } from './art.js';
// Where the hands are and what the face does in each mood: left x, y, right x, y (a body 100 tall)
const MOODS = {
  watch: { l: [-17, -33], r: [17, -33], mouth: 'smile' },
  chat: { l: [-17, -33], r: [15, -52], mouth: 'talk' },
  clapA: { l: [-11, -53], r: [11, -57], mouth: 'grin' },
  clapB: { l: [-2.5, -55], r: [3, -57], mouth: 'grin', snap: 1 },
  cheer: { l: [-25, -103], r: [25, -105], mouth: 'shout', brow: 2 },
  awe: { l: [-14, -73], r: [14, -73], mouth: 'gape', brow: 4 },
  point: { l: [-16, -36], r: [30, -88], mouth: 'gape', brow: 4 },
  ouch: { l: [-8, -71], r: [8, -71], mouth: 'grit', brow: -2, squint: 1 }
};

function person(c, P, mood, dim) {
  const gap = P.gap, eye = P.eye;
  const M = MOODS[mood], D = col => dim(col), W = P.w * 14, head = -80, coat = D(P.coat[1]), second = D(P.coat[2]), skin = D(P.skin), hair = D(P.hair[1]), style = P.hair[0], under = !!P.hat && !['band', 'ears', 'party'].includes(P.hat[0]), E = 3.6; // under: the hat hides the top of the hair
  // hair that hangs behind
  if (style === 'long') shape(c, `M-14 ${head}Q-19 -58 -15 -50Q0 -44 15 -50Q19 -58 14 ${head}Z`, hair, E); if (style === 'pony') shape(c, `M9 ${head - 6}Q27 ${head - 4} 21 ${head + 24}Q15 ${head + 16} 9 ${head + 6}Z`, hair, E); if (style === 'locs') for (const x of [-13, -8, 8, 13]) shape(c, `M${x - 3} ${head}V${head + 24}Q${x} ${head + 29} ${x + 3} ${head + 24}V${head}Z`, hair, E); if (style === 'afro') { if (under) for (const q of [-1, 1]) oval(c, q * 13, head + 3, 8, 10, hair, E); else oval(c, 0, head - 4, 22, 21, hair, E); }
  // legs and boots
  shape(c, `M${-W * .82} -34L${-W * .8} -5H${-W * .1}L0 -22L${W * .1} -5H${W * .8}L${W * .82} -34Z`, D(P.legs), E); for (const s of [-1, 1]) shape(c, `M${s * W * .46 - 7} -7H${s * W * .46 + 7}V1Q${s * W * .46} 4 ${s * W * .46 - 7} 1Z`, D('#2f2a4a'), E);
  // the coat
  const body = `M${-W * .62} -64Q0 -70 ${W * .62} -64Q${W * 1.05} -58 ${W} -28Q0 -22 ${-W} -28Q${-W * 1.05} -58 ${-W * .62} -64Z`, across = (y, w, col) => line(c, `M${-W * .95} ${y}Q0 ${y + 5} ${W * .95} ${y}`, col, w); shape(c, body, coat, E);
  const kind = P.coat[0]; c.save(); c.clip(new Path2D(body));
  if (kind === 'puffer') for (const y of [-56, -47, -38]) across(y, 2.6, second); else if (kind === 'stripe') for (const y of [-55, -44, -33]) across(y, 5, second); else if (kind === 'two') { flat(c, `M-30 -48H30V-10H-30Z`, second); across(-48, 2.4, INK); } else if (kind === 'check') { for (const y of [-55, -45, -35]) across(y, 2.2, second); for (const x of [-9, 0, 9]) line(c, `M${x} -70V-20`, second, 2.2); } else if (kind === 'knit') { line(c, 'M-18 -46L-13 -52L-8 -46L-3 -52L2 -46L7 -52L12 -46L17 -52', second, 2.6); for (const x of [-12, -4, 4, 12]) oval(c, x, -39, 1.6, 1.6, second, 0); } else if (kind === 'parka') line(c, 'M0 -62V-24', INK, 2);
  flat(c, `M${W * .45} -66Q${W * 1.1} -58 ${W * 1.1} -24H${W * .55}Q${W * .8} -46 ${W * .45} -66Z`, 'rgba(20,14,60,.16)'); c.restore();
  if (kind === 'parka') shape(c, `M-15 -66Q0 -56 15 -66Q18 -60 13 -57Q0 -50 -13 -57Q-18 -60 -15 -66Z`, second, E * .8); if (P.scarf) { shape(c, `M-10 -67Q0 -61 10 -67L11 -60Q0 -54 -11 -60Z`, D(P.scarf), E * .8); shape(c, 'M4 -60L10 -44L4 -42L0 -58Z', D(P.scarf), E * .8); }
  // the head
  const r = (P.kid ? 14.5 : 13) * P.round; for (const s of [-1, 1]) oval(c, s * (r + .5), head + 1, 3, 4, skin, E); oval(c, 0, head, r, r + 1.5, skin, E); flat(c, `M${r * .55} ${head - 10}Q${r + 2} ${head} ${r * .3} ${head + r + 1}Q${r * .9} ${head} ${r * .55} ${head - 10}Z`, 'rgba(140,60,60,.16)');
  flat(c, `M-10 ${head + 5}a3 2.200 0 1 0 5 0a3 2.200 0 1 0 -5 0M5 ${head + 5}a3 2.200 0 1 0 5 0a3 2.200 0 1 0 -5 0`, 'rgba(255,80,90,.32)'); if (P.freckles) for (const [x, y] of [[-6, 3], [-3.5, 4.500], [6, 3], [3.5, 4.500]]) oval(c, x, head + y, .8, .8, 'rgba(150,70,40,.7)', 0);
  if (P.beard) flat(c, `M${-r} ${head + 1}Q${-r * .7} ${head + 5} -5 ${head + 4.500}Q0 ${head + 2.500} 5 ${head + 4.500}Q${r * .7} ${head + 5} ${r} ${head + 1}Q${r} ${head + r + 3} 0 ${head + r + 4}Q${-r} ${head + r + 3} ${-r} ${head + 1}Z`, D(P.beard)); if (P.stubble) flat(c, `M${-r + 2} ${head + 6}Q0 ${head + 3} ${r - 2} ${head + 6}Q${r - 3} ${head + r} 0 ${head + r + 1}Q${-r + 3} ${head + r} ${-r + 2} ${head + 6}Z`, 'rgba(90,60,50,.22)');
  const my = head + 7.5, mouth = M.mouth, lip = P.lips ? D(P.lips) : INK;
  if (mouth === 'gape') { oval(c, 0, my + 1, 4.4, 6, '#5e0d2a', 2.4); flat(c, `M-3 ${my + 4}a3 2 0 0 1 6 0a3 2.400 0 0 1 -6 0Z`, '#ff7a8c'); } else if (mouth === 'shout') { shape(c, `M-7 ${my - 3}H7Q7 ${my + 7} 0 ${my + 7.5}Q-7 ${my + 7} -7 ${my - 3}Z`, '#5e0d2a', 2.4); flat(c, `M-5.500 ${my - 2}H5.500V${my + .5}H-5.500Z`, '#fff'); flat(c, `M-3.500 ${my + 5}a3.500 2 0 0 1 7 0Q0 ${my + 8} -3.500 ${my + 5}Z`, '#ff7a8c'); }
  else if (mouth === 'grin') { shape(c, `M-6 ${my - 2}H6Q5 ${my + 4.500} 0 ${my + 4.500}Q-5 ${my + 4.500} -6 ${my - 2}Z`, '#fff', 2.2); } else if (mouth === 'grit') { shape(c, `M-5 ${my - 1.500}H5V${my + 3}H-5Z`, '#fff', 2.2); line(c, `M-1.700 ${my - 1.500}V${my + 3}M1.700 ${my - 1.500}V${my + 3}`, INK, 1); } else if (mouth === 'talk') oval(c, 0, my + .5, 3.2, 2.6, '#5e0d2a', 2); else line(c, `M-5 ${my - 1}Q0 ${my + 3.500} 5 ${my - 1}`, lip, 2.4);
  if (P.tache) shape(c, `M0 ${head + 3}Q-9 ${head + 2} -9 ${head + 7}Q-4 ${head + 7} 0 ${head + 5.500}Q4 ${head + 7} 9 ${head + 7}Q9 ${head + 2} 0 ${head + 3}Z`, D(P.tache), 1.8);
  oval(c, 0, head + 2.4, P.nose, P.nose * .8, 'rgba(150,60,50,.4)', 0);
  if (P.shades) { shape(c, `M-11.500 ${head - 6}H11.500Q12.500 ${head + 2} 6 ${head + 2.500}Q1.500 ${head + 2.500} 0 ${head - 1}Q-1.500 ${head + 2.500} -6 ${head + 2.500}Q-12.500 ${head + 2} -11.500 ${head - 6}Z`, D(P.shades), 2.8); line(c, `M-8 ${head - 3.500}l3 -1M3 ${head - 3.500}l3 -1`, '#ffffffc0', 1.8); }
  else { for (const s of [-1, 1]) { if (M.squint) line(c, `M${s * (gap + 3)} ${head - 5}L${s * (gap - 2.500)} ${head - 2.500}L${s * (gap + 3)} ${head}`, INK, 2.2); else oval(c, s * gap, head - 2.5, 3.3 * eye, (M.brow > 3 ? 4.6 : 3.9) * eye, '#ffffff', 1.8); const by = head - 9 - (M.brow || 0), tilt = s * (M.brow < 0 ? 1.4 : -.8); line(c, `M${s * gap - 3} ${by - tilt}Q${s * gap} ${by - 1.500} ${s * gap + 3} ${by + tilt}`, P.brows ? D(P.brows) : INK, P.lips ? 1.7 : 2.2); if (P.lips && !M.squint) line(c, `M${s * (gap + 2)} ${head - 5}l${s * 2.4} -1.800`, INK, 1.6); } }
  if (P.glasses) for (const s of [-1, 1]) { c.beginPath(); c.arc(s * Math.max(5.2, gap), head - 2.5, 5, 0, 7); c.lineWidth = 1.8; c.strokeStyle = INK; c.stroke(); }
  // hair on top
  const cap = `M${-r - 1} ${head + 1}Q${-r - 3} ${head - r - 5} 0 ${head - r - 5}Q${r + 3} ${head - r - 5} ${r + 1} ${head + 1}Q${r - 2} ${head - 8} 3 ${head - 9.500}Q-6 ${head - 8} ${-r - 1} ${head + 1}Z`;
  if (under && style !== 'bob' && style !== 'braids') { if (style !== 'bald') shape(c, cap, hair, E); if (style === 'curl') for (const q of [-1, 1]) oval(c, q * 13, head - 1, 4.6, 5.4, hair, E * .8); }
  else if (style === 'afro') shape(c, `M${-r - 3} ${head - 1}Q${-r - 8} ${head - r - 12} 0 ${head - r - 12}Q${r + 8} ${head - r - 12} ${r + 3} ${head - 1}Q${r - 2} ${head - 9} 0 ${head - 10}Q${-r + 2} ${head - 9} ${-r - 3} ${head - 1}Z`, hair, E);
  else if (style === 'curl') { for (const [x, y] of [[-13, -5], [-11, -12], [-4, -16], [4, -16], [11, -12], [13, -5]]) oval(c, x, head + y, 5.4, 5.4, hair, E); for (const [x, y] of [[-10, -8], [-4, -12], [4, -12], [10, -8]]) oval(c, x, head + y, 5, 4.4, hair, 0); } else if (style === 'bob') { shape(c, cap, hair, E); for (const s of [-1, 1]) shape(c, `M${s * (r - 1)} ${head - 7}Q${s * (r + 5)} ${head + 2} ${s * (r + 2)} ${head + 12}Q${s * (r - 3)} ${head + 11} ${s * (r - 2)} ${head - 1}Z`, hair, E * .8); }
  else if (style === 'braids') { shape(c, cap, hair, E); for (const s of [-1, 1]) for (const n of [0, 1, 2]) oval(c, s * (r + 2), head + 8 + n * 7, 3.8 - n * .4, 4.2, hair, 2.6); } else if (style === 'quiff') { shape(c, cap, hair, E); shape(c, `M-10 ${head - 10}Q-6 ${head - 27} 12 ${head - 22}Q15 ${head - 13} 9 ${head - 9}Z`, hair, E); } else if (style === 'bun') { oval(c, 0, head - r - 8, 7, 6.5, hair, E); shape(c, cap, hair, E); } else if (style === 'wrap') { shape(c, `M${-r - 2} ${head - 1}Q${-r - 5} ${head - r - 10} 2 ${head - r - 10}Q${r + 5} ${head - r - 8} ${r + 2} ${head - 1}Q0 ${head - 11} ${-r - 2} ${head - 1}Z`, hair, E); line(c, `M-11 ${head - 8}Q0 ${head - 17} 12 ${head - 15}`, D('#0f7a70'), 2.4); oval(c, 9, head - r - 7, 5, 4.5, hair, E * .8); } else if (style !== 'bald') { shape(c, cap, hair, E); }
  // hats
  if (P.hat) { const [k, a, b] = P.hat, A = D(a), B = D(b || a), dome = `M${-r - 2} ${head - 6}Q${-r - 3} ${head - r - 11} 0 ${head - r - 11}Q${r + 3} ${head - r - 11} ${r + 2} ${head - 6}Q0 ${head - 11} ${-r - 2} ${head - 6}Z`, fold = `M${-r - 3} ${head - 10}Q0 ${head - 16} ${r + 3} ${head - 10}V${head - 4}Q0 ${head - 10} ${-r - 3} ${head - 4}Z`;
    if (k === 'santa') { shape(c, `M${-r - 1} ${head - 9}Q-6 ${head - 34} 12 ${head - 30}Q${r + 10} ${head - 26} ${r + 9} ${head - 12}Q${r + 4} ${head - 20} ${r} ${head - 9}Z`, A, E); oval(c, r + 9, head - 10, 4.6, 4.6, B, E * .8); shape(c, fold, B, E * .8); } else if (k === 'party') { shape(c, `M-9 ${head - 11}L1 ${head - 38}L10 ${head - 12}Q0 ${head - 16} -9 ${head - 11}Z`, A, E); line(c, `M-5 ${head - 20}L6 ${head - 23}M-2 ${head - 28}L4 ${head - 30}`, B, 2.6); oval(c, 1, head - 38, 3.6, 3.6, B, 2.4); }
    else if (k === 'viking') { for (const q of [-1, 1]) shape(c, `M${q * (r - 1)} ${head - 14}Q${q * (r + 11)} ${head - 14} ${q * (r + 9)} ${head - 33}Q${q * (r + 3)} ${head - 22} ${q * (r - 5)} ${head - 21}Z`, D('#fff3dc'), E); shape(c, dome, D('#9aa3bd'), E); shape(c, fold, D('#c98f58'), E * .8); } else if (k === 'pom') { oval(c, 0, head - r - 14, 5.5, 5.5, B, E); shape(c, dome, A, E); shape(c, fold, B, E * .8); } else if (k === 'beanie') { shape(c, dome, A, E); shape(c, fold, B, E * .8); } else if (k === 'band') shape(c, `M${-r - 1.5} ${head - 12}Q0 ${head - 17} ${r + 1.5} ${head - 12}V${head - 6}Q0 ${head - 11} ${-r - 1.5} ${head - 6}Z`, A, E * .8);
    else if (k === 'ears') { line(c, `M${-r - 2} ${head}Q${-r - 1} ${head - r - 8} 0 ${head - r - 8}Q${r + 1} ${head - r - 8} ${r + 2} ${head}`, INK, 6); line(c, `M${-r - 2} ${head}Q${-r - 1} ${head - r - 8} 0 ${head - r - 8}Q${r + 1} ${head - r - 8} ${r + 2} ${head}`, A, 2.6); for (const s of [-1, 1]) oval(c, s * (r + 2), head + 1, 5, 6.5, A, E * .8); } else if (k === 'flat') { shape(c, `M${-r - 3} ${head - 8}Q-14 ${head - 24} 4 ${head - 23}Q${r + 4} ${head - 20} ${r + 3} ${head - 9}Q0 ${head - 14} ${-r - 3} ${head - 8}Z`, A, E); shape(c, `M-12 ${head - 11}Q0 ${head - 17} 12 ${head - 11}Q0 ${head - 7} -12 ${head - 11}Z`, B, E * .7); }
    else if (k === 'trapper') { shape(c, dome, A, E); shape(c, fold, B, E * .8); for (const s of [-1, 1]) shape(c, `M${s * (r - 1)} ${head - 7}L${s * (r + 6)} ${head - 5}L${s * (r + 5)} ${head + 13}Q${s * r} ${head + 15} ${s * (r - 1)} ${head + 6}Z`, B, E * .8); } else if (k === 'bear') { for (const s of [-1, 1]) { oval(c, s * 11, head - r - 6, 5.5, 5.5, A, E); oval(c, s * 11, head - r - 6, 2.6, 2.6, B, 0); } shape(c, `M${-r - 3} ${head + 3}Q${-r - 5} ${head - r - 9} 0 ${head - r - 9}Q${r + 5} ${head - r - 9} ${r + 3} ${head + 3}Q${r - 1} ${head - 10} 0 ${head - 10}Q${-r + 1} ${head - 10} ${-r - 3} ${head + 3}Z`, A, E); } }
  // arms last: they can be in front of the face
  for (const s of [-1, 1]) { const [x, y] = s < 0 ? M.l : M.r, sx = s * W * .86, sy = -58, up = y < -85, ex = (sx + x) / 2 + s * (up ? 7 : 8), ey = (sy + y) / 2 + (up ? 2 : 7), d = `M${sx} ${sy}Q${ex} ${ey} ${x} ${y}`; line(c, d, INK, 12.5); line(c, d, coat, 6.5); oval(c, x, y, 4.8, 5, D(P.mitt), 2.8); }
  if (P.mug && (mood === 'watch' || mood === 'chat')) { const [x, y] = [M.r[0] - 4, M.r[1] - (mood === 'watch' ? 1 : 3)]; shape(c, `M${x - 5} ${y - 9}H${x + 5}L${x + 4} ${y + 3}H${x - 4}Z`, '#ffffff', 2.4); flat(c, `M${x - 4} ${y - 8}H${x + 4}V${y - 6}H${x - 4}Z`, '#a5562c'); line(c, `M${x - 1} ${y - 13}q-3 -4 0 -7t0 -6`, '#ffffffb0', 1.8); }
  if (M.snap) line(c, 'M-12 -66L-16 -71M0 -68V-75M13 -66L17 -71', '#ffffff', 2.4);
}
function dog(c, P, mood, dim) { const fur = dim(P.fur), ear = dim(P.fur === '#3a3340' ? '#5a5064' : '#8a5530'), glad = mood !== 'watch' && mood !== 'chat' && mood !== 'ouch'; line(c, glad ? 'M-15 -20Q-27 -30 -23 -40' : 'M-15 -18Q-26 -18 -27 -26', INK, 9); line(c, glad ? 'M-15 -20Q-27 -30 -23 -40' : 'M-15 -18Q-26 -18 -27 -26', fur, 4.5); for (const x of [-11, -4, 8, 14]) shape(c, `M${x - 3} -14H${x + 3}V1H${x - 3}Z`, fur, 3); shape(c, 'M-17 -26Q0 -32 17 -28Q21 -14 15 -11H-15Q-20 -16 -17 -26Z', fur, 3.4); shape(c, 'M8 -31Q15 -27 22 -31L21 -25Q14 -21 8 -25Z', dim(P.collar), 2.6); oval(c, 16, -40, 11, 10.5, fur, 3.4); for (const s of [-1, 1]) shape(c, `M${16 + s * 7} -49Q${16 + s * 17} -50 ${16 + s * 14} -34Q${16 + s * 9} -36 ${16 + s * 7} -49Z`, ear, 3); oval(c, 17, -36, 5.5, 4.4, dim('#ffe9cf'), 0); oval(c, 17, -38.5, 2.4, 1.8, INK, 0); if (glad) { shape(c, 'M13.500 -34H20.500Q20 -27 17 -27Q14 -27 13.500 -34Z', '#ff7a8c', 1.8); } else line(c, 'M14 -33.500Q17 -31.500 20 -33.500', INK, 1.8); for (const x of [12, 21]) oval(c, x, -42.5, 1.7, 2.2, INK, 0); }

// ---- who stands where, and the pictures that are kept: sharp ones for those close by, small ones for the rest ----
const X = 44, UP = 132, DOWN = 7, folk = new Map(), near = new Stamps(150, X * 2, UP + DOWN, 1.7), far = new Stamps(620, X * 2, UP + DOWN, .85); let town = -1;
const keep = (map, key, max, make) => { let v = map.get(key); if (!v) { if (map.size >= max) map.delete(map.keys().next().value); map.set(key, v = make()); } return v; };
const who = n => keep(folk, n, 900, () => born(town, n));
// Drawing a new picture takes time, so only a few are made for each frame. The others keep the face they had a moment longer
let left = 0; const latest = new Map();
const PLAIN = { clapB: 'clapA', chat: 'watch', point: 'awe' }; // far away nobody sees the difference
function sprite(n, P, mood, tint, dim, size) {
  const set = size > .62 ? near : far; if (size < .4) mood = PLAIN[mood] || mood; const key = `${n} ${mood} ${tint}`;
  if (!set.has(key)) { const old = latest.get(n); if (left <= 0 && old?.set.has(old.key)) return old.set.get(old.key); left--; }
  if (latest.size > 400) latest.clear(); latest.set(n, { set, key });
  return set.get(key, c => { c.translate(X, UP); if (P.dog) dog(c, P, mood, dim); else person(c, P, mood, dim); });
}
export function visit(t, most = 4) { left = most; if (t !== town) { town = t; for (const m of [folk, near, far, latest]) m.clear(); } } // another town, other people. Called once for each frame

// What the crowd as a whole has to react to. Everyone answers a little sooner or later, see moodOf
export function buzz(s, joy) { const a = s.hang ? { t: s.hang.t, spin: true } : s.air; return { fall: !!s.by && s.rest < LIE, rest: s.rest || 0, joy, trick: a && (a.out || a.flip || a.spin || a.grab || a.did?.length) ? a.t : 0, high: a && a.h > 260 ? a.t : 0 }; }
export function moodOf(b, h, time) { // h: 0..1, the same for a person every time
  if (b.fall && b.rest > h * .35) return b.rest < 2 || h < .5 ? 'ouch' : 'watch'; const beat = Math.sin(time * (13 + h * 5) + h * 40) > 0;
  if (b.joy > h * .5) return b.joy > 1.1 && h < .62 ? 'cheer' : beat ? 'clapA' : 'clapB'; if (b.trick > .1 + h * .4 || b.high > .3 + h * .4) return h > .8 ? 'point' : 'awe';
  return h < .16 ? beat ? 'clapA' : 'clapB' : h > .86 && Math.sin(time * 1.3 + h * 60) > .2 ? 'chat' : 'watch';
}
// Number n at X,Y (feet), m times the size. to: where he is on the canvas, for the eyes to follow
export function fan(c, n, X0, Y0, m, { b, h, time, to, tint, dim }) {
  const P = who(n), mood = moodOf(b, h, time), k = P.h * m, lively = mood === 'cheer' ? Math.abs(Math.sin(time * (8 + h * 3) + h * 30)) * 15 : mood === 'clapA' || mood === 'clapB' ? Math.abs(Math.sin(time * 7 + h * 30)) * 3 : 0, sway = Math.sin(time * (1.1 + h) + h * 20) * (mood === 'cheer' ? .09 : .025);
  oval(c, X0 + 3 * k, Y0, 19 * k, 5 * k, 'rgba(20,14,60,.24)', 0); c.save(); c.translate(X0, Y0 - lively * k); c.rotate(sway); c.scale(k, k * (1 + Math.sin(time * 2.2 + h * 30) * .008)); c.drawImage(sprite(n, P, mood, tint, dim, k), -X, -UP, X * 2, UP + DOWN);
  if (!P.dog && !P.shades && mood !== 'ouch') { const dx = to.x - X0, dy = to.y - (Y0 - 80 * k), d = Math.hypot(dx, dy) || 1; c.fillStyle = INK; for (const q of [-1, 1]) { c.beginPath(); c.arc(q * P.gap + dx / d * 1.5, -82.5 + dy / d * 1.7, 1.9 * P.eye, 0, 7); c.fill(); } } c.restore();
}
