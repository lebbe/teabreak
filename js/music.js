// One song for each pipe, played live by the phone: punk chords, a bass that jumps an octave between the beats, a loud lead and techno drums.
// A melody is written bar by bar, one line for each chord: note.length, in sixteenths, r is a rest. Every bar is 16.
export const SONGS = {
  sunny: { bpm: 150, chords: ['D', 'A', 'B', 'G'], wave: 'sawtooth', kick: 'x...x...x...x...', hat: '..o...o...o...o.', shake: '.x.x.x.x.x.x.x.x', clap: '....x.......x...', tune: [
    'F#5.3 F#5.3 E5.2 D5.3 D5.3 A4.2', 'E5.3 E5.3 D5.2 C#5.4 A4.4', 'D5.3 D5.3 C#5.2 B4.3 D5.3 F#5.2', 'G5.3 F#5.3 D5.2 B4.4 D5.2 E5.2',
    'F#5.3 A5.3 F#5.2 D5.3 F#5.3 A5.2', 'E5.3 A5.3 E5.2 C#5.3 E5.3 A5.2', 'B5.3 A5.3 F#5.2 D5.4 F#5.4', 'G5.3 F#5.3 E5.2 D5.4 r.4'] },
  ice: { bpm: 142, chords: ['E', 'C', 'G', 'D'], wave: 'square', kick: 'x...x...x...x...', hat: '..o...o...o...o.', shake: 'x.xxx.xxx.xxx.xx', clap: '....x..x....x...', tune: [
    'E5.2 B4.2 E5.2 G5.4 F#5.2 E5.4', 'E5.2 C5.2 E5.2 G5.4 A5.2 G5.4', 'D5.2 B4.2 D5.2 G5.4 F#5.2 D5.4', 'F#5.3 E5.3 D5.2 F#5.4 A5.4',
    'B5.2 G5.2 E5.2 B5.4 A5.2 G5.4', 'G5.2 E5.2 C5.2 G5.4 A5.2 B5.4', 'D6.3 B5.3 G5.2 B5.4 A5.4', 'A5.3 F#5.3 D5.2 E5.4 F#5.4'] },
  storm: { bpm: 160, chords: ['A', 'D', 'E', 'D'], wave: 'sawtooth', hard: 1, kick: 'x...x...x...x.x.', hat: '..o...o...o...o.', shake: 'xxxxxxxxxxxxxxxx', clap: '....x.......x..x', tune: [
    'A4.2 A4.2 C#5.2 A4.2 E5.3 C#5.3 A4.2', 'D5.2 D5.2 F#5.2 D5.2 A5.3 F#5.3 D5.2', 'E5.2 E5.2 G#5.2 E5.2 B5.3 G#5.3 E5.2', 'A5.3 F#5.3 D5.2 F#5.4 E5.4',
    'C#5.3 E5.3 A5.2 C#6.4 B5.2 A5.2', 'A5.3 F#5.3 A5.2 D6.4 C#6.2 A5.2', 'B5.3 G#5.3 B5.2 E6.4 D6.2 B5.2', 'A5.2 A5.2 F#5.2 F#5.2 A5.4 r.4'] },
  night: { bpm: 152, chords: ['F#', 'A', 'E', 'B'], wave: 'sawtooth', hard: 1, kick: 'x...x...x...x...', hat: '..o...o...o...oo', shake: '.xxx.xxx.xxx.xxx', clap: '....x.......x...', tune: [
    'F#5.3 C#5.3 F#5.2 A5.3 G#5.3 F#5.2', 'E5.3 C#5.3 E5.2 A5.4 E5.4', 'G#5.3 E5.3 G#5.2 B5.3 A5.3 G#5.2', 'F#5.3 D#5.3 F#5.2 B5.4 F#5.4',
    'C#6.3 A5.3 F#5.2 C#6.3 B5.3 A5.2', 'C#6.4 A5.2 E5.2 A5.4 B5.4', 'B5.3 G#5.3 E5.2 B5.3 C#6.3 B5.2', 'D#6.4 C#6.2 B5.2 F#5.4 r.4'] } };
