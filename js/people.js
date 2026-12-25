// Makes people. Age and sex are drawn first, then everything else with chances that depend on what is already known.
// Hardly anything is impossible, only more or less unlikely. The same town and number always give the same person.
export function dice(town, n) { let h = Math.imul(town + 1, 0x9e3779b1) ^ Math.imul(n + 0x51ed27, 0x85ebca6b); const next = () => { h = h + 0x6d2b79f5 | 0; let t = Math.imul(h ^ h >>> 15, 1 | h); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; next(); return next; }
// table: { name: weight }. Weights needn't add up to anything
export function draw(r, table) { let sum = 0; for (const id in table) sum += table[id]; let x = r() * sum; for (const id in table) if ((x -= table[id]) < 0) return id; return Object.keys(table).at(-1); }
const bell = (r, mid, spread) => mid + (r() + r() + r() - 1.5) / 1.5 * spread; // most are near the middle
const darker = (h, k = .72) => '#' + [1, 3, 5].map(i => Math.round(parseInt(h.slice(i, i + 2), 16) * k).toString(16).padStart(2, '0')).join('');

// deep: how dark the skin is, 0..1. Hair colour, freckles and some hairstyles depend on it
const SKIN = { '#ffe0ca': .0, '#ffd0a8': .1, '#ffc793': .18, '#f2c79a': .3, '#e8ae7c': .42, '#c98a5a': .58, '#a96d42': .72, '#8a5534': .86, '#6f4229': 1 }, SKINS = { '#ffe0ca': 16, '#ffd0a8': 22, '#ffc793': 18, '#f2c79a': 11, '#e8ae7c': 9, '#c98a5a': 8, '#a96d42': 7, '#8a5534': 6, '#6f4229': 5 };
const COATS = ['#ff5a8f', '#e8344e', '#ff5a4d', '#ff8a2e', '#ffb52e', '#ffe14d', '#8dd63f', '#2f8f4f', '#2f8f7f', '#1fc7b6', '#35a7e8', '#3a7be0', '#2f5fc0', '#5b6bd0', '#8d5bff', '#5b3fd0', '#ff3fa4', '#b0468f', '#7a5a3c', '#c98f58', '#f4f1ff', '#3b2a78', '#5a6472'], ACCENTS = ['#ffffff', '#ffe9c9', '#ffe14d', '#1c1235', '#ff5a4d', '#35c9e8', '#f0dcb8'], LEGS = ['#3a3f7a', '#28305f', '#3f5f94', '#3b2a4a', '#4a3a2e', '#1f1a2e', '#5a6078', '#6b4a5e', '#4e5a28', '#7a7f9e', '#c4324f', '#5b3fd0'];
const any = (r, a) => a[Math.floor(r() * a.length)];

export function person(town, n) {
  const r = dice(town, n), maybe = p => r() < p; if (maybe(.022)) return { dog: true, fur: any(r, ['#d99a55', '#f4efe6', '#6b4630', '#3a3340', '#e8c07a']), collar: any(r, COATS), h: bell(r, .95, .3) };
  const age = draw(r, { kid: 16, teen: 13, adult: 50, old: 21 }), sex = draw(r, { woman: 50, man: 49, both: 1 }), kid = age === 'kid', old = age === 'old', teen = age === 'teen';
  const she = sex === 'woman' || sex === 'both' && maybe(.5), he = !she, skin = draw(r, SKINS), deep = SKIN[skin];
  // hair: first the colour, then the cut
  const dyed = maybe(kid ? .01 : teen ? .16 : old ? .05 : .07), grey = !dyed && maybe(old ? .82 : age === 'adult' ? .05 : .001);
  const colour = dyed ? any(r, ['#ff7fb8', '#8d5bff', '#35c9e8', '#8dd63f', '#ff5a4d']) : grey ? any(r, ['#e6e4f2', '#cfccdc', '#b5b2c6', '#f7f5ff']) : draw(r, { '#1f1a2e': 8 + deep * 60, '#3b2320': 14 + deep * 25, '#7a4a28': 26 * (1 - deep) + .5, '#c4482a': 9 * (1 - deep) + .2, '#e8b23c': 20 * (1 - deep) ** 2 + .1, '#f3d584': (kid ? 16 : 8) * (1 - deep) ** 2 + .05 });
  const style = draw(r, she
    ? { long: 24, bob: 16, pony: 15, bun: old ? 22 : 8, curl: 9 + deep * 6, braids: (kid ? 16 : 4) + deep * 6, short: old ? 14 : 5, afro: .4 + deep * 14, locs: .3 + deep * 6, wrap: kid ? .2 : 1 + deep * 5, quiff: 1.5, bald: .25 }
    : { short: 44, quiff: teen ? 22 : 10, curl: 9 + deep * 4, long: 5, bun: 2, pony: 2.5, afro: .4 + deep * 12, locs: .3 + deep * 8, bob: kid ? 6 : 1, braids: .5 + deep * 2, wrap: .4, bald: kid ? .1 : teen ? .4 : old ? 34 : 12 });
  // what grows in a face. A bearded woman is rare, and a bearded child is rarer still, but the pipe has seen both
  const face = draw(r, he ? kid ? { none: 999, beard: 1 } : teen ? { none: 80, stubble: 15, beard: 3, tache: 3 } : { none: 38, stubble: 18, beard: old ? 30 : 32, tache: old ? 16 : 8 } : kid ? { none: 1999, beard: 1 } : { none: 986, beard: 5, tache: 6, stubble: 3 });
  const red = colour === '#c4482a', shades = maybe(kid ? .05 : .15), glasses = !shades && maybe({ kid: .1, teen: .16, adult: .24, old: .62 }[age]);
  const hat = draw(r, { none: 30, beanie: 20, pom: kid ? 22 : 12, band: she ? 8 : 3, ears: kid || teen ? 10 : she ? 6 : 2.5, trapper: he ? 6 : 2, flat: old ? he ? 22 : 3 : .8, bear: kid ? 14 : .5, santa: 2, party: .7, viking: .5 });
  const kind = draw(r, { puffer: kid || teen ? 30 : 20, parka: 18, stripe: kid ? 14 : 8, two: teen ? 18 : 10, check: he ? 13 : 7, knit: old ? 24 : 12, plain: old ? 20 : 11 }), main = any(r, COATS), hatC = maybe(.3) ? main : any(r, COATS);
  const second = kind === 'puffer' || kind === 'plain' ? darker(main) : kind === 'check' ? darker(main, .5) : kind === 'parka' ? any(r, ['#f0dcb8', '#ffffff', '#c9c2ea', '#8a6a4a']) : maybe(.5) ? any(r, ACCENTS) : any(r, COATS);
  return {
    age, sex, h: kid ? bell(r, .72, .11) : bell(r, (he ? 1.06 : .99) - (old ? .04 : 0) - (teen ? .05 : 0), .1), w: kid ? bell(r, .86, .08) : Math.max(.84, bell(r, 1.02, .13) + (maybe(.14) ? .1 + r() * .14 : 0)),
    kid, old, skin, hair: [style, colour], beard: face === 'beard' ? colour : null, tache: face === 'tache' ? colour : null, stubble: face === 'stubble', brows: grey ? '#a9a5bd' : null,
    lips: maybe(she ? kid ? .02 : teen ? .35 : .5 : .015) ? any(r, ['#c4324f', '#d1476a', '#a02a44', '#8d3bb0', '#e8344e']) : null, freckles: maybe((red ? .65 : .16) * (1 - deep) ** 2 * (kid ? 1.4 : 1)), glasses, shades: shades ? any(r, ['#ff7a3c', '#35c9e8', '#ff5fa8', '#8dd63f', '#2b2140']) : null,
    hat: hat === 'none' ? null : [hat, hat === 'santa' ? '#e8344e' : hat === 'bear' ? any(r, ['#a86b3a', '#6b4630', '#f4efe6', '#8a8fa8']) : hatC, hat === 'trapper' ? '#f0dcb8' : hat === 'bear' ? '#e9c9a0' : hat === 'santa' ? '#ffffff' : maybe(.5) ? '#ffffff' : darker(hatC)],
    coat: [kind, main, second === main ? darker(main, .6) : second], legs: any(r, LEGS), scarf: maybe(.27) ? any(r, COATS) : null, mitt: maybe(.35) ? hatC : any(r, COATS), mug: !kid && maybe(.13), gap: bell(r, 5, .8), nose: bell(r, he ? 2 : 1.8, .6), round: bell(r, 1, .09), eye: bell(r, 1, .14)
  };
}
// How a person looks, in one line. Two people with the same line would look the same
export const looks = p => JSON.stringify([p.skin, p.hair, p.beard, p.tache, p.stubble, p.lips, p.freckles, p.glasses, p.shades, p.hat, p.coat, p.legs, p.scarf, p.mitt, p.kid]);
