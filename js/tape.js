// A run as it was played: what the thumb did and when. blurt.trade keeps the scores, and plays the tape itself to see that
// the score is real (src/game-rules there holds a copy of the rules). So change nothing in the rules, or in here, without
// raising RULES in store.js and handing blurt.trade the new copy: `npm run game-rules` over there.
//
// The bytes: version, the score (4), the number of steps (2), and then one entry for each step where something happened:
// how many steps since the last one, what the thumb did with how many swipes, and the swipes.
import { create, step, RIDERS, PIPES } from './sim.js';

const VERSION = 1, HEAD = 7, WAYS = ['up', 'down', 'left', 'right'];
export const MOST = 6000; // steps. A run is one minute, and a little more when the bell rings in the air

const toText = bytes => { let s = ''; for (const b of bytes) s += String.fromCharCode(b); return btoa(s).replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, ''); };
const toBytes = text => Uint8Array.from(atob(text.replaceAll('-', '+').replaceAll('_', '/')), c => c.charCodeAt(0));

export class Tape {
  constructor() { this.list = []; this.n = this.was = 0; this.paused = false; }
  // The game was paused: whatever he held is let go, without a jump
  pause() { this.paused = true; }
  add(input) {
    this.n++; const swipes = input.swipes.slice(0, 31), does = (input.press ? 1 : 0) | (input.release ? 2 : 0) | (this.paused ? 4 : 0) | swipes.length << 3; if (!does) return;
    let gap = this.n - this.was; this.was = this.n; this.paused = false; while (gap > 127) { this.list.push(gap & 127 | 128); gap >>= 7; } this.list.push(gap, does, ...swipes.map(w => WAYS.indexOf(w)));
  }
  text(score) { return this.n <= MOST ? toText([VERSION, score >>> 24 & 255, score >>> 16 & 255, score >>> 8 & 255, score & 255, this.n >> 8, this.n & 255, ...this.list]) : null; }
}
// What a pause does to a run
export const letDrop = s => { s.held = false; s.arm = null; };

// Plays a tape. Throws if it is no tape. said: the score the game wrote on it
export function replay({ tape, board, detail, seed }) {
  const v = toBytes(tape); if (v[0] !== VERSION || v.length < HEAD || !Object.hasOwn(PIPES, board) || !Object.hasOwn(RIDERS, detail)) throw new Error('Not a tape');
  const s = create(detail, board, seed), steps = v[5] << 8 | v[6]; let at = HEAD, next = 0, n = 0; if (steps > MOST) throw new Error('Not a tape');
  const look = () => { if (at >= v.length) { next = Infinity; return; } let gap = 0, k = 0, b; do { b = v[at++]; gap |= (b & 127) << k; k += 7; } while (b & 128); if (!(gap > 0)) throw new Error('Not a tape'); next += gap; };
  look();
  while (s.mode !== 'over') {
    if (++n > steps) throw new Error('The run is longer than the tape'); const input = { press: false, release: false, swipes: [] };
    if (n === next) { const does = v[at++]; if (does & 4) letDrop(s); input.press = !!(does & 1); input.release = !!(does & 2); for (let k = does >> 3; k > 0; k--) { const w = WAYS[v[at++]]; if (!w) throw new Error('Not a tape'); input.swipes.push(w); } look(); }
    step(s, input);
  }
  if (n !== steps || next !== Infinity) throw new Error('The tape is longer than the run');
  return { score: s.score, said: ((v[1] << 24) | (v[2] << 16) | (v[3] << 8) | v[4]) >>> 0, steps };
}
