// Small pictures that are drawn once and then used many times: people, trees.
// The number is fixed. When all are taken, the one that has been unused the longest is wiped and drawn again.
// To make a new canvas each time is much slower on a phone, and throwing them away makes it stop to tidy up, which is heard in the music.
export class Stamps {
  constructor(max, width, height, scale) { Object.assign(this, { max, width, height, scale, used: new Map(), spare: [] }); }
  has(key) { return this.used.has(key); }
  // draw(c) gets a clean canvas, with 0,0 in the upper left corner
  get(key, draw) {
    let canvas = this.used.get(key);
    if (canvas) this.used.delete(key); // put back below, as the last one used
    else {
      canvas = this.blank(); const c = canvas.getContext('2d');
      c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, canvas.width, canvas.height);
      c.save(); c.scale(this.scale, this.scale); c.lineJoin = c.lineCap = 'round'; draw(c); c.restore();
    }
    this.used.set(key, canvas); return canvas;
  }
  blank() {
    if (this.spare.length) return this.spare.pop();
    if (this.used.size >= this.max) { const [oldest, canvas] = this.used.entries().next().value; this.used.delete(oldest); return canvas; }
    const canvas = document.createElement('canvas'); canvas.width = Math.ceil(this.width * this.scale); canvas.height = Math.ceil(this.height * this.scale); return canvas;
  }
  clear() { this.spare.push(...this.used.values()); this.used.clear(); }
}
