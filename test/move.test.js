// Stars and best scores must survive the move to a new address
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile, readdir } from 'node:fs/promises';
import { merge, pack, unpack, arrive, leave, HOME } from '../js/move.js';
import { RULES } from '../js/store.js';
import { WEAR_AT } from '../js/unlocks.js';
import { OUTFITS } from '../js/figure.js';

const old = { rules: RULES, muted: true, done: { v: 5, stars: ['billie.sunny.0', 'billie.ice.2', 'tank.sunny.1'] }, bests: { sunny: 9000, ice: 400.5 }, best: 0, tries: 31, who: 'tank', own: { billie: { where: 'ice', wear: 'neon' }, tank: { where: 'sunny', wear: 'own' } }, school: 'done', met: ['billie', 'tank'], seen: { billie: ['ice'], tank: [], gerd: [], yeti: [] } };

test('a store survives being packed into a link', () => {
  assert.deepEqual(unpack(pack(old)), old); for (const bad of ['', '!!', 'AAAA', pack([1]), pack(null)]) assert.equal(unpack(bad), null);
});
test('an empty browser gets everything, and twice is the same as once', () => {
  const once = merge({}, old), { best, ...all } = old; assert.deepEqual(once, all); assert.deepEqual(merge(once, old), once);
});
test('what was done at the new address is never lost', () => {
  const m = merge({ rules: RULES, muted: false, done: { v: 5, stars: ['billie.sunny.3'] }, bests: { sunny: 10000, storm: 5 }, tries: 40, who: 'billie', own: { billie: { where: 'sunny', wear: 'own' } }, school: 'skipped', met: ['billie'], seen: { billie: ['storm'] } }, old);
  assert.equal(m.done.stars.length, 4); assert.deepEqual(m.bests, { sunny: 10000, ice: 400.5, storm: 5 }); assert.deepEqual([m.tries, m.who, m.own.billie.where, m.own.tank.where, m.school, m.muted], [40, 'billie', 'sunny', 'sunny', 'skipped', false]);
  assert.deepEqual(m.met, ['billie', 'tank']); assert.deepEqual(m.seen.billie, ['ice', 'storm']);
});
test('a quick look at the new address first does not decide who rides', () => assert.equal(merge({ rules: RULES, done: { v: 5, stars: [] }, bests: {}, tries: 0, who: 'billie', own: { billie: { where: 'sunny', wear: 'own' } } }, old).own.billie.wear, 'neon'));
test('scores under other rules stay behind, stars come along', () => {
  const m = merge({ rules: RULES, bests: { sunny: 3 } }, { ...old, rules: RULES - 1 }); assert.deepEqual(m.bests, { sunny: 3 }); assert.equal(m.done.stars.length, 3);
  assert.deepEqual(merge({ rules: RULES - 1, bests: { sunny: 99999 } }, old).bests, old.bests);
});
test('whoever has started all over here does not get the old things back', () => {
  const clean = { fresh: true, rules: RULES, done: { v: 5, stars: [] } }; assert.deepEqual(merge({ ...clean, muted: false }, old), { ...clean, muted: false });
});
test('the tutorial: finished counts more than half way', () => {
  for (const [a, b, want] of [[undefined, 2, 2], [3, 2, 3], [3, 'done', 'done'], ['skipped', 4, 'skipped'], [undefined, '<b>', undefined]]) assert.equal(merge({ school: a }, { ...old, school: b }).school, want);
});
test('a made-up link gets nothing strange in, and never stops the game', () => {
  const m = merge({}, { ...old, evil: 1, who: 'constructor', own: { billie: { where: '<b>', wear: 'constructor' }, hack: {} }, bests: { sunny: '9', ice: -1, hack: 5 }, done: { v: 5, stars: ['billie.sunny.9', 'x', 7] }, tries: 'many', met: ['<b>'], seen: { hack: ['ice'] } });
  assert.equal(m.evil, undefined); assert.equal(m.who, undefined); assert.deepEqual(m.own, { billie: { where: 'sunny', wear: 'own' } }); assert.deepEqual(m.bests, {}); assert.deepEqual(m.done.stars, []); assert.equal(m.tries, 0); assert.deepEqual(m.met, []);
  try {
    for (const j of [{ toString: 0 }, [], [null], 'x', -1, null, true]) for (const k of Object.keys(old)) {
      let at; globalThis.location = { hash: `#move.${pack({ ...old, [k]: j })}`, pathname: '/', search: '?debug' }; globalThis.history = { state: null, replaceState: (s, t, u) => { at = u; } };
      assert.ok(arrive({ rules: RULES, bests: { sunny: 99999 } }, () => {}).bests.sunny === 99999, k); assert.equal(at, '/?debug');
    }
  } finally { delete globalThis.location; delete globalThis.history; }
});
test('everything the game keeps is known to the move', async () => {
  const dir = new URL('../js/', import.meta.url), move = await readFile(new URL('move.js', dir), 'utf8'), keys = new Set([...(await readFile(new URL('main.js', dir), 'utf8')).matchAll(/\bstore\.([a-zA-Z]+)/g)].map(m => m[1]));
  keys.delete('best'); // from before there were four pipes: one score for each took over
  assert.ok(keys.size > 8); for (const k of keys) assert.match(move, new RegExp(`\\b${k}\\b`), `${k} would be left behind`);
});
test('the move knows every outfit', () => assert.deepEqual(Object.keys(OUTFITS).filter(id => id !== 'own').sort(), Object.keys(WEAR_AT).sort()));
test('the old address sends players on only when the game is up there and nobody is riding', async () => {
  const real = globalThis.fetch, up = { ok: true, json: async () => ({ name: 'teabreak', version: '1.0.0' }) };
  const visit = async ({ host = 'lebbe.github.io', answer = async () => up, ready = () => true }) => { let to = null; globalThis.location = { hostname: host, search: '?debug', replace: u => { to = u; } }; globalThis.fetch = answer; await leave(() => old, ready); return to; };
  try {
    const url = new URL(await visit({})); assert.equal(url.origin + url.pathname + url.search, `${HOME}?debug`); assert.deepEqual(unpack(url.hash.slice(6)), old);
    assert.equal(await visit({ host: 'teabreak.blurt.trade' }), null); assert.equal(await visit({ answer: async () => { throw new TypeError('offline'); } }), null); assert.equal(await visit({ answer: async () => ({ ...up, ok: false }) }), null);
    assert.equal(await visit({ answer: async () => ({ ok: true, json: async () => ({ name: 'blurt.trade' }) }) }), null); assert.equal(await visit({ ready: () => false }), null); assert.equal(await visit({ answer: async () => ({ ok: true, json: async () => ({ name: 'teabreak', version: '0.32.0' }) }) }), null);
  } finally { delete globalThis.location; globalThis.fetch = real; }
});
test('the link previews point at the address where the game lives', async () => { const all = [...(await readFile(new URL('../index.html', import.meta.url), 'utf8')).matchAll(/content="(https:[^"]+)"/g)]; assert.equal(all.length, 2); for (const [, u] of all) assert.ok(u.startsWith(HOME), u); });
test('every file can be read by a browser, also those that no test can load', async () => {
  const { spawnSync } = await import('node:child_process'), { fileURLToPath } = await import('node:url'), dir = fileURLToPath(new URL('../js/', import.meta.url));
  for (const f of ['main.js', 'editor.js']) { const r = spawnSync(process.execPath, ['--check', dir + f], { encoding: 'utf8' }); assert.equal(r.status, 0, r.stderr); }
});
