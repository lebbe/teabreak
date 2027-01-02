// The picture people share, and passing it on.
import { drawScene, place, STAND } from './scene.js';
import { INK } from './art.js';
import { computer } from './device.js';
export const NAME = 'Tea Break 720', HOME = /(^|\.)(claude[\w-]*\.\w+|localhost|127\.0\.0\.1)$/.test(location.hostname) || self !== top ? '' : location.origin + location.pathname; // where the game is played. A preview has no address worth printing
const W = 1080, H = 1330, B = 54, A = W - 2 * B, num = v => Math.floor(v).toLocaleString('en-US');
export const fonts = () => Promise.race([Promise.all(['400 40px "Lilita One"', '800 40px Nunito'].map(f => document.fonts.load(f))), new Promise(r => setTimeout(r, 4000))]).catch(() => {}); // a canvas doesn't wait for fonts by itself
export async function picture(s, { look, depth, trail, where }) {
  await fonts(); const c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d'), shot = document.createElement('canvas'); shot.width = shot.height = A;
  const me = place(s); drawScene(shot.getContext('2d'), s, { x: me.x * .8, y: me.y, scale: A * .32 / STAND, cx: A / 2, cy: A * .9, w: A, h: A }, { look, time: 1, depth, trail, joy: s.by ? 0 : 1, grow: 1.6, sharp: true });
  x.fillStyle = '#fffdf8'; x.fillRect(0, 0, W, H); x.drawImage(shot, B, B); x.strokeStyle = INK; x.lineWidth = 6; x.strokeRect(B, B, A, A);
  const fit = (t, size, font, y, f) => { do x.font = `${size}px ${font}`; while (x.measureText(t).width > A && (size -= 2) > 20); x.fillStyle = f; x.fillText(t, B, y); };
  fit(`${num(s.score)} points`, 104, '"Lilita One",sans-serif', B + A + 104, INK); fit('Can you beat me?', 60, '"Lilita One",sans-serif', B + A + 180, '#c40f3b');
  x.fillStyle = INK; x.font = '800 38px Nunito,sans-serif'; x.fillText(HOME ? HOME.replace(/^https?:\/\/|\/$/g, '') : NAME, B, H - 34); if (where) { x.textAlign = 'right'; x.fillText(where, W - B, H - 34); x.textAlign = 'left'; };
  c.blob = await new Promise(r => c.toBlob(r, 'image/jpeg', .92)); return c;
}
export const text = s => `${num(s.score)} points in ${NAME}. Can you beat me?`; // short: the rest is on the picture
// Some browsers can only share text. Say so on the button, and let a held finger on the picture do the rest.
const files = (() => { try { return !!navigator.canShare?.({ files: [new File(['x'], 'x.jpg', { type: 'image/jpeg' })] }) && self === top; } catch { return false; } })(), can = self === top && !!navigator.share;
export const shareLabel = files ? 'Share picture' : can ? 'Share score' : 'Copy score', holdTip = !files && matchMedia('(pointer:coarse)').matches;
// Those browsers can't save blob: addresses, and crash on long data: ones. So: data:, kept under 90,000 characters.
function small(c) { for (const w of [860, 720, 600]) { const q = document.createElement('canvas'); q.width = w; q.height = Math.round(w * H / W); const x = q.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(c, 0, 0, q.width, q.height); for (const k of [.86, .76, .66]) { const u = q.toDataURL('image/jpeg', k); if (u.length < 90000 || w === 600 && k === .66) return u; } } }
export function show(img, c) { img.src = small(c); }
export async function share(c, message) {
  const words = `${message} ${HOME}`.trim();
  if (can) try { const file = new File([c.blob], 'tea-break-720.jpg', { type: 'image/jpeg' }), data = { text: words }; if (navigator.canShare?.({ files: [file], text: words })) data.files = [file]; await navigator.share(data); return 'Shared!'; } catch (e) { if (e.name === 'AbortError') return ''; }
  try { await navigator.clipboard.writeText(words); return 'Score copied, ready to paste'; } catch { return computer ? 'Right-click the picture to save it' : 'Hold the picture'; }
}
