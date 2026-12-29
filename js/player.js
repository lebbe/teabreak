// Plays what is in the editor, with the same band as in the game. What is changed is heard at once, without a stop.
import { Band, BPM } from './music.js';
import { kind } from './score.js';
import * as sound from './sound.js';
const SIX = 60 / BPM / 4;
export class Player {
  // sheet() tells what to play: { song, loop, limit, off }. loop: from and to, in sixteenths. limit: where a piece ends. off: the tracks that are silent
  constructor(sheet) { this.sheet = sheet; this.band = null; this.queue = []; this.left = 0; document.addEventListener('visibilitychange', () => this.tick()); }
  // Phones only let sound in after a touch has ended, so this is called often. A silent switch should not silence an editor
  wake() { try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch { /* only new phones have it */ } sound.unlock(); this.line = sound.line(); return this.line; }
  get on() { return !!this.band; }
  // The song has changed. Notes can be changed while it plays, but another sound needs a new band
  fresh() { const s = this.now = this.sheet(), key = JSON.stringify(s.song.sound); if (this.ear && this.earKey !== key) { this.ear.leave(this.line.ac.currentTime); this.ear = null; } if (!this.band) return; if (this.key !== key) return this.play(this.at()); this.band.learn(s.song); this.band.off = s.off; }
  play(from = 0) {
    if (!this.wake()) return; this.stop(); const { ac, out } = this.line, s = this.now = this.sheet(); this.gate = ac.createGain(); this.gate.connect(out); this.band = new Band(ac, this.gate, s.song); this.band.off = s.off; this.key = JSON.stringify(s.song.sound);
    this.n = this.band.map.wrap(Math.floor(from)); this.left = this.n; this.next = ac.currentTime + .08; this.queue = []; this.tick(); this.timer = setInterval(() => this.tick(), 25);
  }
  stop() { const b = this.band; if (!b) return; this.left = this.at(); clearInterval(this.timer); this.band = null; this.queue = []; const g = this.gate, now = this.line.ac.currentTime; g.gain.setTargetAtTime(0, now, .015); b.leave(now); setTimeout(() => g.disconnect(), 300); }
  // Notes are handed over just ahead of time, so that a change is heard at once. A hidden page is only woken once a second, and needs more
  tick() {
    if (!this.band) return; const { ac } = this.line, end = ac.currentTime + (document.hidden ? 2.2 : .12), { loop, limit } = this.now; if (this.next < ac.currentTime) this.next = ac.currentTime + .03;
    while (this.next < end) { this.n = this.band.map.wrap(this.n); this.band.play(this.n, this.next); this.queue.push([this.next, this.n]); this.next += SIX; this.n++; if (loop && (this.n === loop[1] || limit && this.n >= limit)) this.n = loop[0]; }
  }
  // Where the song is right now, as it is heard
  at() { if (!this.band) return this.left; const { ac } = this.line, now = ac.currentTime - (ac.outputLatency || 0), q = this.queue; while (q.length > 1 && q[1][0] <= now) q.shift(); return q.length ? q[0][1] + Math.max(0, Math.min(.99, (now - q[0][0]) / SIX)) : this.left; }
  // One note, to hear what is under the finger. Not while the song plays: then it is heard there
  hear(track, p, v = 1) { if (this.band || !this.wake()) return; const { ac, out } = this.line, { song } = this.sheet(); if (!this.ear) { this.ear = new Band(ac, out, { ...song, blocks: [] }); this.earKey = JSON.stringify(song.sound); } const t = ac.currentTime + .01; if (kind(track) === 'drums') this.ear.beatOn(p, t, 0, v); else this.ear.sing(track, p, 2, t, 0, v); }
}
