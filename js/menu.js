// What the menus are made of. Only builds HTML from what the player has done, never changes anything.
import { RIDERS, PIPES } from './sim.js';
import { dress, OUTFITS, POSES, svg } from './figure.js';
import { missions, count, total, did, riderOpen, pipeOpen, wearOpen, ahead, ORDER, WHERE, PIPE_AT, WEAR_AT, RIDER_AT, STARS } from './unlocks.js';
export const STAR = '<svg class="st" viewBox="-13 -13 26 26"><path d="M0 -11L3.300 -3.700L11 -3.200L5 2L7 10L0 5.500L-7 10L-5 2L-11 -3.200L-3.300 -3.700Z" fill="#ffe14d" stroke="#1c1235" stroke-width="2.600" stroke-linejoin="round"/></svg>';
const PREVIEW = { sunny: ['#2a9fe0', '#f2faff', '#a9cff8', '#ff4f6d'], ice: ['#17a8c4', '#d9fbff', '#5fc4ec', '#1f5fd0'], night: ['#0b0f33', '#4a55ab', '#2a3279', '#ffe98a'], storm: ['#7286b2', '#f1f5fd', '#aebddf', '#ff4f6d'] };
export function pipePic(id) { const [sky, floor, wall, edge] = PREVIEW[id]; return `<svg viewBox="23 0 74 74"><rect width="120" height="74" fill="${sky}"/><path d="M0 34L52 27H68L120 34V74H0Z" fill="#fff"/><path d="M4 42L54 27H66L116 42Q112 74 60 74Q8 74 4 42Z" fill="${wall}"/><path d="M36 74L56 29H64L84 74Z" fill="${floor}"/><path d="M4 42L54 27M66 27L116 42" stroke="${edge}" stroke-width="4"/>${id === 'storm' ? '<path d="M34 10h16M54 18h12M72 9h14" stroke="#fff" stroke-width="3" stroke-linecap="round"/>' : id === 'night' ? '<circle cx="72" cy="14" r="6" fill="#fff3cf"/><path d="M42 10h.1M56 17h.1M84 21h.1" stroke="#fff" stroke-width="3" stroke-linecap="round"/>' : '<circle cx="74" cy="13" r="6" fill="#fff6c8"/>'}</svg>`; }
export const figure = (look, pose = 'ride', box = [-92, -252, 184, 264]) => svg(POSES[pose], { look, box });
export const LOCK = '<svg class="lk" viewBox="0 0 40 46"><path class="arc" d="M11 22V14a9 9 0 0 1 18 0V22" fill="none" stroke="#1c1235" stroke-width="10" stroke-linecap="round"/><path class="arc" d="M11 22V14a9 9 0 0 1 18 0V22" fill="none" stroke="#dfe5ff" stroke-width="4.500" stroke-linecap="round"/><rect x="4" y="20" width="32" height="23" rx="6" fill="#ffe14d" stroke="#1c1235" stroke-width="3.500"/><path d="M20 28v7" stroke="#1c1235" stroke-width="4.500" stroke-linecap="round"/></svg>';
export const face = look => figure(look, 'stand', [-58, -224, 116, 116]);
export const short = id => PIPES[id].name.replace(' pipe', '');
export const POWER = { billie: 'Good at everything', tank: 'Can do double and triple flips', gerd: 'Spins fastest, and brings her tea', yeti: 'Flies highest' };
export const starRow = (t, who, where) => [0, 1, 2, 3, 4].map(i => `<s class="${did(t, who, where, i) ? 'on' : ''}">${STAR}</s>`).join('');

