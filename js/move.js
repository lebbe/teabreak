// The game moves from GitHub Pages to its own address. What the player has done lives in the browser and belongs to the address,
// so the old address hands it over in the link. It works like the move of Skiparazzi.
import { RULES } from './store.js';
import { tidy, ORDER, WHERE, WEAR_AT } from './unlocks.js';

export const HOME = 'https://teabreak.blurt.trade/';
const OLD = 'lebbe.github.io', V = tidy(null).v;
const obj = o => o && typeof o === 'object' && !Array.isArray(o) ? o : {}, own = (o, k) => Object.hasOwn(obj(o), k) ? o[k] : undefined;
const num = v => Number.isFinite(v) && v >= 0 ? v : 0, among = (a, all) => Array.isArray(a) ? all.filter(id => a.includes(id)) : [], both = (a, b, all) => all.filter(id => among(a, all).includes(id) || among(b, all).includes(id));
const taught = v => ['done', 'skipped'].includes(v) || Number.isInteger(v) && v >= 0 && v < 100 ? v : undefined;

// Adds an old store to this one. Doing it twice changes nothing, and nothing already here is lost. The link can come from anyone, so only what the game knows gets in.
export function merge(mine, theirs) {
  const out = { ...mine }; theirs = obj(theirs); if (out.muted === undefined && typeof theirs.muted === 'boolean') out.muted = theirs.muted;
  if (mine.fresh || theirs.done?.v !== V) return out; // started all over here: the old things stay away
  const ahead = num(theirs.tries) > num(mine.tries); // whoever has played the most decides who rides, where and in what
  out.done = tidy({ stars: [...tidy(mine.done?.v === V ? mine.done : null).stars, ...tidy(theirs.done).stars] });
  out.tries = Math.max(num(mine.tries), num(theirs.tries));
  // Scores only compare under the same rules
  if (theirs.rules === RULES) {
    const a = mine.rules === RULES ? obj(mine.bests) : {}, b = obj(theirs.bests); out.rules = RULES; out.bests = {};
    for (const id of WHERE) { const n = Math.max(num(own(a, id)), num(own(b, id))); if (n) out.bests[id] = n; }
  }
  if (ORDER.includes(theirs.who) && (ahead || !mine.who)) out.who = theirs.who;
  out.own = { ...obj(mine.own) };
  for (const who of ORDER) { const o = own(theirs.own, who); if (!o || !ahead && out.own[who]) continue; out.own[who] = { where: WHERE.includes(o.where) ? o.where : 'sunny', wear: Object.hasOwn(WEAR_AT, o.wear) ? o.wear : 'own' }; }
  // What has been seen: the padlocks that have already fallen off
  if (Array.isArray(theirs.met)) out.met = both(mine.met, theirs.met, ORDER);
  if (theirs.seen && typeof theirs.seen === 'object') out.seen = Object.fromEntries(ORDER.map(who => [who, both(own(mine.seen, who), own(theirs.seen, who), WHERE)]));
  // The tutorial: done or skipped counts more than half way
  const a = taught(mine.school), b = taught(theirs.school), school = typeof a === 'string' ? a : typeof b === 'string' ? b : a === undefined ? b : b === undefined ? a : Math.max(a, b); if (school !== undefined) out.school = school;
  return out;
}

export const pack = store => btoa(String.fromCharCode(...new TextEncoder().encode(JSON.stringify(store)))).replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, '');
export function unpack(text) { try { const o = JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(text.replaceAll('-', '+').replaceAll('_', '/')), c => c.charCodeAt(0)))); return o && typeof o === 'object' && !Array.isArray(o) ? o : null; } catch { return null; } }

// New address: take in what the link carries, and tidy the address bar
export function arrive(store, save) {
  const m = location.hash.match(/^#move\.([\w-]*)$/); if (!m) return store;
  const old = unpack(m[1]); if (old) try { store = merge(store, old); save(store); } catch { /* a broken link must not stop the game */ }
  try { history.replaceState(history.state, '', location.pathname + location.search); } catch { /* fine */ } return store;
}
// Old address: go to the new one, once it really serves the game. ready() says whether nothing is being played
export async function leave(getStore, ready) {
  if (location.hostname !== OLD) return;
  try {
    const r = await fetch(`${HOME}package.json`, { cache: 'no-store', signal: AbortSignal.timeout(4000) }); if (!r.ok) return;
    const { name, version } = await r.json(); if (name !== 'teabreak' || version === '0.32.0' || !ready()) return; // 0.32.0 was up there first, and can't take anything in
    location.replace(`${HOME}${location.search}#move.${pack(getStore())}`);
  } catch { /* not there yet, or offline: play on here */ }
}
