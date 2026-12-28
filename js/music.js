// One song for each pipe and a theme for the menus, played live by the phone: punk chords, a bass that jumps an octave between the beats, a loud lead and techno drums.
// A melody is written bar by bar, one line for each chord: note.length, in sixteenths, r is a rest. Every bar is 16.
// A song may also write out its bass (low) and its guitar (riff) in the same way, and give kick, hat, shake and clap one pattern for each bar. The last note of a bar may ring on into the next one, which then starts with a rest. The editor (editor.html) writes all of this.
// All songs share one tempo and one count, so that one can take over from another without a stumble.
export const BPM = 142, PHRASE = 4; // a phrase is four bars, 16 beats: the only place where the song may change
export const SONGS = {
  sunny: { chords: ['D', 'A', 'B', 'G'], wave: 'sawtooth', kick: 'x...x...x...x...', hat: '..o...o...o...o.', shake: '.x.x.x.x.x.x.x.x', clap: '....x.......x...', tune: [
    'F#5.3 F#5.3 E5.2 D5.3 D5.3 A4.2', 'E5.3 E5.3 D5.2 C#5.4 A4.4', 'D5.3 D5.3 C#5.2 B4.3 D5.3 F#5.2', 'G5.3 F#5.3 D5.2 B4.4 D5.2 E5.2',
    'F#5.3 A5.3 F#5.2 D5.3 F#5.3 A5.2', 'E5.3 A5.3 E5.2 C#5.3 E5.3 A5.2', 'B5.3 A5.3 F#5.2 D5.4 F#5.4', 'G5.3 F#5.3 E5.2 D5.4 r.4'] },
  ice: { chords: ['E', 'C', 'G', 'D'], wave: 'square', kick: 'x...x...x...x...', hat: '..o...o...o...o.', shake: 'x.xxx.xxx.xxx.xx', clap: '....x..x....x...', tune: [
    'E5.2 B4.2 E5.2 G5.4 F#5.2 E5.4', 'E5.2 C5.2 E5.2 G5.4 A5.2 G5.4', 'D5.2 B4.2 D5.2 G5.4 F#5.2 D5.4', 'F#5.3 E5.3 D5.2 F#5.4 A5.4',
    'B5.2 G5.2 E5.2 B5.4 A5.2 G5.4', 'G5.2 E5.2 C5.2 G5.4 A5.2 B5.4', 'D6.3 B5.3 G5.2 B5.4 A5.4', 'A5.3 F#5.3 D5.2 E5.4 F#5.4'] },
  storm: { chords: ['A', 'D', 'E', 'D'], wave: 'sawtooth', hard: 1, kick: 'x...x...x...x.x.', hat: '..o...o...o...o.', shake: 'xxxxxxxxxxxxxxxx', clap: '....x.......x..x', tune: [
    'A4.2 A4.2 C#5.2 A4.2 E5.3 C#5.3 A4.2', 'D5.2 D5.2 F#5.2 D5.2 A5.3 F#5.3 D5.2', 'E5.2 E5.2 G#5.2 E5.2 B5.3 G#5.3 E5.2', 'A5.3 F#5.3 D5.2 F#5.4 E5.4',
    'C#5.3 E5.3 A5.2 C#6.4 B5.2 A5.2', 'A5.3 F#5.3 A5.2 D6.4 C#6.2 A5.2', 'B5.3 G#5.3 B5.2 E6.4 D6.2 B5.2', 'A5.2 A5.2 F#5.2 F#5.2 A5.4 r.4'] },
  night: { chords: ['F#', 'A', 'E', 'B'], wave: 'sawtooth', hard: 1, kick: 'x...x...x...x...', hat: '..o...o...o...oo', shake: '.xxx.xxx.xxx.xxx', clap: '....x.......x...', tune: [
    'F#5.3 C#5.3 F#5.2 A5.3 G#5.3 F#5.2', 'E5.3 C#5.3 E5.2 A5.4 E5.4', 'G#5.3 E5.3 G#5.2 B5.3 A5.3 G#5.2', 'F#5.3 D#5.3 F#5.2 B5.4 F#5.4',
    'C#6.3 A5.3 F#5.2 C#6.3 B5.3 A5.2', 'C#6.4 A5.2 E5.2 A5.4 B5.4', 'B5.3 G#5.3 E5.2 B5.3 C#6.3 B5.2', 'D#6.4 C#6.2 B5.2 F#5.4 r.4'] } };
