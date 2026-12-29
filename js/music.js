// The band. It plays the songs in songs/ live on the phone: punk chords, a bass that jumps an octave between the beats, a loud lead and techno drums. What a song is, is told in score.js, and editor.html makes them.
// All songs share one tempo and one count, so that one can take over from another without a stumble.
import { compile, load, BAR, ROWS } from './score.js';
import sunny from '../songs/sunny.js'; import ice from '../songs/ice.js'; import storm from '../songs/storm.js'; import night from '../songs/night.js'; import menuSong from '../songs/menu.js';
export const BPM = 142, PHRASE = 4; // a phrase is four bars, 16 beats: the only place where the song may change. They are counted from the bar the song goes back to
export const SONGS = Object.fromEntries(Object.entries({ sunny, ice, storm, night, menu: menuSong }).map(([id, o]) => [id, load(o)])); // one for each pipe, and one for the menus
const hz = p => 440 * 2 ** ((p - 69) / 12);

// The drums are worked out once, as plain numbers
function drums(ac) {
  const R = ac.sampleRate, make = (len, f) => { const b = ac.createBuffer(1, Math.ceil(len * R), R), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = f(i / R) * Math.min(1, (d.length - i) / (R * .01)); return b; };
  let last = 0; const noise = () => Math.random() * 2 - 1, high = () => { const n = noise(), v = n - last; last = n; return v * .6; };
  const kick = drive => { let turn = 0; return make(.34, t => { turn += (47 + 190 * Math.exp(-t * 38)) / R; return Math.tanh(Math.sin(turn * 2 * Math.PI) * drive * Math.exp(-t * 7)) * .95 + noise() * .35 * Math.exp(-t * 420); }); };
  return { soft: kick(2.2), hard: kick(6), clap: make(.22, t => high() * (t < .03 ? Math.exp(-(t % .01) * 260) : Math.exp(-(t - .03) * 24)) * 1.1), shake: make(.045, t => high() * Math.exp(-t * 90)), hat: make(.17, t => high() * Math.exp(-t * 17)), crash: make(1.5, t => high() * Math.exp(-t * 3.2)), snare: make(.13, t => (high() * .8 + Math.sin(t * 1250) * .5) * Math.exp(-t * 26)) };
}
// How each drum sounds in the mix. The shaker is a little louder on the beat
const HIT = { kick: .6, clap: .85, hat: .5, shake: .26, snare: .56, crash: .3 };
// What each instrument is made of: oscillators (shape, pitch, out of tune by so many cents, loudness), and a filter
const LEAD = s => ({ parts: [[s.wave, 1, -14, .3], [s.wave, 1, 0, .3], [s.wave, 1, 14, .3], ['square', .5, 0, .14]], tone: 6500, q: .8, echo: true });
const MAKE = { lead: LEAD, soft: LEAD, top: s => ({ parts: [[s.wave, 2, -9, .3], [s.wave, 2, 9, .3]], tone: 7500, q: .7, echo: true }), bass: s => ({ parts: [['sawtooth', 1, 0, .6], ['square', 1, 5, .35]], tone: s.bass, q: 3 }), guitar: () => ({ parts: [['sawtooth', 1, -6, .3], ['sawtooth', 1.5, 5, .3], ['sawtooth', 2, 8, .22]], tone: 2300, q: .7, fuzz: true }) };
export class Band {
  constructor(ac, to, where) {
    const song = typeof where === 'object' ? where : SONGS[where], s = song.sound; this.ac = ac; this.beat = 60 / BPM; this.step = 0; this.where = where; this.off = new Set(); this.kit = (Band.kits ||= new WeakMap()).get(ac) || drums(ac); Band.kits.set(ac, this.kit);
    const G = this.G = v => { const g = ac.createGain(); g.gain.value = v; return g; }; this.bus = G(s.loud); const tight = ac.createDynamicsCompressor(); tight.threshold.value = -14; tight.ratio.value = 5; tight.release.value = .12; this.cut = ac.createBiquadFilter(); this.cut.type = 'lowpass'; this.cut.frequency.value = s.air; this.cut.connect(tight).connect(this.bus).connect(to);
    this.drum = G(s.drums); this.drum.connect(this.cut); this.duck = G(1); this.duck.connect(this.cut); this.all = [];
    const echo = this.echo = ac.createDelay(1); this.again = G(s.echo[0]); this.wet = G(s.echo[1]); echo.delayTime.value = this.beat * .75; echo.connect(this.again).connect(echo); echo.connect(this.wet).connect(this.duck); this.learn(song);
  }
  // Takes in a song, or a change to it while it plays: that is for the editor. Only the instruments that are used are built
  learn(song) { this.song = song; this.map = compile(song); for (const b of song.blocks) if (MAKE[b.track]) this.voice(b.track); }
  voice(name) {
    const old = this[name]; if (old) return old; const { ac, G } = this, s = this.song.sound, { parts, tone, q, fuzz, echo } = MAKE[name](s), amp = G(0), f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = tone; f.Q.value = q; let into = f;
    if (fuzz) { into = ac.createWaveShaper(); into.curve = Float32Array.from({ length: 257 }, (_, i) => Math.tanh((i / 128 - 1) * 5)); into.connect(f); }
    const os = parts.map(([type, mul, cents, vol]) => { const o = ac.createOscillator(), g = G(vol); o.type = type; o.detune.value = cents; o.connect(g); g.connect(into); o.start(); this.all.push(o); return { o, mul }; });
    f.connect(amp); amp.connect(this.duck); if (echo) amp.connect(this.echo); return this[name] = { os, amp, f };
  }
  tone(v, f, t, len, vol, keep = .6) { if (t === undefined) return; for (const { o, mul } of v.os) o.frequency.setValueAtTime(f * mul, t); const g = v.amp.gain; g.cancelScheduledValues(t); g.setTargetAtTime(vol, t, .003); g.setTargetAtTime(vol * keep, t + .03, .06); g.setTargetAtTime(0, t + len - .02, .008); }
  hit(name, t, vol) { const b = this.ac.createBufferSource(), g = this.ac.createGain(); b.buffer = this.kit[name]; g.gain.value = vol; b.connect(g).connect(this.drum); b.start(t); }
  beatOn(row, t, i, v = 1) { const hard = this.song.sound.hard, name = ROWS[row]; if (row === 0) this.hit(hard ? 'hard' : 'soft', t, (hard ? .42 : HIT.kick) * v); else this.hit(name, t, (name === 'shake' && i % 4 === 0 ? .38 : HIT[name]) * v); }
  // One note. The bass is louder between the beats, the guitar on them
  sing(track, p, len, t, i, v = 1) {
    const s = this.song.sound, six = this.beat / 4, o = this.voice(track), f = hz(p); if (track === 'bass') return this.tone(o, f, t, six * (len * .85), (i % 4 ? .44 : .36) * v); if (track === 'guitar') return this.tone(o, f, t, six * (len - .5), (i % 4 ? .24 : .3) * v, len > 2 ? .8 : .5);
    if (track !== 'top') o.f.frequency.setTargetAtTime(s.bright[track === 'lead' ? 1 : 0], t, .01); this.tone(o, f, t, len * six - .015, { lead: .8, soft: .62, top: .3 }[track] * s.sing * v);
  }
  // Everything that starts on one sixteenth
  // leaving: the last bar before another song takes over, with a small roll to say so. taking: the first bar after
  play(n, t, leaving, taking) {
    const s = this.song.sound, i = n % BAR, at = this.map.wrap(n), e = this.map.steps[at]; if (s.swing && i % 2) t += this.beat / 4 * s.swing;
    for (const h of e.hits) { if (this.off.has(h.track) || leaving && (h.p === 4 || h.p === 0 && i >= 12)) continue; this.beatOn(h.p, t, i, h.v); if (h.p === 0) { const g = this.duck.gain; g.setTargetAtTime(s.duck, t, .004); g.setTargetAtTime(1, t + .05, this.beat * .2); } }
    if (taking && i === 0 && !e.hits.some(h => h.p === 5)) this.hit('crash', t, HIT.crash); if (leaving && (i >= 8 || !this.map.kick[Math.floor(at / BAR)] && i % 2 === 0)) this.hit('snare', t, .1 + i * .02);
    if (e.sweep !== undefined) { this.guitar?.f.frequency.setTargetAtTime(e.sweep || 2300, t, .1); this.bass?.f.frequency.setTargetAtTime(e.sweep ? e.sweep * .3 + s.bass * .6 : s.bass, t, .1); }
    for (const q of e.tones) if (!this.off.has(q.track)) this.sing(q.track, q.p, q.len, t, i, q.v);
  }
  get bar() { return Math.floor(this.map.wrap(this.step) / BAR); }
  starts(bar) { const { bars, back } = this.map, b = bar >= bars ? back : bar; return (b < back ? b : b - back) % PHRASE === 0; }
  // Whether the next sixteenth begins a phrase, and whether it lies in the last bar of one
  get edge() { return this.step % BAR === 0 && this.starts(this.bar); }
  get last() { return this.starts(this.bar + 1); }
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
      if (this.want && (!this.band || this.band.edge)) { const old = this.band; old?.leave(this.next); this.band = new Band(this.ac, this.cut, this.want); this.want = null; this.first = old ? 16 : 0; if (old && this.band.song.late) this.band.step = this.band.map.back * BAR; } // the menu song needs its intro only when it starts from silence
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