// How the minute is built: bars, and who plays. k kick, b bass, g guitar, h hats, c clap, s shaker, r drum roll at the end, 1-3 the lead: thin, full, with an octave on top
export const FORM = [[4, 'kbghr'], [8, 'kbghc1'], [8, 'kbghcs2r'], [4, 'g1r'], [8, 'kbghcs3'], [4, 'kbhcsr'], [8, 'kbghcs3r']], WAIT = 'bg';
const LOOP = FORM.reduce((n, [b]) => n + b, 0), KEYS = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
export const hz = (name, octave) => 440 * 2 ** ((KEYS.indexOf(name) + (octave + 1) * 12 - 69) / 12);
export const line = bar => { let at = 0; return bar.split(' ').map(w => { const [n, len] = w.split('.'), q = { at, len: +len, f: n === 'r' ? 0 : hz(n.slice(0, -1), +n.at(-1)), name: n }; at += +len; return q; }); };
export const part = bar => { let b = bar < LOOP ? bar : FORM[0][0] + (bar - LOOP) % (LOOP - FORM[0][0]); for (const [n, who] of FORM) { if (b < n) return { who, bar: b, of: n }; b -= n; } };

// The drums are worked out once, as plain numbers
function drums(ac) {
  const R = ac.sampleRate, make = (len, f) => { const b = ac.createBuffer(1, Math.ceil(len * R), R), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = f(i / R) * Math.min(1, (d.length - i) / (R * .01)); return b; };
  let last = 0; const noise = () => Math.random() * 2 - 1, high = () => { const n = noise(), v = n - last; last = n; return v * .6; };
  const kick = drive => { let turn = 0; return make(.34, t => { turn += (47 + 190 * Math.exp(-t * 38)) / R; return Math.tanh(Math.sin(turn * 2 * Math.PI) * drive * Math.exp(-t * 7)) * .95 + noise() * .35 * Math.exp(-t * 420); }); };
  return { soft: kick(2.2), hard: kick(6), clap: make(.22, t => high() * (t < .03 ? Math.exp(-(t % .01) * 260) : Math.exp(-(t - .03) * 24)) * 1.1), shake: make(.045, t => high() * Math.exp(-t * 90)), hat: make(.17, t => high() * Math.exp(-t * 17)), crash: make(1.5, t => high() * Math.exp(-t * 3.2)), snare: make(.13, t => (high() * .8 + Math.sin(t * 1250) * .5) * Math.exp(-t * 26)) };
}
export class Band {
  constructor(ac, to, where) {
    const s = this.song = SONGS[where], G = v => { const g = ac.createGain(); g.gain.value = v; return g; }; this.ac = ac; this.beat = 60 / s.bpm; this.step = 0; this.live = false; this.lines = s.tune.map(line); this.kit = (Band.kits ||= new WeakMap()).get(ac) || drums(ac); Band.kits.set(ac, this.kit);
    this.bus = G(.0001); const tight = ac.createDynamicsCompressor(); tight.threshold.value = -14; tight.ratio.value = 5; tight.release.value = .12; this.cut = ac.createBiquadFilter(); this.cut.type = 'lowpass'; this.cut.frequency.value = 520; this.cut.connect(tight).connect(this.bus).connect(to);
    this.drum = G(1); this.drum.connect(this.cut); this.duck = G(1); this.duck.connect(this.cut); this.all = [];
    const voice = (parts, tone, q, dirt) => { const amp = G(0), f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = tone; f.Q.value = q; const os = parts.map(([type, mul, cents, vol]) => { const o = ac.createOscillator(), g = G(vol); o.type = type; o.detune.value = cents; o.connect(g); if (dirt) g.connect(dirt); else g.connect(f); o.start(); this.all.push(o); return { o, mul }; }); if (dirt) dirt.connect(f); f.connect(amp); return { os, amp, f }; };
    const fuzz = ac.createWaveShaper(); fuzz.curve = Float32Array.from({ length: 257 }, (_, i) => Math.tanh((i / 128 - 1) * 5));
    this.bass = voice([['sawtooth', 1, 0, .6], ['square', 1, 5, .35]], 900, 3); this.bass.amp.connect(this.duck);
    this.guitar = voice([['sawtooth', 1, -6, .3], ['sawtooth', 1.5, 5, .3], ['sawtooth', 2, 8, .22]], 2300, .7, fuzz); this.guitar.amp.connect(this.duck);
    this.lead = voice([[s.wave, 1, -14, .3], [s.wave, 1, 0, .3], [s.wave, 1, 14, .3], ['square', .5, 0, .14]], 6500, .8); this.top = voice([[s.wave, 2, -9, .3], [s.wave, 2, 9, .3]], 7500, .7);
    const echo = ac.createDelay(1), back = G(.34), wet = G(.3); echo.delayTime.value = this.beat * .75; echo.connect(back).connect(echo); echo.connect(wet).connect(this.duck); for (const v of [this.lead, this.top]) { v.amp.connect(this.duck); v.amp.connect(echo); }
  }
  tone(v, f, t, len, vol, keep = .6) { if (t === undefined) return; for (const { o, mul } of v.os) o.frequency.setValueAtTime(f * mul, t); const g = v.amp.gain; g.setTargetAtTime(vol, t, .003); g.setTargetAtTime(vol * keep, t + .03, .06); g.setTargetAtTime(0, t + len - .02, .008); }
  hit(name, t, vol) { const b = this.ac.createBufferSource(), g = this.ac.createGain(); b.buffer = this.kit[name]; g.gain.value = vol; b.connect(g).connect(this.drum); b.start(t); }
  // Everything that starts on one sixteenth
  play(n, t) {
    const s = this.song, i = n % 16, bar = Math.floor(n / 16), six = this.beat / 4, p = this.live ? part(bar) : { who: WAIT, bar, of: 99 }, has = c => p.who.includes(c), root = s.chords[bar % 4], calm = !has('k'), final = p.bar === p.of - 1, roll = has('r') && final;
    if (this.live && i === 0 && p.bar === 0) this.hit('crash', t, .3);
    if (has('k') && s.kick[i] === 'x' && !(roll && i >= 12)) { this.hit(s.hard ? 'hard' : 'soft', t, s.hard ? .42 : .6); const g = this.duck.gain; g.setTargetAtTime(.28, t, .004); g.setTargetAtTime(1, t + .05, this.beat * .2); }
    if (has('h') && s.hat[i] === 'o') this.hit('hat', t, .5); if (has('s') && s.shake[i] === 'x') this.hit('shake', t, i % 4 ? .26 : .38); if (has('c') && s.clap[i] === 'x') this.hit('clap', t, .85);
    if (roll && (calm ? i % 2 === 0 || i >= 8 : i >= 8)) this.hit('snare', t, .2 + i * .03);
    if (has('b') && i % 2 === 0) this.tone(this.bass, hz(root, KEYS.indexOf(root) < 4 ? 2 : 1) * (i % 4 ? 2 : 1), t, six * 1.7, i % 4 ? .44 : .36); // the root on the beat, an octave up between the beats
    if (has('g') && (calm && this.live ? i === 0 : i % 2 === 0)) this.tone(this.guitar, hz(root, KEYS.indexOf(root) < 4 ? 3 : 2), t, calm && this.live ? six * 15.5 : six * 1.5, i % 4 ? .24 : .3, calm ? .8 : .5);
    const loud = has('3') ? 3 : has('2') ? 2 : has('1') ? 1 : 0; if (loud) for (const q of this.lines[bar % 8]) if (q.at === i && q.f) { this.lead.f.frequency.setTargetAtTime(loud > 1 ? 6500 : 2600, t, .01); this.tone(this.lead, q.f, t, q.len * six - .015, loud > 1 ? .8 : .62); if (loud > 2) this.tone(this.top, q.f, t, q.len * six - .015, .3); }
  }
  open(q, soon = .08) { this.cut.frequency.cancelScheduledValues(0); this.cut.frequency.setTargetAtTime(q ? 19000 : 520, this.ac.currentTime, soon); }
}
// ---- live ----
const AHEAD = .14; let band = null, timer = 0, next = 0;
function tick() { const b = band; if (!b) return; const now = b.ac.currentTime; if (next < now) next = now + .03; while (next < now + AHEAD) { if (b.due && b.step % 4 === 0) { b.due = false; b.live = true; b.step = 0; } b.play(b.step++, next); next += b.beat / 4; } }
export function stop(fade = .12) { const b = band; if (!b) return; band = null; clearInterval(timer); b.bus.gain.setTargetAtTime(0, b.ac.currentTime, fade); for (const o of b.all) o.stop(b.ac.currentTime + fade * 6); setTimeout(() => b.bus.disconnect(), fade * 6000 + 300); }
export const LOUD = .5;
// While the countdown runs only bass and guitar are heard, far away. The drums come on the beat after he drops in
export function start(line, where) { stop(.03); if (!line) return; band = new Band(line.ac, line.out, where); band.bus.gain.setTargetAtTime(LOUD, line.ac.currentTime, .1); next = line.ac.currentTime + .06; timer = setInterval(tick, 40); }
export function go() { if (band) { band.due = true; band.open(true, .03); } }
export const far = q => band?.open(!q, q ? .06 : .12); // as if from another room: when he falls, in a pause, and at the end
export const quiet = q => band?.bus.gain.setTargetAtTime(q ? LOUD * .55 : LOUD, band.ac.currentTime, .2);
export const playing = () => band && { live: band.live, step: band.step };
