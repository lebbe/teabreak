// What the two windows of the editor share: keys that are held while dragging, and dragging in the rulers
export const mac = /Mac|iPhone|iPad/.test(navigator.platform), touchy = matchMedia('(pointer:coarse)').matches, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const copying = e => mac ? e.altKey : e.ctrlKey, loose = e => mac ? e.metaKey : e.altKey; // the same two keys as in Live: one copies while you drag, the other lets go of the grid
export const CMD = mac ? '⌘' : 'Ctrl+', ALT = mac ? '⌥' : 'Ctrl', FREE = mac ? '⌘' : 'Alt', HELD = ['Shift', 'Control', 'Alt', 'Meta'];
export const $ = id => document.getElementById(id), css = (k, v) => document.documentElement.style.setProperty(k, v), px = k => parseFloat(document.documentElement.style.getPropertyValue(k));
export const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
// at: from the place of the pointer to a number. start(at, event) gives a function that is called with every new number, and with null at the end
export const slide = (el, at, start) => el.addEventListener('pointerdown', e => { if (e.button) return; e.preventDefault(); el.setPointerCapture(e.pointerId); const go = start(at(e), e), move = q => go(at(q)), stop = () => { el.removeEventListener('pointermove', move); el.removeEventListener('lostpointercapture', stop); go(null); }; el.addEventListener('pointermove', move); el.addEventListener('lostpointercapture', stop); });
// A loop that is drawn, moved and pulled at its ends. unit: how it snaps, size: how wide one is, in pixels. Twice: away with it
export function brace(el, at, { get, set, unit, last, size, clear }) {
  let before = 0; slide(el, at, (from, e) => {
    const now = performance.now(), [a, b] = get() || [-9e9, -9e9], near = 9 / size(), snap = v => Math.round(v / unit) * unit, put = (p, q) => { let x = clamp(Math.min(p, q), 0, last() - unit); set([x, clamp(Math.max(p, q), x + unit, last())]); }; if (now - before < 380) { before = 0; clear(); return () => {}; } before = now;
    const how = Math.abs(from - a) < near ? 'a' : Math.abs(from - b) < near ? 'b' : from > a && from < b && b - a < last() ? 'all' : 'new', first = Math.floor(from / unit) * unit;
    return v => { if (v === null || Math.abs(v - from) * size() < 3) return; before = 0; if (how === 'a') put(snap(v), b); else if (how === 'b') put(a, snap(v)); else if (how === 'all') { const d = clamp(snap(v - from), -a, last() - b); put(a + d, b + d); } else put(first, snap(v)); };
  });
}
