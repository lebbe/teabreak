// The trick manual: every trick the chosen rider can do, each with a picture. Builds HTML for the sheet, and can make the pictures move.
import { RIDERS, TRICKS, FLIPS as FLIP, SPIN } from './sim.js';
import { svg, mix, stunt, POSES, PROPS } from './figure.js';
import { arrow, badge, hold } from './signs.js';

const MANY = ['', 'double', 'triple'];
const name = id => TRICKS[id][0], points = id => TRICKS[id][1];

export function tricks(who) {
  const r = RIDERS[who], most = MANY[r.flips - 1];
  const flip = (way, title) => ({ id: title.toLowerCase(), name: title, when: 'snow', way, pts: FLIP[0],
    how: r.flips > 1 ? `Swipe ${way}. Hold in the air for more. Three take a big jump.` : `Swipe ${way}, then let go at the edge.`,
    ...most ? { times: MANY.slice(1, r.flips).map((n, i) => [i + 2, n, FLIP[i + 1]]) } : { more: 'one flip in each jump' } });
  const grab = way => { const id = r[way]; return { id, name: name(id), when: 'air', way, pts: points(id), how: id === 'tea' ? 'Swipe up. Add a 720 spin for a Tea Break 720!' : `Swipe ${way} while you fly.` }; };
  return [
    flip('up', 'Frontflip'), flip('down', 'Backflip'),
    { id: r.wall, name: name(r.wall), when: 'snow', way: 'toward', pts: points(r.wall), how: 'Swipe to the wall. Hold to stay for up to 2 seconds.', more: 'more the longer you stay' },
    { id: r.out, name: name(r.out), when: 'snow', way: 'away', pts: points(r.out), how: 'Swipe away from the wall. You need good speed.', more: 'room for one grab after' },
    grab('up'), grab('down'),
    { id: 'spin', name: 'Spin', when: 'air', way: 'side', pts: SPIN, how: 'Swipe sideways. Hold to keep spinning, let go in time.', more: '360, then 720, 1080, 1440 for more' }
  ];
}

// ---- pictures. Every one has the same scale, W by H; MID is the middle of each, measured so that nothing is cut off ----
const W = 380, H = 310, INK = '#1c1235', RED = '#c40f3b';
export const MID = { frontflip: [0, -42], backflip: [0, -42], spin: [0, -112], method: [0, -99], indy: [0, -106], nose: [0, -99], tail: [0, -97], tea: [0, -104], selfie: [0, -102], starfish: [0, -120], superman: [0, -92],
  handplant: [0, -48], headstand: [0, -60], sitdown: [0, -22], roar: [0, -78], mctwist: [0, -40], cannonball: [0, -33], rocking: [-20, -80], angel: [-10, -100] };
const WALLS = ['handplant', 'headstand', 'sitdown', 'roar'], OUTS = ['mctwist', 'cannonball', 'rocking', 'angel'], STILL = { mctwist: .2, cannonball: .03, rocking: .1, angel: .08 };
// The edge of the pipe: deck to the right, the wall curving down to the floor on the left
const EDGE = `<path d="M0 0H420V420H-420V140C-95 138 -5 100 0 0Z" fill="#fff" stroke="${INK}" stroke-width="5"/><path d="M-4 52Q-2 30 0 0H420" fill="none" stroke="#ff4d5e" stroke-width="11"/>`;
const curl = d => `<path d="${d}" fill="none" stroke="#fff" stroke-width="9"/>`;
const GUIDE = { // which way it turns
  frontflip: curl('M118 -138Q188 -60 130 30M128 2L128 32L158 30'), backflip: curl('M-118 -138Q-188 -60 -130 30M-128 2L-128 32L-158 30'),
  spin: curl('M-104 -34C-178 -20 -130 22 0 22S178 -20 104 -34M132 -40L102 -35L114 -7')
};
const ease = u => u * u * (3 - 2 * u), clamp = u => Math.max(0, Math.min(1, u));

// The pose at time t (seconds). Without t: the still picture
function pose(id, t) {
  const still = t === undefined, loop = sec => (t % sec) / sec;
  if (id === 'frontflip' || id === 'backflip') { const d = id === 'frontflip' ? 1 : -1; return { ...POSES.tuck, turn: 55, rot: d * (still ? 50 : 360 * ease(clamp(loop(1.8) / .7))) }; }
  if (id === 'spin') return { ...POSES.spin, turn: still ? 55 : t * 420 % 360 };
  if (WALLS.includes(id)) return stunt(id, 0, still ? 0 : t);
  if (OUTS.includes(id)) return stunt(id, still ? STILL[id] : loop(id === 'mctwist' || id === 'cannonball' ? 1.6 : 2.4), still ? 0 : t);
  const u = still ? .5 : loop(2.4); return mix(POSES.air, POSES[id], ease(clamp(u < .7 ? u / .25 : (.95 - u) / .25))); // a grab: reach, hold, let go
}
export function picture(id, look, t) {
  const q = pose(id, t), [x, y] = MID[id];
  return svg(q, { look, hold: q.mouth === POSES[id]?.mouth ? PROPS[id] || {} : {}, box: [x - W / 2, y - H / 2, W, H], under: WALLS.includes(id) ? EDGE : GUIDE[id] || '' });
}

