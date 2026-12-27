// Each rider has a journey of his own: four pipes with five missions each. A mission is a star, and it doesn't matter which pipe a star comes from.
// Stars open the next pipe and clothes for this rider. All stars together, from every rider, open the next rider. They never give points.
import { RIDERS, PIPES, TRICKS } from './sim.js';
export const PIPE_AT = { sunny: 0, ice: 3, storm: 7, night: 11 }, RIDER_AT = { billie: 0, tank: 15, gerd: 35, yeti: 55 }, WEAR_AT = { neon: 2, lumber: 5, bee: 8, tux: 10, pyjamas: 13, space: 16, disco: 18, gold: 20 };
export const ORDER = Object.keys(RIDERS), WHERE = Object.keys(PIPE_AT);

// ok(s, j): s is the run so far, j the jump that was just landed, or null when it is about the whole run
const has = (j, ...ids) => !!j && ids.every(id => j.grabs.includes(id)), ended = (s, j) => !j && !s.stats.falls && (s.mode === 'glide' || s.mode === 'over');
// The same missions for everyone, but with the tricks this rider knows
export function missions(who, where) {
  const { up, down } = RIDERS[who], U = TRICKS[up][0], D = TRICKS[down][0], tank = who === 'tank';
  return {
    sunny: [
      ['Land a backflip', (s, j) => j?.flip?.dir === 'down'],
      ['Land a 720', (s, j) => j?.spin >= 720],
      [`Land ${U} and ${D} in one jump`, (s, j) => has(j, up, down)],
      ['Please the crowd 3 times in one run', s => s.stats.pleased >= 3],
      tank ? ['Land a double flip', (s, j) => j?.flip?.n >= 2] : ['Land a frontflip with a 720', (s, j) => j?.flip?.dir === 'up' && j.spin >= 720]
    ],
    ice: [
      ['Finish without a fall', ended],
      [`Land ${D} in a frontflip`, (s, j) => has(j, down) && j.flip?.dir === 'up'],
      ['Make 3 perfect jumps in a row', s => s.stats.perfectRow >= 3],
      [who === 'gerd' ? 'Land a Tea Break 720' : `Land ${U} in a 720`, (s, j) => has(j, up) && j.spin >= 720],
      tank ? [`Land ${U} in a double backflip`, (s, j) => has(j, up) && j.flip?.dir === 'down' && j.flip.n >= 2] : [`Land ${U} and ${D} in a backflip`, (s, j) => has(j, up, down) && j.flip?.dir === 'down']
    ],
    storm: [
      ['Land a 1080', (s, j) => j?.spin >= 1080],
      [`Land ${U} in a backflip with a 360`, (s, j) => has(j, up) && j.flip?.dir === 'down' && j.spin >= 360],
      ['Please the crowd 4 times in one run', s => s.stats.pleased >= 4],
      ['Fly 10 m above the edge', (s, j) => j?.top >= 10],
      tank ? ['Land a double flip with a 720', (s, j) => j?.flip?.n >= 2 && j.spin >= 720] : who === 'yeti' ? [`Land ${D} in a 1080`, (s, j) => has(j, down) && j.spin >= 1080] : ['Land a 1440', (s, j) => j?.spin >= 1440]
    ],
    night: [
      ['Finish without a fall', ended],
      ['Land 6 flips in one run', s => s.stats.flips >= 6],
      ['Make 4 perfect jumps in a row', s => s.stats.perfectRow >= 4],
      { billie: ['Land a backflip with a 1080', (s, j) => j?.flip?.dir === 'down' && j.spin >= 1080], tank: ['Land a triple flip', (s, j) => j?.flip?.n >= 3], gerd: ['Land a 1440', (s, j) => j?.spin >= 1440], yeti: ['Fly 13 m above the edge', (s, j) => j?.top >= 13] }[who],
      ['Please the crowd 6 times in one run', s => s.stats.pleased >= 6]
    ]
  }[where];
}
export const STARS = WHERE.length * 5;
const list = (a, ok) => Array.isArray(a) ? [...new Set(a)].filter(ok) : [];
// stars: 'billie.ice.2'
export const tidy = t => ({ v: 5, stars: list(t?.stars, id => { const [who, where, n] = String(id).split('.'); return ORDER.includes(who) && WHERE.includes(where) && /^[0-4]$/.test(n); }) });
export const empty = () => tidy(null);
export const count = (t, who, where) => t.stars.filter(id => id.startsWith(where ? `${who}.${where}.` : `${who}.`)).length;
export const did = (t, who, where, i) => t.stars.includes(`${who}.${where}.${i}`);
export const total = t => t.stars.length;
export const riderOpen = (t, who) => total(t) >= RIDER_AT[who] || count(t, who) > 0; // whoever has ridden stays open
export const pipeOpen = (t, who, where) => count(t, who) >= PIPE_AT[where];
export const wearOpen = (t, who, id) => id === 'own' || count(t, who) >= WEAR_AT[id];
// Missions that this moment completes. They count at once
export function check(t, s, jump) { const got = []; missions(s.who, s.where).forEach(([text, ok], i) => { if (!did(t, s.who, s.where, i) && ok(s, jump)) { t.stars.push(`${s.who}.${s.where}.${i}`); got.push(text); } }); return got; }
const steps = who => [...WHERE.map(id => ({ kind: 'pipe', id, at: PIPE_AT[id] })), ...Object.entries(WEAR_AT).map(([id, at]) => ({ kind: 'outfit', id, at }))];
// What came with the newest stars. before: how many stars this rider had then
export const opened = (t, who, before) => { const n = count(t, who), all = total(t), then = all - (n - before); return [...ORDER.filter(id => RIDER_AT[id] > then && RIDER_AT[id] <= all && !count(t, id)).map(id => ({ kind: 'rider', id, at: RIDER_AT[id] })), ...steps(who).filter(g => g.at > before && g.at <= n)]; };
// The next pipe, or the next rider, and how many stars are missing. Clothes when that is all there is left
export function ahead(t, who) {
  const n = count(t, who), left = steps(who).filter(g => g.at > n).sort((a, b) => a.at - b.at), pipe = left.find(g => g.kind === 'pipe'), id = ORDER.find(w => !riderOpen(t, w)); if (pipe) return { ...pipe, need: pipe.at - n };
  if (id) return { kind: 'rider', id, at: RIDER_AT[id], need: RIDER_AT[id] - total(t) }; return left[0] && { ...left[0], need: left[0].at - n };
}
export const next = (t, who, where) => missions(who, where).find((m, i) => !did(t, who, where, i))?.[0] || '';
// Where the journey goes after a run: on to what was just opened, or away from a pipe that has nothing more to give. null: the same pipe again
export function onward(t, who, where, got = []) {
  const rider = got.find(g => g.kind === 'rider'), pipe = got.filter(g => g.kind === 'pipe').at(-1); if (rider) return { kind: 'rider', id: rider.id, fresh: true }; if (pipe) return { kind: 'pipe', id: pipe.id, fresh: true };
  if (next(t, who, where)) return null; const p = WHERE.filter(w => pipeOpen(t, who, w) && next(t, who, w)).at(-1); if (p) return { kind: 'pipe', id: p }; const r = ORDER.find(w => riderOpen(t, w) && count(t, w) < STARS); return r ? { kind: 'rider', id: r } : null;
}