// How the minute is built: bars, and who plays. k kick, b bass, g guitar, h hats, c clap, s shaker, r drum roll at the end, 1-3 the lead: thin, full, with an octave on top
export const FORM = [[4, 'kbghr'], [8, 'kbghc1'], [8, 'kbghcs2r'], [4, 'g1r'], [8, 'kbghcs3'], [4, 'kbhcsr'], [8, 'kbghcs3r']];
const KEYS = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
export const hz = (name, octave) => 440 * 2 ** ((KEYS.indexOf(name) + (octave + 1) * 12 - 69) / 12);
export const line = bar => { let at = 0; return bar.split(' ').map(w => { const [n, len] = w.split('.'), q = { at, len: +len, f: n === 'r' ? 0 : hz(n.slice(0, -1), +n.at(-1)), name: n }; at += +len; return q; }); };
export const part = (bar, form = FORM) => { const all = form.reduce((n, [b]) => n + b, 0), once = form[0][0]; let b = bar < all ? bar : once + (bar - all) % (all - once); for (const [n, who, x] of form) { if (b < n) return { who, bar: b, of: n, x }; b -= n; } };

// The menus and the title have a theme of their own, by the same band. The hook is a jump: always the same ramp (A4) and the same landing, and a little higher each time: F sharp, G, A, B. It is in D, with the same four chords as Sunny, so it hands over well. The chords climb with it and do not come home before bar 16.
const TUNES = {
  jump: { chords: ['D', 'G', 'A', 'B', 'D', 'G', 'A', 'B', 'G', 'D', 'A', 'B', 'G', 'A', 'D', 'D'], tune: [
    'F#5.6 D5.2 E5.2 D5.2 r.2 A4.2', 'G5.6 D5.2 E5.2 D5.2 r.2 A4.2', 'A5.6 E5.2 F#5.2 E5.2 r.2 A4.2', 'B5.4 A5.2 F#5.6 r.4',
    'F#5.6 D5.2 E5.2 D5.2 r.2 A4.2', 'G5.6 D5.2 E5.2 D5.2 r.2 A4.2', 'A5.3 G5.3 E5.2 C#5.4 r.2 E5.2', 'F#5.6 E5.2 D5.4 r.4',
    'r.2 B4.2 D5.2 B4.4 D5.2 E5.4', 'F#5.4 E5.2 D5.4 A4.2 r.4', 'r.2 A4.2 C#5.2 A4.4 C#5.2 E5.4', 'F#5.3 E5.3 D5.2 B4.4 r.2 A4.2',
    'G5.6 D5.2 E5.2 D5.2 r.2 A4.2', 'A5.6 E5.2 F#5.2 E5.2 r.2 A4.2', 'A5.3 F#5.3 D5.2 E5.3 F#5.3 E5.2', 'D5.8 r.8'] },
  ride: { chords: ['B', 'D', 'G', 'A', 'B', 'D', 'G', 'A', 'B', 'D', 'G', 'A', 'G', 'A', 'G', 'A'], tune: [
    'r.2 F#5.2 F#5.2 D5.2 F#5.4 E5.2 D5.2', 'A4.6 r.2 D5.2 E5.2 F#5.4', 'r.2 G5.2 G5.2 D5.2 G5.4 E5.2 D5.2', 'E5.6 r.2 C#5.2 D5.2 E5.4',
    'r.2 F#5.2 F#5.2 D5.2 F#5.4 E5.2 D5.2', 'A4.6 r.2 D5.2 E5.2 F#5.4', 'G5.3 E5.3 D5.2 B4.4 D5.4', 'E5.8 r.8',
    'r.2 F#5.2 F#5.2 D5.2 F#5.4 E5.2 D5.2', 'A4.6 r.2 F#5.2 G5.2 A5.4', 'r.2 B5.2 B5.2 G5.2 B5.4 A5.2 G5.2', 'E5.6 r.2 C#5.2 D5.2 E5.4',
    'r.2 D5.2 D5.2 B4.2 D5.4 E5.2 D5.2', 'E5.6 r.2 E5.2 F#5.2 A5.4', 'B5.3 A5.3 G5.2 D5.4 G5.4', 'E5.10 r.6'] },
  hang: { chords: ['B', 'G', 'D', 'A', 'B', 'G', 'A', 'A'], tune: ['r.8 F#5.6 D5.2', 'E5.4 D5.8 r.4', 'r.8 F#5.6 D5.2', 'E5.4 C#5.8 r.4', 'r.8 F#5.6 A5.2', 'B5.4 G5.8 r.4', 'r.16', 'r.12 A4.2 A4.2'] },
  ramp: { chords: ['D', 'G', 'A', 'B', 'D', 'G', 'A', 'A'], tune: ['r.16', 'r.16', 'r.16', 'r.16', 'r.16', 'r.16', 'r.16', 'r.14 A4.2'] } }; // a hole in the melody, up to the next take-off
