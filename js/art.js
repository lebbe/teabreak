// Small drawing kit: SVG path strings, thick outlines, flat colours. The same strings work on a canvas (Path2D) and in an <svg>.
export const INK = '#1c1235', R = Math.PI / 180;
// Paths are kept, so that they are read only once. Many are used in one frame and never again, so when it is full, only those used lately live on
let kept = new Map(), before = new Map();
export const P = d => { let p = kept.get(d); if (!p) { if (kept.size > 1500) { before = kept; kept = new Map(); } kept.set(d, p = before.get(d) || new Path2D(d)); } return p; };
export const shape = (c, d, f, w = 5) => { const p = P(d); if (w) { c.lineWidth = w; c.strokeStyle = INK; c.stroke(p); } if (f) { c.fillStyle = f; c.fill(p); } };
export const flat = (c, d, f) => shape(c, d, f, 0);
export const line = (c, d, s, w) => { c.lineWidth = w; c.strokeStyle = s; c.stroke(P(d)); };
export const oval = (c, x, y, rx, ry, f, w = 5, a = 0) => { c.beginPath(); c.ellipse(x, y, rx, ry, a, 0, 7); if (w) { c.lineWidth = w; c.strokeStyle = INK; c.stroke(); } if (f) { c.fillStyle = f; c.fill(); } };
export const put = (c, x, y, k, deg, fn, flip = 1) => { c.save(); c.translate(x, y); c.rotate(deg * R); c.scale(k * flip, k); fn(); c.restore(); };
// Everything that stands on the ground gets one of these, so that nothing floats
export const shadow = (c, x, y, rx, f = 'rgba(28,18,53,.22)') => oval(c, x, y, rx, rx * .28, f, 0);
export const words = (c, t, x, y, size, f = '#fff', max = 900) => { do c.font = `${size}px "Lilita One",sans-serif`; while (c.measureText(t).width > max && --size > 12); c.textAlign = 'center'; c.lineWidth = size * .22; c.strokeStyle = INK; c.strokeText(t, x, y); c.fillStyle = f; c.fillText(t, x, y); };
