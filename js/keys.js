// The keyboard plays like a thumb. Space is the thumb on the glass. An arrow is a swipe, and in the air, where a swipe is a touch of its own,
// it is also the thumb: held down it keeps him spinning. On the snow only Space holds, so that letting go of it is always what jumps.
import { LATE } from './sim.js';
const stillTime = s => !!s.air?.held && s.air.t <= LATE * s.pipe.win; // he rode over the edge holding, and letting go still counts as the jump

export class Keys {
  constructor() { this.clear(); }
  clear() { this.queue = []; this.held = new Set(); }
  down(key) { this.queue.push([key, true]); } // 'space', 'up', 'down', 'left' or 'right'
  up(key) { this.queue.push([key, false]); }
  // Before each step: puts what the keys did into input. No more after letting go: an arrow right behind it belongs to the jump, not to the snow.
  // finger: someone is holding the mouse button, and then the arrows are only swipes
  take(input, s, finger) {
    while (this.queue.length) {
      const [key, on] = this.queue.shift(), arrow = key !== 'space';
      if (on) { if (!arrow || !finger && (s.air || s.popped)) { if (!this.held.size) input.press = true; this.held.add(key); } if (arrow) input.swipes.push(key); }
      else if (this.held.delete(key) && (!this.held.size || !arrow && stillTime(s))) { this.held.clear(); input.release = true; return; }
    }
  }
}
