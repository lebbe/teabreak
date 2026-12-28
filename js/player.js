// Plays the song in the editor, with the same band as in the game. What is changed is heard at once, without a stop.
import { Band, BPM, FORM, part, hz } from './music.js';
import { toSong, size, KEYS, ROWS } from './song.js';
import * as sound from './sound.js';
const SIX = 60 / BPM / 4, WHOLE = FORM.reduce((n, [b]) => n + b, 0) * 16, KIT = { kick: ['soft', .6], clap: ['clap', .85], hat: ['hat', .5], shake: ['shake', .38] };
export class Player {
  constructor() { this.song = null; this.loop = [0, 128]; this.game = false; this.off = ''; this.band = null; this.queue = []; this.left = 0; document.addEventListener('visibilitychange', () => this.tick()); }
  // Phones only let sound in after a touch has ended, so this is called often. A silent switch should not silence an editor
  wake() { try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch { /* only new phones have it */ } sound.unlock(); this.line = sound.line(); return this.line; }
  get on() { return !!this.band; }
  sheet() { return { ...toSong(this.song), round: !this.game, form: this.game ? FORM : [[this.song.bars, 'kbghcs2']] }; }
  use(song) { const other = this.song?.wave !== song.wave; this.song = song; if (other) this.hush(); if (this.band) { if (other) this.play(this.at()); else this.band.learn(this.sheet()); } }
  mute(off) { this.off = off; if (this.band) this.band.off = off; }
  play(from = 0) {
    if (!this.wake()) return; this.stop(); const { ac, out } = this.line; this.gate = ac.createGain(); this.gate.connect(out); this.band = new Band(ac, this.gate, this.sheet()); this.band.off = this.off;
    this.n = Math.floor(this.game ? from % WHOLE : from >= size(this.song) ? this.loop[0] : from); this.left = this.n; this.next = ac.currentTime + .08; this.queue = []; this.tick(); this.timer = setInterval(() => this.tick(), 25);
  }
  stop() { const b = this.band; if (!b) return; this.left = this.at(); clearInterval(this.timer); this.band = null; this.queue = []; const g = this.gate, now = this.line.ac.currentTime; g.gain.setTargetAtTime(0, now, .015); b.leave(now); setTimeout(() => g.disconnect(), 300); }
  // Notes are handed over just ahead of time, so that a change is heard at once. A hidden page is only woken once a second, and needs more
  tick() {
    if (!this.band) return; const { ac } = this.line, end = ac.currentTime + (document.hidden ? 2.2 : .12); if (this.next < ac.currentTime) this.next = ac.currentTime + .03;
    while (this.next < end) { this.band.play(this.n, this.next); this.queue.push([this.next, this.n]); this.next += SIX; this.n++; if (!this.game && (this.n === this.loop[1] || this.n >= size(this.song))) this.n = this.loop[0]; }
  }
  // Where the song is right now, as it is heard
  at() { if (!this.band) return this.left; const { ac } = this.line, now = ac.currentTime - (ac.outputLatency || 0), q = this.queue; while (q.length > 1 && q[1][0] <= now) q.shift(); return q.length ? q[0][1] + Math.max(0, Math.min(.99, (now - q[0][0]) / SIX)) : this.left; }
  get place() { return part(Math.floor(this.at() / 16)); }
  // One note, to hear what is under the finger. Not while the song plays: then it is heard there
  hear(track, p) {
    if (this.band || !this.wake()) return; const { ac, out } = this.line, e = this.ear ||= new Band(ac, out, this.sheet()), t = ac.currentTime + .01; if (track === 'drums') { const [name, vol] = KIT[ROWS[p]]; return e.hit(name === 'soft' && this.song.hard ? 'hard' : name, t, vol); }
    const f = hz(KEYS[p % 12], Math.floor(p / 12) - 1); if (track === 'lead') e.tone(e.lead, f, t, .22, .62); else if (track === 'low') e.tone(e.bass, f, t, .25, .44); else e.tone(e.guitar, f, t, .25, .3);
  }
  hush() { this.ear?.leave(this.line.ac.currentTime); this.ear = null; }
}