// A part of the theme: bars, who plays (* is a crash), and how: which tune and from which bar, patterns for each hand (the bass in semitones over the root, c is the octave) and the loudness of the guitar and the filter that opens or closes over the part
const FOUR = 'x...x...x...x...', LAZY = 'x.....x...x.....', OFF = '..o...o...o...o.', how = (name, x = {}) => ({ kick: FOUR, hat: OFF, shake: 'x.xxx.xxx.xxx.xx', clap: '....x.......x...', strum: 'x..x..x.........', from: 0, amp: 1, sweep: [1500, 1500], chords: TUNES[name].chords, lines: TUNES[name].tune.map(line), name, ...x });
export const THEME = { wave: 'sawtooth', loud: .4, air: 8500, swing: .14, duck: .45, drums: .7, sing: .78, bright: [2300, 4200], echo: [.44, .5], bass: 2000, tunes: TUNES, form: [
  [2, 'bghs1', how('ramp', { from: 6, strum: 'x...............', sweep: [800, 1700], amp: .75 })],
  [8, 'kbghs1', how('jump', { kick: LAZY, amp: .6 })],
  [8, 'kbghsc1r', how('jump', { from: 8, sweep: [1500, 2000], amp: .8 })],
  [8, 'kbghsc*', how('ramp', { bass: '0.c.0.c.0.7.c.7.', strum: 'x..x..x.x..x..x.', sweep: [1000, 3200], amp: 1.3 })],
  [16, 'kbghsc2*r', how('ride', { strum: 'x.....x...x.....', sweep: [2000, 2000] })],
  [8, 'bgh1cr', how('hang', { hat: 'o...............', clap: '........x.......', bass: '0.....0...7.....', strum: 'x...............', sweep: [1100, 1900], amp: .65 })],
  [8, 'kbghsc2*', how('jump', { sweep: [2000, 2000] })],
  [8, 'kbghsc3', how('jump', { from: 8, strum: 'x..x..x.x..x..x.', sweep: [2300, 2300] })],
  [8, 'kbghs1', how('ramp', { kick: LAZY, bass: '0.c.0.7.0.c.7.c.', sweep: [2600, 900], amp: 1.1 })]] };