// The four pipes after a run: the name of those that are open, a padlock and the stars it takes on the others
export const road = (t, who, here, fresh = []) => WHERE.map(id => { const open = pipeOpen(t, who, id); return `<div class="node${open ? '' : ' shut'}${id === here ? ' now' : ''}${fresh.includes(id) ? ' fresh' : ''}"><span>${pipePic(id)}</span>${open ? '' : LOCK}<small>${open ? short(id) : PIPE_AT[id] + STAR}</small></div>`; }).join('');
// The yeti is a secret until he is there
const SECRET = 'yeti', nameOf = (t, id) => id === SECRET && !riderOpen(t, id) ? 'Mystery competitor' : RIDERS[id].name;
export const goal = (t, who) => { const g = ahead(t, who); return g ? `${g.need} more ${g.need > 1 ? 'stars open' : 'star opens'} ${g.kind === 'pipe' ? `the ${PIPES[g.id].name}` : g.kind === 'rider' ? nameOf(t, g.id).replace('Mystery', 'the mystery') : `the ${OUTFITS[g.id].name} outfit`}` : ''; };
export const missionList = (t, who, where) => `<ul class="missions">${missions(who, where).map(([text], i) => `<li class="${did(t, who, where, i) ? 'on' : ''}">${STAR}<span>${text}</span></li>`).join('')}</ul>`;
// One card for each rider: own stars, or all stars against what it takes to open
export const riderList = (t, now, wear, fresh = []) => ORDER.map(id => {
  const open = riderOpen(t, id), is = fresh.includes(id), locked = !open || is; return `<button class="card${open ? '' : ' shut'}${is ? ' fresh' : ''}${id === now ? ' now' : ''}" data-rider="${id}"><span class="pic${is && id === SECRET ? ' hush' : ''}">${open || id !== SECRET ? figure(dress(id, open ? wear(id) : 'own'), 'stand', [-67, -246, 134, 134]) : ''}${locked && id === SECRET ? '<i class="q">?</i>' : ''}</span>${locked ? `<span class="lock">${LOCK}</span>` : ''}<b>${nameOf(t, id)}</b><small>${open ? `${count(t, id)} / ${STARS} ${STAR}` : `${RIDER_AT[id] - total(t)} ${RIDER_AT[id] - total(t) > 1 ? 'stars' : 'star'} left to unlock`}</small></button>`;
}).join('');
export const wearList = (t, who, now, news) => `<div class="wear">${['own', ...Object.keys(WEAR_AT)].map(id => { const open = wearOpen(t, who, id); return `<button class="${open ? '' : 'shut'}${id === now ? ' now' : ''}" data-wear="${id}">${figure(dress(who, id), 'stand')}<b>${OUTFITS[id].name}</b>${open ? '' : `<small>${WEAR_AT[id]}${STAR}</small>`}${news.includes(id) ? '<em>New</em>' : ''}</button>`; }).join('')}</div>`;
// Where to ride. Open pipes show their stars, taken and still to take. The locked ones show what it takes
export function pipeList(t, who, bests, news) {
  const n = count(t, who), num = v => Math.floor(v).toLocaleString('en-US');
  return WHERE.map(id => { const open = pipeOpen(t, who, id), need = PIPE_AT[id] - n, q = PIPES[id]; return `<button class="pipe${open ? '' : ' shut'}${news.includes(id) ? ' fresh' : ''}" data-pipe="${id}" aria-label="${q.name}${open ? `, ${count(t, who, id)} of 5 stars` : `, locked, opens at ${PIPE_AT[id]} stars`}"><canvas></canvas><span class="info"><b>${q.name}</b>${open ? `<span class="row">${starRow(t, who, id)}</span><small>${bests[id] ? `Best ${num(bests[id])}` : q.what}</small>` : `<small>${need} more ${need > 1 ? 'stars' : 'star'}</small>`}</span>${open && !news.includes(id) ? '' : `<span class="lock">${LOCK}<i>${PIPE_AT[id]}${STAR}</i></span>`}</button>`; }).join('');
}
export const leftToDo = (t, who, where) => { const m = missions(who, where).filter((q, i) => !did(t, who, where, i)); return m.length ? `<ul class="missions">${m.map(([q]) => `<li>${STAR}<span>${q}</span></li>`).join('')}</ul>` : ''; };
