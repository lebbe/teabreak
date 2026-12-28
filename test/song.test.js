import test from 'node:test'; import assert from 'node:assert/strict';
import { SONGS, Band, line } from '../js/music.js'; import * as S from '../js/song.js';
const n = (at, len, p) => ({ at, len, p }), song = lead => ({ ...S.blank('x'), lead }), show = l => l.map(q => `${q.at}+${q.len}:${q.p}`).join(' ');

test('every song in the game can be opened and written out again without a change', () => {
  for (const [id, s] of Object.entries(SONGS)) { const o = S.open(s, id); assert.ok(S.whole(o), id); assert.deepEqual(S.toSong(o), s); const back = new Function(`return {${S.code(o, id)}}`)(); assert.deepEqual(back[id], s); }
  assert.deepEqual(Object.values(SONGS).map(s => S.KEYS[S.open(s).key]), ['D', 'G', 'A', 'E']); assert.ok(S.whole(S.blank('new')));
});
test('bass, guitar and drums of its own, and notes across the bar, survive the trip', () => {
  let s = { ...S.blank('x'), lead: [n(12, 8, 74), n(24, 40, 76), n(70, 2, 78)] }; s = { ...s, low: S.move('low', s, [s.low[3]], 0, 2).notes, riff: S.stretch('riff', s, [s.riff[0]], 6).notes, drums: S.add('drums', s, n(3, 1, 0)).notes };
  const out = S.toSong(s); assert.equal(out.tune[0], 'r.12 D5.8'); assert.equal(out.tune[1], 'r.4 r.4 E5.40'); assert.equal(out.tune[2], 'r.16'); assert.equal(out.kick.length, 8); assert.equal(typeof out.hat, 'string');
  const back = S.open(out, 'x'); for (const t of Object.keys(S.TRACKS)) assert.equal(show(back[t]), show(s[t]), t);
});
test('one note at a time: what is put down wins, as in Live', () => {
  const s = song([n(0, 8, 70), n(8, 4, 72), n(12, 4, 74)]);
  assert.equal(show(S.add('lead', s, n(4, 2, 80)).notes), '0+4:70 4+2:80 8+4:72 12+4:74'); assert.equal(show(S.add('lead', s, n(6, 4, 80)).notes), '0+6:70 6+4:80 12+4:74');
  assert.equal(show(S.stretch('lead', s, [s.lead[0]], 5).notes), '0+13:70'); assert.equal(show(S.stretch('lead', s, s.lead, 2).notes), '0+8:70 8+4:72 12+6:74', 'together they do not eat each other');
  assert.equal(show(S.stretch('lead', s, [s.lead[1]], -20).notes), '0+8:70 8+1:72 12+4:74'); assert.equal(show(S.stretch('lead', s, [s.lead[1]], -3, true).notes), '0+5:70 5+7:72 12+4:74');
  assert.equal(S.add('drums', s, n(0, 1, 0)).notes.length, s.drums.length, 'a hit on a hit is one hit');
});
test('a group keeps its shape at the edges, and a copy leaves the first one', () => {
  const s = song([n(2, 2, 88), n(6, 2, 80)]); assert.equal(show(S.move('lead', s, s.lead, -9, 9).notes), '0+2:90 4+2:82'); assert.equal(show(S.move('lead', s, s.lead, 999, 0).notes), '122+2:88 126+2:80');
  assert.equal(show(S.move('lead', s, [s.lead[0]], 8, 0, true).notes), '2+2:88 6+2:80 10+2:88');
});
test('paste: whole bars for long groups, a clean landing, and octaves between instruments', () => {
  const s = song([n(0, 6, 70), n(8, 4, 72), n(18, 2, 80), n(30, 4, 81)]), clip = S.pick('lead', s.lead.slice(0, 2)); assert.equal(clip.long, 16); assert.equal(S.pick('lead', [n(0, 3, 70), n(3, 3, 71)]).long, 6);
  assert.equal(show(S.paste('lead', s, clip, 16).notes), '0+6:70 8+4:72 16+6:70 24+4:72'); assert.equal(S.paste('lead', s, clip, 128), null); assert.equal(S.paste('drums', s, clip, 0), null);
  assert.deepEqual(S.paste('low', s, clip, 0).sel.map(q => q.p), [46, 48]);
});
test('a new chord takes bass and guitar along, and back again is as before', () => { const s = S.blank('x'), a = S.chord(s, 1, 'F#'); assert.equal(a.low[8].p % 12, 6); assert.ok(!S.toSong(a).low, 'still the plain bass'); assert.deepEqual(S.toSong(S.chord(a, 1, 'A')), S.toSong(s)); for (const k of S.KEYS) assert.ok(S.whole(S.chord(s, 0, k)), k); });
test('longer, shorter, chopped and tidied', () => {
  const s = song([n(1, 3, 70), n(60, 8, 72)]); assert.equal(show(S.resize(s, 4).lead), '1+3:70 60+4:72'); assert.equal(S.resize(s, 16).lead.length, 4); assert.ok(S.whole(S.resize(s, 16)));
  assert.equal(show(S.chop('lead', s, [s.lead[1]], 4).sel), '60+4:72 64+4:72'); assert.equal(show(S.quantize('lead', s, [s.lead[0]], 4).sel), '0+3:70');
});
test('something else in the memory is not a song', () => { for (const x of [null, {}, { ...S.blank('x'), bars: 5 }, song([n(127, 4, 70)]), song([n(0, 4, 7)]), song('no')]) assert.ok(!S.whole(x)); });
test('the MIDI file has five whole tracks', () => { const b = S.midiFile(S.open(SONGS.ice), 142), v = new DataView(b.buffer); let at = 14, k = 0; while (at < b.length) { assert.equal(String.fromCharCode(...b.slice(at, at + 4)), 'MTrk'); at += 8 + v.getUint32(at + 4); assert.deepEqual([...b.slice(at - 3, at)], [255, 47, 0]); k++; } assert.equal(at, b.length); assert.equal(k, 5); });
test('the engine plays what is written: also bass, guitar and drums of its own', () => {
  const s = S.toSong({ ...song([n(12, 8, 74)]), low: [n(3, 5, 40)], riff: [n(1, 2, 50)], drums: [n(16, 1, 0)] }), got = [], b = Object.create(Band.prototype); b.off = ''; b.learn({ ...s, round: true, form: [[8, 'kbghcs2']] });
  Object.assign(b, { beat: 1, duck: { gain: { setTargetAtTime() {} } }, bass: 'bass', guitar: 'guitar', lead: { f: { frequency: { setTargetAtTime() {} } } }, hit: name => got.push([i, name]), tone: v => got.push([i, v.f ? 'lead' : v]) }); let i = 0; for (; i < 128; i++) b.play(i, i);
  assert.deepEqual(got, [[1, 'guitar'], [3, 'bass'], [12, 'lead'], [16, 'soft']]); b.off = 'k'; got.length = 0; i = 16; b.play(16, 0); assert.deepEqual(got, []); assert.equal(line(s.tune[1])[0].name, 'r');
});