// The drums are worked out once, as plain numbers
function drums(ac) {
  const R = ac.sampleRate, make = (len, f) => { const b = ac.createBuffer(1, Math.ceil(len * R), R), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = f(i / R) * Math.min(1, (d.length - i) / (R * .01)); return b; };
  let last = 0; const noise = () => Math.random() * 2 - 1, high = () => { const n = noise(), v = n - last; last = n; return v * .6; };
  const kick = drive => { let turn = 0; return make(.34, t => { turn += (47 + 190 * Math.exp(-t * 38)) / R; return Math.tanh(Math.sin(turn * 2 * Math.PI) * drive * Math.exp(-t * 7)) * .95 + noise() * .35 * Math.exp(-t * 420); }); };
  return { soft: kick(2.2), hard: kick(6), clap: make(.22, t => high() * (t < .03 ? Math.exp(-(t % .01) * 260) : Math.exp(-(t - .03) * 24)) * 1.1), shake: make(.045, t => high() * Math.exp(-t * 90)), hat: make(.17, t => high() * Math.exp(-t * 17)), crash: make(1.5, t => high() * Math.exp(-t * 3.2)), snare: make(.13, t => (high() * .8 + Math.sin(t * 1250) * .5) * Math.exp(-t * 26)) };
}
export const LOUD = .5;
const beat = (row, bar) => typeof row === 'string' ? row : row[bar % row.length]; // one pattern for all bars, or one for each
const run = (row, i) => { let n = 1; while (i + n < 16 && row[i + n] === '.') n++; return n; }; // how long until the next one in a pattern
export class Band {
  constructor(ac, to, where) {
    const s = typeof where === 'object' ? where : where === 'menu' ? THEME : SONGS[where], G = v => { const g = ac.createGain(); g.gain.value = v; return g; }; this.ac = ac; this.beat = 60 / BPM; this.step = 0; this.where = where; this.off = ''; this.learn(s); this.kit = (Band.kits ||= new WeakMap()).get(ac) || drums(ac); Band.kits.set(ac, this.kit);
    this.bus = G(s.loud || LOUD); const tight = ac.createDynamicsCompressor(); tight.threshold.value = -14; tight.ratio.value = 5; tight.release.value = .12; this.cut = ac.createBiquadFilter(); this.cut.type = 'lowpass'; this.cut.frequency.value = s.air || 19000; this.cut.connect(tight).connect(this.bus).connect(to);
    this.drum = G(s.drums || 1); this.drum.connect(this.cut); this.duck = G(1); this.duck.connect(this.cut); this.all = [];
    const voice = (parts, tone, q, dirt) => { const amp = G(0), f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = tone; f.Q.value = q; const os = parts.map(([type, mul, cents, vol]) => { const o = ac.createOscillator(), g = G(vol); o.type = type; o.detune.value = cents; o.connect(g); if (dirt) g.connect(dirt); else g.connect(f); o.start(); this.all.push(o); return { o, mul }; }); if (dirt) dirt.connect(f); f.connect(amp); return { os, amp, f }; };
    const fuzz = ac.createWaveShaper(); fuzz.curve = Float32Array.from({ length: 257 }, (_, i) => Math.tanh((i / 128 - 1) * 5));
    this.bass = voice([['sawtooth', 1, 0, .6], ['square', 1, 5, .35]], s.bass || 900, 3); this.bass.amp.connect(this.duck);
    this.guitar = voice([['sawtooth', 1, -6, .3], ['sawtooth', 1.5, 5, .3], ['sawtooth', 2, 8, .22]], 2300, .7, fuzz); this.guitar.amp.connect(this.duck);
    this.lead = voice([[s.wave, 1, -14, .3], [s.wave, 1, 0, .3], [s.wave, 1, 14, .3], ['square', .5, 0, .14]], 6500, .8); this.top = voice([[s.wave, 2, -9, .3], [s.wave, 2, 9, .3]], 7500, .7);
    const echo = ac.createDelay(1), [again, much] = s.echo || [.34, .3], back = G(again), wet = G(much); echo.delayTime.value = this.beat * .75; echo.connect(back).connect(echo); echo.connect(wet).connect(this.duck); for (const v of [this.lead, this.top]) { v.amp.connect(this.duck); v.amp.connect(echo); }
  }
  learn(s) { this.song = s; [this.lines, this.low, this.riff] = [s.tune, s.low, s.riff].map(l => l?.map(line)); } // also while it plays, for the editor
  tone(v, f, t, len, vol, keep = .6) { if (t === undefined) return; for (const { o, mul } of v.os) o.frequency.setValueAtTime(f * mul, t); const g = v.amp.gain; g.cancelScheduledValues(t); g.setTargetAtTime(vol, t, .003); g.setTargetAtTime(vol * keep, t + .03, .06); g.setTargetAtTime(0, t + len - .02, .008); }
  hit(name, t, vol) { const b = this.ac.createBufferSource(), g = this.ac.createGain(); b.buffer = this.kit[name]; g.gain.value = vol; b.connect(g).connect(this.drum); b.start(t); }
  // Everything that starts on one sixteenth
  // leaving: the last bar before another song takes over, with a small roll to say so. taking: the first bar after
  play(n, t, leaving, taking) {
    const s = this.song, i = n % 16, bar = Math.floor(n / 16), six = this.beat / 4, p = part(bar, s.form), x = p.x || s, at = p.x ? x.from + p.bar : bar, has = c => p.who.includes(c) && !this.off.includes(c), root = x.chords[at % x.chords.length], calm = !p.who.includes('k'), final = p.bar === p.of - 1, roll = has('r') && final || leaving;
    if (s.swing && i % 2) t += six * s.swing;
    if (i === 0 && p.bar === 0 && !s.round && !this.off.includes('r') && (!p.x || has('*') || taking)) this.hit('crash', t, .3);
    if (has('k') && beat(x.kick, at)[i] === 'x' && !(roll && i >= 12)) { this.hit(s.hard ? 'hard' : 'soft', t, s.hard ? .42 : .6); const g = this.duck.gain; g.setTargetAtTime(s.duck || .28, t, .004); g.setTargetAtTime(1, t + .05, this.beat * .2); }
    if (has('h') && beat(x.hat, at)[i] === 'o') this.hit('hat', t, .5); if (has('s') && beat(x.shake, at)[i] === 'x') this.hit('shake', t, i % 4 ? .26 : .38); if (has('c') && beat(x.clap, at)[i] === 'x') this.hit('clap', t, .85);
    if (roll && (calm ? i % 2 === 0 || i >= 8 : i >= 8)) this.hit('snare', t, leaving ? .1 + i * .02 : .2 + i * .03);
    if (p.x && i % 4 === 0) { const [a, b] = x.sweep, f = a * (b / a) ** ((p.bar + i / 16) / p.of); this.guitar.f.frequency.setTargetAtTime(f, t, .1); this.bass.f.frequency.setTargetAtTime(f * .3 + s.bass * .6, t, .1); }
    const low = KEYS.indexOf(root) < (p.x ? 6 : 4) ? 2 : 1, bass = x.bass || '0.c.0.c.0.c.0.c.', strum = x.strum || (calm ? 'x...............' : 'x.x.x.x.x.x.x.x.');
    const { low: deep, riff } = this, on = l => l[at % l.length].find(q => q.at === i && q.f), db = deep && has('b') && on(deep), dg = riff && !calm && has('g') && on(riff); // written out: played as it stands. The calm parts still hold the chord
    if (db) this.tone(this.bass, db.f, t, six * (db.len * .85), i % 4 ? .44 : .36);
    if (dg) this.tone(this.guitar, dg.f, t, six * (dg.len - .5), (i % 4 ? .24 : .3) * (x.amp || 1), dg.len > 2 ? .8 : .5);
    if (!deep && has('b') && bass[i] !== '.') this.tone(this.bass, hz(root, low) * 2 ** (parseInt(bass[i], 16) / 12), t, six * (run(bass, i) * .85), i % 4 ? .44 : .36); // the root on the beat, an octave up between the beats
    if ((!riff || calm) && has('g') && strum[i] === 'x') { const long = run(strum, i); this.tone(this.guitar, hz(root, low + 1), t, six * (long - .5), (i % 4 ? .24 : .3) * (x.amp || 1), calm || long > 2 ? .8 : .5); }
    const loud = has('3') ? 3 : has('2') ? 2 : has('1') ? 1 : 0, sing = s.sing || 1, [thin, full] = s.bright || [2600, 6500], lines = x.lines || this.lines; if (loud) for (const q of lines[at % lines.length]) if (q.at === i && q.f) { this.lead.f.frequency.setTargetAtTime(loud > 1 ? full : thin, t, .01); this.tone(this.lead, q.f, t, q.len * six - .015, (loud > 1 ? .8 : .62) * sing); if (loud > 2) this.tone(this.top, q.f, t, q.len * six - .015, .3 * sing); }
  }
  get bar() { return Math.floor(this.step / 16); }
  // Whether the next sixteenth begins a phrase, and whether it lies in the last bar of one
  get edge() { return this.step % 16 === 0 && part(this.bar, this.song.form).bar % PHRASE === 0; }
  get last() { const p = part(this.bar, this.song.form); return p.bar % PHRASE === PHRASE - 1 || p.bar === p.of - 1; }
  // Nothing new is played, but the echo rings out over the next song
  leave(t) { for (const o of this.all) o.stop(t + 3); setTimeout(() => this.bus.disconnect(), (t - this.ac.currentTime + 3.2) * 1000); }
}
// ---- live ----
// The conductor keeps one count for as long as there is music. A new song is only asked for: the one that plays finishes its phrase first
export class Conductor {
  constructor(ac, out) { this.ac = ac; this.cut = ac.createBiquadFilter(); this.cut.type = 'lowpass'; this.cut.frequency.value = OPEN; this.level = ac.createGain(); this.level.gain.value = .0001; this.cut.connect(this.level).connect(out); this.level.gain.setTargetAtTime(1, ac.currentTime, .2); this.next = ac.currentTime + .06; this.band = this.want = null; this.first = 0; }
  ask(where) { this.want = this.band?.where === where ? null : where; }
  until(end) {
    if (this.next < this.ac.currentTime) this.next = this.ac.currentTime + .03;
    while (this.next < end) {
      if (this.want && (!this.band || this.band.edge)) { const old = this.band; old?.leave(this.next); this.band = new Band(this.ac, this.cut, this.want); this.want = null; this.first = old ? 16 : 0; if (old && this.band.song.form) this.band.step = this.band.song.form[0][0] * 16; } // the theme needs its intro only when it starts from silence
      const b = this.band; if (!b) return; b.play(b.step++, this.next, !!this.want && b.last, this.first-- > 0); this.next += b.beat / 4;
    }
  }
  open(f, soon) { this.cut.frequency.cancelScheduledValues(0); this.cut.frequency.setTargetAtTime(f, this.ac.currentTime, soon); }
  loud(v) { this.level.gain.cancelScheduledValues(0); this.level.gain.setTargetAtTime(v, this.ac.currentTime, .2); }
}
// Notes are handed over well ahead of time, so that a slow moment on the screen is not heard
const AHEAD = .8, OPEN = 19000, FAR = 520, NEAR = 1300; let leader = null, timer = 0;
function ask(line, where) { if (!line) return; if (!leader) { leader = new Conductor(line.ac, line.out); timer = setInterval(() => leader.until(leader.ac.currentTime + AHEAD), 40); } leader.ask(where); }
// The countdown is heard through a half-open door, whatever plays. It opens when he drops in
export function start(line, where) { ask(line, where); leader?.open(NEAR, .25); leader?.loud(1); }
export function go() { leader?.open(OPEN, .03); }
export function menu(line) { ask(line, 'menu'); leader?.open(OPEN, .2); leader?.loud(1); }
export function stop(fade = .12) { const l = leader; if (!l) return; leader = null; clearInterval(timer); l.level.gain.setTargetAtTime(0, l.ac.currentTime, fade); l.band?.leave(l.ac.currentTime); setTimeout(() => l.cut.disconnect(), fade * 6000 + 300); }
export const far = q => leader?.open(q ? FAR : OPEN, q ? .06 : .12); // as if from another room: when he falls, in a pause, and at the end
export const quiet = q => leader?.loud(q ? .55 : 1);
export const playing = () => leader && { where: leader.band?.where, step: leader.band?.step, want: leader.want };
