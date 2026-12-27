// Small signs that tell how a trick is done: which way to swipe, and whether it is before the jump or in the air
const INK = '#1c1235', RED = '#c40f3b';
const WAY = { up: 'M0 9V-8M-7 -2L0 -9L7 -2', down: 'M0 -9V8M-7 2L0 9L7 2', side: 'M-9 0H9M-4 -6L-10 0L-4 6M4 -6L10 0L4 6', right: 'M-9 0H8M2 -7L9 0L2 7', left: 'M9 0H-8M-2 -7L-9 0L-2 7' };
// d: up, down, left, right, or side (either way)
export const arrow = d => `<svg class="way" viewBox="-13 -13 26 26" fill="none" stroke="${RED}" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"><path d="${WAY[d]}"/></svg>`;
// Keep the thumb down
export const hold = `<svg class="way" viewBox="-13 -13 26 26"><circle r="5" fill="${RED}"/><circle r="10" fill="none" stroke="${RED}" stroke-width="3"/></svg>`;
// The wall of the pipe, with the rider still on the snow, or up over the edge
export const moment = when => `<svg class="moment" role="img" aria-label="${WHEN[when]}" viewBox="0 0 36 30" fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="M2 27Q23 27 25 11H34V28.500H2Z" fill="#fff" stroke="${INK}" stroke-width="2.6"/>${when === 'air' ? `<path d="M22 9Q20 3 14 4" stroke="${INK}" stroke-width="2" stroke-dasharray="1 3.500"/><circle cx="10" cy="7" r="5" fill="${RED}" stroke="${INK}" stroke-width="2.2"/>` : `<path d="M5 23Q10 23 12 21.500" stroke="${INK}" stroke-width="2" stroke-dasharray="1 3.500"/><circle cx="16" cy="17.500" r="5" fill="${RED}" stroke="${INK}" stroke-width="2.2"/>`}</svg>`;
export const WHEN = { snow: 'Before the jump', air: 'In the air' };
export const badge = when => `<span class="when ${when}">${moment(when)}${WHEN[when]}</span>`;
