// The people along the pipe. Twenty of them, each with a face, hair and clothes of their own, and they react to what he does.
// Each person in each mood is drawn once and kept as a small picture, so that a whole crowd costs next to nothing.
import { INK, shape, flat, line, oval } from './art.js';
// h: height, w: width. hair: [style, colour]. hat: [style, colour, second colour]. coat: [style, colour, second colour]
const FOLK = [
  { h: 1, w: 1, skin: '#ffd0a8', hair: ['long', '#e8b23c'], hat: ['band', '#ff5a8f'], coat: ['puffer', '#ff5a8f', '#d93870'], legs: '#3a3f7a' },
  { h: 1.08, w: 1.12, skin: '#b9774a', hair: ['short', '#2a1a2e'], beard: '#2a1a2e', hat: ['beanie', '#ffcf2e', '#e5a412'], coat: ['parka', '#2f8f7f', '#f0dcb8'], legs: '#3b2a4a' },
  { h: .98, w: .96, skin: '#8a5534', hair: ['afro', '#2b1a22'], coat: ['two', '#ff8a2e', '#5b3fd0'], legs: '#2b2f66', scarf: '#ffe14d', lips: '#c4324f' },
  { h: .7, w: .86, kid: 1, skin: '#ffd9bd', hair: ['bob', '#c4482a'], hat: ['pom', '#3a7be0', '#ffffff'], coat: ['puffer', '#ffcf2e', '#e5a412'], legs: '#3a7be0', freckles: 1 },
  { h: .97, w: 1.06, old: 1, skin: '#ffd6bf', hair: ['bun', '#e6e4f2'], coat: ['knit', '#8d5bff', '#ffffff'], legs: '#6b4a5e', glasses: 1, lips: '#d1476a' },
  { h: 1.1, w: 1, skin: '#ffc793', hair: ['short', '#7a4a28'], hat: ['trapper', '#8a5a34', '#f0dcb8'], coat: ['check', '#d13b33', '#7a1a1e'], legs: '#3f5f94', stubble: 1 },
  { h: 1, w: .94, skin: '#e8ae7c', hair: ['pony', '#3b2320'], shades: '#ff7a3c', coat: ['stripe', '#1fc7b6', '#ffffff'], legs: '#28305f', lips: '#c4324f' },
  { h: 1.02, w: 1.24, skin: '#ffc9a3', hair: ['bald', '#b06a3a'], beard: '#b06a3a', coat: ['knit', '#2f5fc0', '#ffe9c9'], legs: '#4a3a2e' },
  { h: .74, w: .86, kid: 1, skin: '#9a6238', hair: ['curl', '#2a1a22'], hat: ['ears', '#ff5a4d'], coat: ['two', '#8dd63f', '#2f8f4f'], legs: '#5b3fd0' },
  { h: 1, w: 1, skin: '#f2c79a', hair: ['bob', '#1f1a2e'], coat: ['parka', '#f4f1ff', '#c9c2ea'], legs: '#c4324f', scarf: '#c4324f', lips: '#c4324f' },
  { h: 1.05, w: 1, skin: '#6f4229', hair: ['locs', '#241722'], hat: ['beanie', '#ff5a4d', '#c93434'], coat: ['puffer', '#3b2a78', '#291b5a'], legs: '#7a7f9e', beard: '#241722' },
  { h: 1.02, w: 1.04, old: 1, skin: '#ffd2b5', hair: ['short', '#d9d7e6'], tache: '#d9d7e6', hat: ['flat', '#6b7a3a', '#4e5a28'], coat: ['plain', '#7a5a3c', '#5d422a'], legs: '#3d3a4e', scarf: '#ffcf2e', glasses: 1 },
  { h: .98, w: .95, skin: '#ffd4b0', hair: ['braids', '#f0c04a'], hat: ['pom', '#ffffff', '#e8344e'], coat: ['knit', '#e8344e', '#ffffff'], legs: '#28305f', freckles: 1 },
  { h: 1.06, w: 1.02, skin: '#f0bd8a', hair: ['quiff', '#1f1a2e'], shades: '#35c9e8', coat: ['stripe', '#ff3fa4', '#ffe14d'], legs: '#1f1a2e' },
  { h: 1.01, w: 1.14, skin: '#a96d42', hair: ['long', '#2a1a22'], hat: ['beanie', '#8dd63f', '#5fa522'], coat: ['puffer', '#35a7e8', '#1f7fc0'], legs: '#2a1a4a', lips: '#b02a48' },
  { h: .66, w: .84, kid: 1, skin: '#ffdcc4', hair: ['short', '#e8b23c'], hat: ['bear', '#a86b3a', '#e9c9a0'], coat: ['plain', '#a86b3a', '#85502a'], legs: '#a86b3a' },
  { h: 1.03, w: .96, skin: '#ffcba4', hair: ['long', '#ff7fb8'], coat: ['check', '#5b6bd0', '#2f3a8a'], legs: '#3b3550', hat: ['ears', '#ffe14d'], lips: '#8d3bb0' },
  { h: 1.07, w: 1.1, skin: '#ffc18f', hair: ['curl', '#c4482a'], beard: '#c4482a', coat: ['two', '#ffe14d', '#e8344e'], legs: '#4a5a7a' },
  { h: .99, w: 1, skin: '#c98a5a', hair: ['wrap', '#1fa89a'], coat: ['parka', '#ffb52e', '#fff3e0'], legs: '#3b2a78', lips: '#b03a4a' },
  { h: 1, w: 1.02, old: 1, skin: '#8a5a3c', hair: ['curl', '#dcd9ea'], coat: ['stripe', '#c4324f', '#f0dcb8'], legs: '#4a3a5e', glasses: 1, lips: '#a02a44' }
];
export const COUNT = FOLK.length;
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
  const M = MOODS[mood], D = col => dim(col), W = P.w * 14, head = -80, coat = D(P.coat[1]), second = D(P.coat[2]), skin = D(P.skin), hair = D(P.hair[1]), style = P.hair[0], E = 3.6;
  // hair that hangs behind
  if (style === 'long') shape(c, `M-14 ${head}Q-19 -58 -15 -50Q0 -44 15 -50Q19 -58 14 ${head}Z`, hair, E); if (style === 'pony') shape(c, `M9 ${head - 6}Q27 ${head - 4} 21 ${head + 24}Q15 ${head + 16} 9 ${head + 6}Z`, hair, E); if (style === 'locs') for (const x of [-13, -8, 8, 13]) shape(c, `M${x - 3} ${head}V${head + 24}Q${x} ${head + 29} ${x + 3} ${head + 24}V${head}Z`, hair, E); if (style === 'afro') oval(c, 0, head - 4, 22, 21, hair, E);
  // legs and boots
  shape(c, `M${-W * .82} -34L${-W * .8} -5H${-W * .1}L0 -22L${W * .1} -5H${W * .8}L${W * .82} -34Z`, D(P.legs), E); for (const s of [-1, 1]) shape(c, `M${s * W * .46 - 7} -7H${s * W * .46 + 7}V1Q${s * W * .46} 4 ${s * W * .46 - 7} 1Z`, D('#2f2a4a'), E);
  // the coat
  const body = `M${-W * .62} -64Q0 -70 ${W * .62} -64Q${W * 1.05} -58 ${W} -28Q0 -22 ${-W} -28Q${-W * 1.05} -58 ${-W * .62} -64Z`, across = (y, w, col) => line(c, `M${-W * .95} ${y}Q0 ${y + 5} ${W * .95} ${y}`, col, w); shape(c, body, coat, E);
  const kind = P.coat[0]; c.save(); c.clip(new Path2D(body));
  if (kind === 'puffer') for (const y of [-56, -47, -38]) across(y, 2.6, second); else if (kind === 'stripe') for (const y of [-55, -44, -33]) across(y, 5, second); else if (kind === 'two') { flat(c, `M-30 -48H30V-10H-30Z`, second); across(-48, 2.4, INK); } else if (kind === 'check') { for (const y of [-55, -45, -35]) across(y, 2.2, second); for (const x of [-9, 0, 9]) line(c, `M${x} -70V-20`, second, 2.2); } else if (kind === 'knit') { line(c, 'M-18 -46L-13 -52L-8 -46L-3 -52L2 -46L7 -52L12 -46L17 -52', second, 2.6); for (const x of [-12, -4, 4, 12]) oval(c, x, -39, 1.6, 1.6, second, 0); } else if (kind === 'parka') line(c, 'M0 -62V-24', INK, 2);
  flat(c, `M${W * .45} -66Q${W * 1.1} -58 ${W * 1.1} -24H${W * .55}Q${W * .8} -46 ${W * .45} -66Z`, 'rgba(20,14,60,.16)'); c.restore();
  if (kind === 'parka') shape(c, `M-15 -66Q0 -56 15 -66Q18 -60 13 -57Q0 -50 -13 -57Q-18 -60 -15 -66Z`, second, E * .8); if (P.scarf) { shape(c, `M-10 -67Q0 -61 10 -67L11 -60Q0 -54 -11 -60Z`, D(P.scarf), E * .8); shape(c, 'M4 -60L10 -44L4 -42L0 -58Z', D(P.scarf), E * .8); }
  // the head
  const r = P.kid ? 14.5 : 13; for (const s of [-1, 1]) oval(c, s * (r + .5), head + 1, 3, 4, skin, E); oval(c, 0, head, r, r + 1.5, skin, E); flat(c, `M${r * .55} ${head - 10}Q${r + 2} ${head} ${r * .3} ${head + r + 1}Q${r * .9} ${head} ${r * .55} ${head - 10}Z`, 'rgba(140,60,60,.16)');
  flat(c, `M-10 ${head + 5}a3 2.200 0 1 0 5 0a3 2.200 0 1 0 -5 0M5 ${head + 5}a3 2.200 0 1 0 5 0a3 2.200 0 1 0 -5 0`, 'rgba(255,80,90,.32)'); if (P.freckles) for (const [x, y] of [[-6, 3], [-3.5, 4.500], [6, 3], [3.5, 4.500]]) oval(c, x, head + y, .8, .8, 'rgba(150,70,40,.7)', 0);
  if (P.beard) flat(c, `M${-r} ${head + 1}Q${-r * .7} ${head + 5} -5 ${head + 4.500}Q0 ${head + 2.500} 5 ${head + 4.500}Q${r * .7} ${head + 5} ${r} ${head + 1}Q${r} ${head + r + 3} 0 ${head + r + 4}Q${-r} ${head + r + 3} ${-r} ${head + 1}Z`, D(P.beard)); if (P.stubble) flat(c, `M${-r + 2} ${head + 6}Q0 ${head + 3} ${r - 2} ${head + 6}Q${r - 3} ${head + r} 0 ${head + r + 1}Q${-r + 3} ${head + r} ${-r + 2} ${head + 6}Z`, 'rgba(90,60,50,.22)');
  const my = head + 7.5, mouth = M.mouth, lip = P.lips ? D(P.lips) : INK;
  if (mouth === 'gape') { oval(c, 0, my + 1, 4.4, 6, '#5e0d2a', 2.4); flat(c, `M-3 ${my + 4}a3 2 0 0 1 6 0a3 2.400 0 0 1 -6 0Z`, '#ff7a8c'); } else if (mouth === 'shout') { shape(c, `M-7 ${my - 3}H7Q7 ${my + 7} 0 ${my + 7.5}Q-7 ${my + 7} -7 ${my - 3}Z`, '#5e0d2a', 2.4); flat(c, `M-5.500 ${my - 2}H5.500V${my + .5}H-5.500Z`, '#fff'); flat(c, `M-3.500 ${my + 5}a3.500 2 0 0 1 7 0Q0 ${my + 8} -3.500 ${my + 5}Z`, '#ff7a8c'); }
  else if (mouth === 'grin') { shape(c, `M-6 ${my - 2}H6Q5 ${my + 4.500} 0 ${my + 4.500}Q-5 ${my + 4.500} -6 ${my - 2}Z`, '#fff', 2.2); } else if (mouth === 'grit') { shape(c, `M-5 ${my - 1.500}H5V${my + 3}H-5Z`, '#fff', 2.2); line(c, `M-1.700 ${my - 1.500}V${my + 3}M1.700 ${my - 1.500}V${my + 3}`, INK, 1); } else if (mouth === 'talk') oval(c, 0, my + .5, 3.2, 2.6, '#5e0d2a', 2); else line(c, `M-5 ${my - 1}Q0 ${my + 3.500} 5 ${my - 1}`, lip, 2.4);
  if (P.tache) shape(c, `M0 ${head + 3}Q-9 ${head + 2} -9 ${head + 7}Q-4 ${head + 7} 0 ${head + 5.500}Q4 ${head + 7} 9 ${head + 7}Q9 ${head + 2} 0 ${head + 3}Z`, D(P.tache), 1.8);
  oval(c, 0, head + 2.4, 1.9, 1.5, 'rgba(150,60,50,.4)', 0);
  if (P.shades) { shape(c, `M-11.500 ${head - 6}H11.500Q12.500 ${head + 2} 6 ${head + 2.500}Q1.500 ${head + 2.500} 0 ${head - 1}Q-1.500 ${head + 2.500} -6 ${head + 2.500}Q-12.500 ${head + 2} -11.500 ${head - 6}Z`, D(P.shades), 2.8); line(c, `M-8 ${head - 3.500}l3 -1M3 ${head - 3.500}l3 -1`, '#ffffffc0', 1.8); }
  else { for (const s of [-1, 1]) { if (M.squint) line(c, `M${s * 5 - 3} ${head - 5 + (s > 0 ? 0 : 0)}L${s * 5 + 3 * -s + 0} ${head - 2.500}L${s * 5 + 3} ${head - 1}`, INK, 2.2); else oval(c, s * 5, head - 2.5, 3.3, M.brow > 3 ? 4.6 : 3.9, '#ffffff', 1.8); line(c, `M${s * 5 - 3} ${head - 9 - M_(M.brow) + (s < 0 ? .8 : -.8) * (M.brow < 0 ? -1.6 : 1)}Q${s * 5} ${head - 10.5 - M_(M.brow)} ${s * 5 + 3} ${head - 9 - M_(M.brow) + (s < 0 ? -.8 : .8) * (M.brow < 0 ? -1.6 : 1)}`, P.old ? '#b9b5cc' : INK, 2); if (P.lips && !M.squint) line(c, `M${s * 7} ${head - 5}l${s * 2.4} -1.800`, INK, 1.6); } }
  if (P.glasses) for (const s of [-1, 1]) { c.beginPath(); c.arc(s * 5.4, head - 2.5, 5.2, 0, 7); c.lineWidth = 1.8; c.strokeStyle = INK; c.stroke(); }
  // hair on top
  const cap = `M${-r - 1} ${head + 1}Q${-r - 3} ${head - r - 5} 0 ${head - r - 5}Q${r + 3} ${head - r - 5} ${r + 1} ${head + 1}Q${r - 2} ${head - 8} 3 ${head - 9.500}Q-6 ${head - 8} ${-r - 1} ${head + 1}Z`;
  if (style === 'afro') shape(c, `M${-r - 3} ${head - 1}Q${-r - 8} ${head - r - 12} 0 ${head - r - 12}Q${r + 8} ${head - r - 12} ${r + 3} ${head - 1}Q${r - 2} ${head - 9} 0 ${head - 10}Q${-r + 2} ${head - 9} ${-r - 3} ${head - 1}Z`, hair, E);
  else if (style === 'curl') { for (const [x, y] of [[-13, -5], [-11, -12], [-4, -16], [4, -16], [11, -12], [13, -5]]) oval(c, x, head + y, 5.4, 5.4, hair, E); for (const [x, y] of [[-10, -8], [-4, -12], [4, -12], [10, -8]]) oval(c, x, head + y, 5, 4.4, hair, 0); } else if (style === 'bob') { shape(c, cap, hair, E); for (const s of [-1, 1]) shape(c, `M${s * (r - 1)} ${head - 7}Q${s * (r + 5)} ${head + 2} ${s * (r + 2)} ${head + 12}Q${s * (r - 3)} ${head + 11} ${s * (r - 2)} ${head - 1}Z`, hair, E * .8); }
  else if (style === 'braids') { shape(c, cap, hair, E); for (const s of [-1, 1]) for (const n of [0, 1, 2]) oval(c, s * (r + 2), head + 8 + n * 7, 3.8 - n * .4, 4.2, hair, 2.6); } else if (style === 'quiff') { shape(c, cap, hair, E); shape(c, `M-10 ${head - 10}Q-6 ${head - 27} 12 ${head - 22}Q15 ${head - 13} 9 ${head - 9}Z`, hair, E); } else if (style === 'bun') { oval(c, 0, head - r - 8, 7, 6.5, hair, E); shape(c, cap, hair, E); } else if (style === 'wrap') { shape(c, `M${-r - 2} ${head - 1}Q${-r - 5} ${head - r - 10} 2 ${head - r - 10}Q${r + 5} ${head - r - 8} ${r + 2} ${head - 1}Q0 ${head - 11} ${-r - 2} ${head - 1}Z`, hair, E); line(c, `M-11 ${head - 8}Q0 ${head - 17} 12 ${head - 15}`, D('#0f7a70'), 2.4); oval(c, 9, head - r - 7, 5, 4.5, hair, E * .8); } else if (style !== 'bald') { shape(c, cap, hair, E); }
  // hats
  if (P.hat) { const [k, a, b] = P.hat, A = D(a), B = D(b || a), dome = `M${-r - 2} ${head - 6}Q${-r - 3} ${head - r - 11} 0 ${head - r - 11}Q${r + 3} ${head - r - 11} ${r + 2} ${head - 6}Q0 ${head - 11} ${-r - 2} ${head - 6}Z`, fold = `M${-r - 3} ${head - 10}Q0 ${head - 16} ${r + 3} ${head - 10}V${head - 4}Q0 ${head - 10} ${-r - 3} ${head - 4}Z`;
    if (k === 'pom') { oval(c, 0, head - r - 14, 5.5, 5.5, B, E); shape(c, dome, A, E); shape(c, fold, B, E * .8); } else if (k === 'beanie') { shape(c, dome, A, E); shape(c, fold, B, E * .8); } else if (k === 'band') shape(c, `M${-r - 1.5} ${head - 12}Q0 ${head - 17} ${r + 1.5} ${head - 12}V${head - 6}Q0 ${head - 11} ${-r - 1.5} ${head - 6}Z`, A, E * .8);
    else if (k === 'ears') { line(c, `M${-r - 2} ${head}Q${-r - 1} ${head - r - 8} 0 ${head - r - 8}Q${r + 1} ${head - r - 8} ${r + 2} ${head}`, INK, 6); line(c, `M${-r - 2} ${head}Q${-r - 1} ${head - r - 8} 0 ${head - r - 8}Q${r + 1} ${head - r - 8} ${r + 2} ${head}`, A, 2.6); for (const s of [-1, 1]) oval(c, s * (r + 2), head + 1, 5, 6.5, A, E * .8); } else if (k === 'flat') { shape(c, `M${-r - 3} ${head - 8}Q-14 ${head - 24} 4 ${head - 23}Q${r + 4} ${head - 20} ${r + 3} ${head - 9}Q0 ${head - 14} ${-r - 3} ${head - 8}Z`, A, E); shape(c, `M-12 ${head - 11}Q0 ${head - 17} 12 ${head - 11}Q0 ${head - 7} -12 ${head - 11}Z`, B, E * .7); }
    else if (k === 'trapper') { shape(c, dome, A, E); shape(c, fold, B, E * .8); for (const s of [-1, 1]) shape(c, `M${s * (r - 1)} ${head - 7}L${s * (r + 6)} ${head - 5}L${s * (r + 5)} ${head + 13}Q${s * r} ${head + 15} ${s * (r - 1)} ${head + 6}Z`, B, E * .8); } else if (k === 'bear') { for (const s of [-1, 1]) { oval(c, s * 11, head - r - 6, 5.5, 5.5, A, E); oval(c, s * 11, head - r - 6, 2.6, 2.6, B, 0); } shape(c, `M${-r - 3} ${head + 3}Q${-r - 5} ${head - r - 9} 0 ${head - r - 9}Q${r + 5} ${head - r - 9} ${r + 3} ${head + 3}Q${r - 1} ${head - 10} 0 ${head - 10}Q${-r + 1} ${head - 10} ${-r - 3} ${head + 3}Z`, A, E); } }
  // arms last: they can be in front of the face
  for (const s of [-1, 1]) { const [x, y] = s < 0 ? M.l : M.r, sx = s * W * .86, sy = -58, up = y < -85, ex = (sx + x) / 2 + s * (up ? 7 : 8), ey = (sy + y) / 2 + (up ? 2 : 7), d = `M${sx} ${sy}Q${ex} ${ey} ${x} ${y}`; line(c, d, INK, 12.5); line(c, d, coat, 6.5); oval(c, x, y, 4.8, 5, D(P.scarf || (P.hat && P.hat[1]) || '#ffffff'), 2.8); }
  if (M.snap) line(c, 'M-12 -66L-16 -71M0 -68V-75M13 -66L17 -71', '#ffffff', 2.4);
}
const M_ = v => v || 0;
function dog(c, mood, dim) { const fur = dim('#d99a55'), ear = dim('#8a5530'), glad = mood !== 'watch' && mood !== 'chat' && mood !== 'ouch'; line(c, glad ? 'M-15 -20Q-27 -30 -23 -40' : 'M-15 -18Q-26 -18 -27 -26', INK, 9); line(c, glad ? 'M-15 -20Q-27 -30 -23 -40' : 'M-15 -18Q-26 -18 -27 -26', fur, 4.5); for (const x of [-11, -4, 8, 14]) shape(c, `M${x - 3} -14H${x + 3}V1H${x - 3}Z`, fur, 3); shape(c, 'M-17 -26Q0 -32 17 -28Q21 -14 15 -11H-15Q-20 -16 -17 -26Z', fur, 3.4); shape(c, 'M8 -31Q15 -27 22 -31L21 -25Q14 -21 8 -25Z', dim('#e8344e'), 2.6); oval(c, 16, -40, 11, 10.5, fur, 3.4); for (const s of [-1, 1]) shape(c, `M${16 + s * 7} -49Q${16 + s * 17} -50 ${16 + s * 14} -34Q${16 + s * 9} -36 ${16 + s * 7} -49Z`, ear, 3); oval(c, 17, -36, 5.5, 4.4, dim('#ffe9cf'), 0); oval(c, 17, -38.5, 2.4, 1.8, INK, 0); if (glad) { shape(c, 'M13.500 -34H20.500Q20 -27 17 -27Q14 -27 13.500 -34Z', '#ff7a8c', 1.8); } else line(c, 'M14 -33.500Q17 -31.500 20 -33.500', INK, 1.8); for (const x of [12, 21]) oval(c, x, -42.5, 1.7, 2.2, INK, 0); }