// ---- the page ----
// The swipe sign beside a name. Towards and away are drawn with the wall on the right, as in the pictures
const sign = way => way === 'toward' || way === 'away' ? `<span class="man-wall">${arrow(way === 'toward' ? 'right' : 'left')}<i></i></span>` : arrow(way);
// One picture for both directions: the wall is the one he is riding to
function key(r, tell) {
  const half = (d, x) => { // d: 1 rides right, -1 rides left
    const X = u => x + 85 + d * u, head = (u, y, k) => `M${X(u - 8 * k)} ${y - 8}L${X(u)} ${y}L${X(u - 8 * k)} ${y + 8}`;
    const swipe = (from, to, y, label) => `<path d="M${X(from)} ${y}H${X(to)}${head(to, y, Math.sign(to - from))}" fill="none" stroke="${RED}" stroke-width="5"/><text x="${X((from + to) / 2)}" y="${y - 12}">${label}</text>`;
    return `<path d="M${X(-80)} 128H${X(20)}Q${X(64)} 128 ${X(66)} 40H${X(80)}V142H${X(-80)}Z" fill="#fff" stroke="${INK}" stroke-width="3"/><path d="M${X(66)} 58V40H${X(80)}" fill="none" stroke="#ff4d5e" stroke-width="5"/>`
      + `<path d="M${X(-60)} 116H${X(-34)}M${X(-54)} 104H${X(-34)}" stroke="${INK}" stroke-width="3" stroke-dasharray="2 7" fill="none"/><circle cx="${X(-14)}" cy="112" r="11" fill="${RED}" stroke="${INK}" stroke-width="3"/>`
      + swipe(2, 50, 44, name(r.wall)) + swipe(-6, -54, 82, name(r.out));
  };
  return `<figure class="man-key"><svg viewBox="0 0 350 148" stroke-linecap="round" stroke-linejoin="round" text-anchor="middle" role="img" aria-label="Toward the wall you ride to for ${name(r.wall)}, away from it for ${name(r.out)}">${half(-1, 0)}<path d="M175 6V142" stroke="${INK}" stroke-width="2" stroke-dasharray="1 8"/>${half(1, 180)}</svg><figcaption>${tell('The wall you ride to changes. So does the swipe.')}</figcaption></figure>`;
}
const card = (q, look, tell) => `<article class="man-card"><div class="man-pic" data-trick="${q.id}">${picture(q.id, look)}</div><div class="man-text">`
  + `<div class="man-name">${sign(q.way)}<h4>${q.name}</h4></div><small>${q.pts.toLocaleString('en-US')}${q.way === 'side' ? '+' : ''} points</small>`
  + `<p>${tell(q.how)}</p>${q.times ? q.times.map(([n, what, pts]) => `<p class="man-times">${arrow(q.way)}${hold}<b>${what[0].toUpperCase() + what.slice(1)}</b>${pts.toLocaleString('en-US')}</p>`).join('') : ''}${q.more ? `<p class="man-more">${q.more[0].toUpperCase() + q.more.slice(1)}</p>` : ''}</div></article>`;
const LEAD = { snow: 'Hold, swipe, then let go at the edge.', air: 'Swipe while you fly. Finish before you land.' };

const BASE = [['Hold', 'Go faster'], ['Let go at the edge', 'Jump. The closer to the edge, the higher'], ['The crowd asks', 'Do it for extra points. Blue is before the jump, yellow is in the air']];
// tell: changes the words for someone with a keyboard. more: one more line for the list at the top
export function manual(who, look, tell = t => t, more = []) {
  const list = tricks(who);
  return `<div class="man"><button id="learn3">Play the tutorial</button><section><ul class="man-base">${[...BASE, ...more].map(([a, b]) => `<li><b>${tell(a)}</b>${b}</li>`).join('')}</ul></section>${['snow', 'air'].map(when => `<section><h3>${badge(when)}</h3><p class="man-lead">${tell(LEAD[when])}</p>${when === 'snow' ? key(RIDERS[who], tell) : ''}${list.filter(q => q.when === when).map(q => card(q, look, tell)).join('')}</section>`).join('')}`
    + '<p class="man-end">Mix flips, spins and grabs in one jump for more points.</p></div>';
}

// Makes the pictures on screen move. Returns the function that stops it
export function play(root, who, look) {
  if (!globalThis.IntersectionObserver) return () => {};
  const seen = new Set(), eye = new IntersectionObserver(all => { for (const e of all) seen[e.isIntersecting ? 'add' : 'delete'](e.target); });
  for (const el of root.querySelectorAll('[data-trick]')) eye.observe(el);
  let next, last = 0, start;
  const frame = now => {
    next = requestAnimationFrame(frame); start ??= now; if (now - last < 1000 / 24) return; last = now;
    for (const el of seen) el.innerHTML = picture(el.dataset.trick, look, (now - start) / 1000);
  };
  next = requestAnimationFrame(frame);
  return () => { cancelAnimationFrame(next); eye.disconnect(); seen.clear(); };
}