// ---- the pictures that are kept ----
const X = 44, UP = 132, DOWN = 7, RES = 1.7, kept = new Map();
function sprite(who, mood, tint, dim) { const key = `${who}${mood}${tint}`; let g = kept.get(key); if (g) return g; if (kept.size >= 280) kept.delete(kept.keys().next().value); g = document.createElement('canvas'); g.width = Math.ceil(X * 2 * RES); g.height = Math.ceil((UP + DOWN) * RES); const c = g.getContext('2d'); c.scale(RES, RES); c.translate(X, UP); c.lineJoin = c.lineCap = 'round'; if (who === COUNT) dog(c, mood, dim); else person(c, FOLK[who], mood, dim); kept.set(key, g); return g; }

// What the crowd as a whole has to react to. Everyone answers a little sooner or later, see moodOf
export function buzz(s, joy) { const a = s.air; return { fall: !!s.by, rest: s.rest || 0, joy, trick: a && (a.flip || a.spin || a.grab || a.did?.length) ? a.t : 0, high: a && a.h > 260 ? a.t : 0 }; }
export function moodOf(b, h, time) { // h: 0..1, the same for a person every time
  if (b.fall && b.rest > h * .35) return b.rest < 2 || h < .5 ? 'ouch' : 'watch'; const beat = Math.sin(time * (13 + h * 5) + h * 40) > 0;
  if (b.joy > h * .5) return b.joy > 1.1 && h < .62 ? 'cheer' : beat ? 'clapA' : 'clapB'; if (b.trick > .1 + h * .4 || b.high > .3 + h * .4) return h > .8 ? 'point' : 'awe';
  return h < .16 ? beat ? 'clapA' : 'clapB' : h > .86 && Math.sin(time * 1.3 + h * 60) > .2 ? 'chat' : 'watch';
}
// One person at X,Y (feet), m times the size. to: where he is on the canvas, for the eyes to follow
export function fan(c, who, X0, Y0, m, { b, h, time, to, tint, dim }) {
  const mood = moodOf(b, h, time), P = FOLK[who], k = (P ? P.h : 1) * m, lively = mood === 'cheer' ? Math.abs(Math.sin(time * (8 + h * 3) + h * 30)) * 15 : mood[0] === 'c' && mood !== 'chat' ? Math.abs(Math.sin(time * 7 + h * 30)) * 3 : 0, sway = Math.sin(time * (1.1 + h) + h * 20) * (mood === 'cheer' ? .09 : .025);
  oval(c, X0 + 3 * k, Y0, 19 * k, 5 * k, 'rgba(20,14,60,.24)', 0); c.save(); c.translate(X0, Y0 - lively * k); c.rotate(sway); c.scale(k, k * (1 + Math.sin(time * 2.2 + h * 30) * .008)); c.drawImage(sprite(who, mood, tint, dim), -X, -UP, X * 2, UP + DOWN);
  if (P && !P.shades && mood !== 'ouch') { const dx = to.x - X0, dy = to.y - (Y0 - 80 * k), d = Math.hypot(dx, dy) || 1; c.fillStyle = INK; for (const s of [-1, 1]) { c.beginPath(); c.arc(s * 5 + dx / d * 1.5, -82.5 + dy / d * 1.7, 1.9, 0, 7); c.fill(); } } c.restore();
}
