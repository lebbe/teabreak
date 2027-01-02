import { create, step, DT, RIDERS, TRICKS, MINUTE, PIPES, METER } from './sim.js';
import { cover } from './cover.js';
import { drawScene, place, pace, raised, Effects, Trail, SPEED } from './scene.js';
import { LOOKS, OUTFITS, dress, svg, POSES } from './figure.js';
import { check as achieve, count, riderOpen, pipeOpen, wearOpen, opened, onward, next, tidy, WHERE, ORDER } from './unlocks.js';
import { STAR, POWER, road, starRow, goal, missionList, riderList, wearList, pipePic, face, figure, short, pipeList, leftToDo } from './menu.js';
import { load, save, RULES } from './store.js';
import { arrive, leave as moveOut } from './move.js';
import { join } from './blurt.js';
import { Tape, letDrop } from './tape.js';
import { picture, show, share, holdTip, text, fonts } from './share.js';
import { arrow, moment, hold } from './signs.js';
import { manual, picture as still1, play as move } from './manual.js';
import { VERSION, newer, update } from './version.js';
import * as sound from './sound.js';
import * as music from './music.js';
import { School, LESSONS, NAMES } from './school.js';
import { Keys } from './keys.js';
import { computer, words, dress as speak } from './device.js';

const $ = id => document.getElementById(id), stage = $('stage'), cv = $('view'), ctx = cv.getContext('2d'), num = v => Math.floor(v).toLocaleString('en-US');
const WIDE = 625, SWIPE = 14, QUICK = 130; // world units across the screen; how far the thumb goes, within how many ms, before it is a swipe
const store = arrive(load(), save), wipe = () => { for (const id of Object.keys(store)) if (id !== 'muted' && id !== 'rules') delete store[id]; store.done = tidy(null); }; // a clean sheet: only the sound setting stays
 if (store.rules !== RULES) { store.bests = {}; store.rules = RULES; } if (store.done?.v !== 5) wipe(); store.done = tidy(store.done); if (!store.bests || typeof store.bests !== 'object') store.bests = {}; store.best = +store.best || 0; store.tries = +store.tries || 0;
if (!LOOKS[store.who] || !riderOpen(store.done, store.who)) store.who = 'billie';
// each rider has a pipe and clothes of his own
if (!store.own || typeof store.own !== 'object') store.own = {};
const mine = (who = store.who) => { const o = store.own[who] ||= {}; if (!WHERE.includes(o.where) || !pipeOpen(store.done, who, o.where)) o.where = 'sunny'; if (!OUTFITS[o.wear] || !wearOpen(store.done, who, o.wear)) o.wear = 'own'; return o; };
const keys = new Keys(), input = { press: false, release: false, swipes: [] }, waiting = () => ({ mode: 'idle', town: store.tries + 1, who: store.who, where: mine().where, pipe: PIPES[mine().where], wind: PIPES[mine().where].wind ? 1 : 0, call: null, p: 0, v: 0, face: 1, dir: 1, bend: 0, rise: 0, tick: 0, rest: 0, by: '', air: null, arm: null, score: 0, left: MINUTE, flow: 0, stats: {} });
let state = 'enter', entered = 0, s = waiting(), was = place(s), fx = new Effects(), trail = new Trail(), scale = 1, cx = 0, cy = 0, ceil = 0, last = 0, acc = 0, time = 0, depth = 0, joy = 0, endAt = 0, shot = null, finger = null, box = { top: 0, bottom: 0 }, news = { outfit: [] }, stars = 0, wait = 0, drop = 0, low = 0, lite = false, slow = 0, todraw = [], doneNow = [], school = null, glad = 0;
const half = () => typeof store.school === 'number', green = () => half() || !store.school && !store.done.stars.length; // the tutorial comes first: until it is done or skipped, that is where the first touch leads
const look0 = () => dress(store.who, mine().wear), look = () => dress(s.who, mine(s.who).wear);

// ---- fitting the phone ----
// Some browsers ask us to stay clear of the clock although their own address bar already keeps us below it. Then the inset counts twice.
const notch = document.createElement('div'); notch.style.cssText = 'position:absolute;visibility:hidden;height:env(safe-area-inset-top)'; stage.append(notch);
function topInset() { const ask = notch.offsetHeight, a = [screen.width, screen.height], full = innerHeight > innerWidth ? Math.max(...a) : Math.min(...a), clear = ask > 0 && full - innerHeight > ask + 40; document.documentElement.style.setProperty('--top', clear ? '0px' : `${ask}px`); return clear ? 0 : ask; }
// How far down the words at the top reach. He never flies up behind them
function headroom() { const card = school ? $('school').offsetTop + $('school').offsetHeight + 8 : 0; $('call').style.setProperty('--low', `${card}px`); ceil = (topInset() + Math.max(128, $('call').hidden ? 0 : (school ? card : 66) + $('call').offsetHeight, card + 8)) * cv.width / stage.clientWidth; }
function resize() {
  const d = Math.min(devicePixelRatio || 1, lite ? 1.25 : 2), W = stage.clientWidth, H = stage.clientHeight; cv.width = Math.round(W * d); cv.height = Math.round(H * d); scale = Math.min(W / WIDE, H / 1010) * d; cx = cv.width / 2; cy = cv.height * .83; headroom();
  const r = $('figure').getBoundingClientRect(), o = stage.getBoundingClientRect(); if (r.height) box = { top: (r.top - o.top) * d, bottom: (o.bottom - r.bottom) * d }; paint(1);
}

// ---- one thumb: hold to crouch, let go to stand up or jump, swipe for tricks ----
const all = document.documentElement; // the whole screen, also beside the game on a tablet
// A touch belongs to the screen it began on. The click a phone sends after a touch, or the second half of a double tap, must not press what has just come up under the finger
let since = 0, pressed = 0; const settled = t => t > since + 300, changed = () => { since = performance.now(); requestAnimationFrame(() => { since = performance.now(); }); };
for (const id of ['start', 'career', 'pick', 'brief', 'lesson', 'end', 'pause', 'sheet']) new MutationObserver(changed).observe($(id), { attributes: true, attributeFilter: ['hidden'] });
all.addEventListener('pointerdown', e => { pressed = e.timeStamp; }, true);
all.addEventListener('click', e => { if (e.detail && !settled(pressed)) { e.preventDefault(); e.stopImmediatePropagation(); } }, true); // a click without a finger, from the keyboard, has no detail
all.addEventListener('pointerdown', e => {
  const on = state === 'pause' && e.target.closest('#on'); // the thumb that says go on is already holding
  if (!on && (e.target.closest('button,#sheet,#end,#pick,#career,#pause') || state === 'end' || state === 'pause' || state === 'lesson') || finger || state !== 'run' && !settled(e.timeStamp)) return; sound.unlock();
  if (on) resume(); if (state === 'start') return green() ? learn() : careers(); if (state === 'ready') dropIn(); if (state !== 'run') return;
  try { all.setPointerCapture(e.pointerId); } catch { /* old browsers */ } finger = { id: e.pointerId, x: e.clientX, y: e.clientY, way: '', last: performance.now(), path: [{ x: e.clientX, y: e.clientY, t: performance.now() }] }; input.press = true;
});
const WAY = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] }, BACK = { up: 'down', down: 'up', left: 'right', right: 'left' };
all.addEventListener('pointermove', e => { if (e.pointerId !== finger?.id) return; const now = performance.now(), path = finger.path; if (now - finger.last > 110) { finger.way = ''; path.length = 0; path.push({ x: finger.x, y: finger.y, t: now }); } finger.last = now; finger.x = e.clientX; finger.y = e.clientY;
  path.push({ x: e.clientX, y: e.clientY, t: now }); while (path.length > 1 && now - path[0].t > QUICK) path.shift(); // a thumb that rests and slides slowly is not swiping
  if (finger.way) { // has the thumb turned? Then the next swipe is measured from where it turns again
    const back = finger.way === 'back', [dx, dy] = WAY[back ? finger.was : finger.way], at = e.clientX * dx + e.clientY * dy, gone = finger.far - at;
    if (!back) { finger.far = Math.max(finger.far, at); if (gone > 6) { finger.was = finger.way; finger.way = 'back'; finger.ret = 0; } }
    if (finger.way === 'back' && gone > finger.ret) { finger.ret = gone; path.splice(0, path.length - 1); if (gone >= SWIPE && dy && s.air && !s.arm) { finger.way = BACK[finger.was]; finger.far = -at; input.swipes.push(finger.way); } return; }
  }
  const x = e.clientX - path[0].x, y = e.clientY - path[0].y; if (Math.hypot(x, y) < SWIPE) return;
  // one swipe is one long movement. It counts again after a stop, or when the thumb has gone back for a new one. The way back is not a swipe, except between two grabs
  const way = Math.abs(x) > Math.abs(y) ? x > 0 ? 'right' : 'left' : y > 0 ? 'down' : 'up'; path.splice(0, path.length - 1); if (way === finger.way) return;
  if (finger.way === 'back' && way === BACK[finger.was]) return;
  input.swipes.push(way); finger.way = way; finger.far = e.clientX * WAY[way][0] + e.clientY * WAY[way][1]; });
const lift = e => { if (e.pointerId !== finger?.id) return; if (state === 'run') input.release = true; finger = null; };
all.addEventListener('pointerup', lift); all.addEventListener('pointercancel', lift);
all.addEventListener('contextmenu', e => { if (e.target !== $('photo')) e.preventDefault(); });
const ARROWS = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right' };
addEventListener('keydown', e => { if (state === 'run') document.activeElement?.blur(); /* a button clicked earlier must not take the keys */ else if (e.target.closest?.('button') && /^( |Enter)$/.test(e.key)) return; if (e.key === ' ' || ARROWS[e.key]) e.preventDefault(); if (e.repeat) return; if (e.key === 'Escape' && !$('sheet').hidden) return $('ready').onclick(); if (e.key === 'Escape' && (state === 'run' || state === 'pause')) return state === 'run' ? pause() : resume();
  if (e.key === ' ') { sound.unlock(); if (state === 'lesson') return $('lesson').querySelector('button').click(); if (!$('sheet').hidden) return; if (state === 'start') return green() ? learn() : careers(); else if (state === 'pick' || state === 'career') return; else if (state === 'ready') dropIn(); else if (state === 'end') return $('again').onclick(); else if (state === 'pause') { if (e.target.closest?.('button')) return; resume(); } if (state === 'run') keys.down('space'); } else if (ARROWS[e.key] && state === 'run') keys.down(ARROWS[e.key]); });
addEventListener('keyup', e => { const key = e.key === ' ' ? 'space' : ARROWS[e.key]; if (key && state === 'run') keys.up(key); });
addEventListener('blur', () => { if (keys.held.size) pause(); }); // another window gets the keys now, and we would never hear that they were let go

// The theme plays on through the title and the menus. Most phones keep it silent until the first touch, so every touch there asks again
const theme = () => music.menu(sound.line()), wake = () => { if (['start', 'career', 'pick'].includes(state)) { sound.unlock(); theme(); } };
for (const type of ['pointerup', 'click', 'keyup']) addEventListener(type, wake);
const only = (...ids) => { for (const id of ['start', 'career', 'pick', 'brief', 'hud', 'call', 'school', 'lesson', 'end', 'pause', 'sheet', 'top', 'mute', 'version', 'update']) $(id).hidden = !ids.includes(id); };
const layer = name => { try { if (history.state?.layer !== name) history.pushState({ layer: name }, ''); } catch { /* some frames don't allow it */ } };
// The way into a run: the title, then where to ride, then a countdown on the edge with what is left to do there
function home() {
  theme(); state = 'start'; finger = null; s = waiting(); was = place(s); fx = new Effects(); trail = new Trail(); school = null;
  only('start', 'mute', 'version', ...(green() ? [] : ['top'])); $('learn1').hidden = green(); $('ranks1').hidden = !blurt || green(); $('dotW').hidden = !news.outfit.some(id => id.endsWith('.' + store.who)); resize(); check();
}
// ---- who to ride with. A new rider keeps his padlock until one has seen it fall off, like the pipes ----
const newcomers = () => ORDER.filter(who => riderOpen(store.done, who) && !store.met.includes(who)); if (!store.met) store.met = ORDER.filter(who => riderOpen(store.done, who));
function careers(add = true) {
  theme(); school = null; state = 'career'; finger = null; const list = $('cards'), fresh = newcomers(); list.classList.remove('awake'); list.innerHTML = riderList(store.done, store.who, id => mine(id).wear, fresh); only('career'); if (add) layer('career'); $('career').scrollTop = 0;
  if (!fresh.length) return; const first = list.firstChild, here = () => list.firstChild === first && state === 'career'; void list.offsetWidth; list.classList.add('awake'); setTimeout(() => { if (here()) sound.play('unlock'); }, 500); setTimeout(() => { if (here()) { store.met.push(...fresh); save(store); } }, 1200);
}
$('cards').onclick = e => { const b = e.target.closest('[data-rider]'); if (!b) return; if (b.classList.contains('shut')) return no(b); store.who = b.dataset.rider; if (!store.met.includes(store.who)) store.met.push(store.who); save(store); sound.unlock(); sound.play('arm'); pick(); };
function pick(add = true) {
  theme(); school = null; state = 'pick'; finger = null; const t = store.done, who = store.who; $('dotC').hidden = !news.outfit.some(id => id.endsWith('.' + who));
  $('pipes').innerHTML = pipeList(t, who, store.bests, unseen(who)); $('pipes').classList.remove('awake'); only('pick'); if (add) layer('pick'); $('pick').scrollTop = 0;
  const d = Math.min(devicePixelRatio || 1, lite ? 1 : 2); todraw = [...$('pipes').querySelectorAll('canvas')]; for (const q of todraw) { q.width = Math.round(q.clientWidth * d); q.height = Math.round(q.clientHeight * d); }
}
// A pipe that has opened keeps its padlock until he has seen it fall off, also if the game was closed or updated in between
const open3 = who => WHERE.filter(w => w !== WHERE[0] && pipeOpen(store.done, who, w)), unseen = who => open3(who).filter(w => !store.seen[who]?.includes(w));
if (!store.seen) store.seen = Object.fromEntries(Object.keys(RIDERS).map(who => [who, open3(who)]));
function awake() {
  const list = $('pipes'), who = store.who; list.classList.add('awake'); if (!list.querySelector('.fresh')) return; const mine = list.firstChild;
  setTimeout(() => { if (list.firstChild === mine && state === 'pick') sound.play('unlock'); }, 500); setTimeout(() => { if (list.firstChild === mine && state === 'pick' && $('sheet').hidden) { store.seen[who] = open3(who); save(store); } }, 1200);
}
// Still pictures, so that the phone can rest. Each is drawn once and kept, and each pipe has its own people
const stills = new Map();
function preview(q) {
  const where = q.parentNode.dataset.pipe, w = q.width, h = q.height, key = `${where} ${w} ${h}`, i = WHERE.indexOf(where); let g = stills.get(key);
  if (!g) { g = document.createElement('canvas'); g.width = w; g.height = h; drawScene(g.getContext('2d'), { mode: 'idle', town: 1e6 + store.tries * 4 + i, where, wind: PIPES[where].wind ? 1 : 0, tick: 0, p: 0 }, { x: 0, y: -350, scale: w / 660, cx: w / 2, cy: h * .52, w, h }, { time: 4 + i * 7.3, depth: 700 + i * 1370, noOne: true, sharp: true, still: true }); stills.set(key, g); }
  q.getContext('2d').drawImage(g, 0, 0); q.classList.add('on');
}
// Luck decides what the crowd asks for and how the wind blows, so blurt.trade draws it: a run that counts there is played on a ticket.
// The next one is always fetched ahead. Without one, offline say, the run is played all the same.
let ride = null, tape = null, ticket = null, fetched = 0;
async function queue() { if (!blurt || ticket && performance.now() - fetched < 36e5) return; const t = await blurt.ticket(); if (t) { ticket = t; fetched = performance.now(); } }
function draw() { const t = ticket; ticket = null; queue(); return t || { seed: store.tries }; }
function ready() {
  const t = store.done, w = mine().where; store.tries++; ride = draw(); s = create(store.who, w, ride.seed); tape = new Tape(); s.mode = 'ready'; stars = count(t, store.who); doneNow = []; was = place(s); fx = new Effects(); trail = new Trail(); acc = 0; depth = 0; wait = 0; finger = null; save(store); state = 'ready'; last = 0; only('brief'); layer('play'); resize();
  $('where').textContent = PIPES[w].name; $('sofar').innerHTML = starRow(t, store.who, w); const left = leftToDo(t, store.who, w); $('todo').innerHTML = left || `<p>All missions done${store.bests[w] ? `.<br>Can you beat ${num(store.bests[w])}?` : ''}</p>`; music.start(sound.line(), w); tell(4);
  low = Math.max(0, ($('todo').getBoundingClientRect().bottom - stage.getBoundingClientRect().top + 12) * cv.width / stage.clientWidth - (cy - 380 * scale * 1.16)); // he must stand clear of the list, also on a short phone
}
function tell(n) { $('count').textContent = n; $('count').classList.remove('go'); void $('count').offsetWidth; $('count').classList.add('go'); sound.play('count', { n }); }
// ---- the tutorial: the same pipe, but the time stops until the thumb does the right thing. See school.js ----
const nextUp = () => half() ? store.school : 0; // half way through: how many lessons he has had
function learn(n = nextUp()) {
  school = new School(store.who, n); s = school.s; doneNow = []; stars = count(store.done, s.who); was = place(s); fx = new Effects(); trail = new Trail(); acc = 0; depth = 0; finger = null; drop = 0; last = 0; keys.clear(); input.press = input.release = false; input.swipes = []; state = 'run'; taught = ''; warned = 0; scold = 0; end = 0; still(); still = () => {}; $('sheet').hidden = true;
  only('hud', 'school'); layer('play'); sound.unlock(); music.start(sound.line(), 'sunny'); music.go(); resize(); hud(); headroom(); card();
}
// Everything stands still while he reads: one new thing, a moving picture, one button
const PICS = { ride: () => `<div class="big">${svg(POSES.ride, { look: look0(), box: [-90, -235, 180, 250] })}</div>`, cheer: () => `<div class="big">${svg(POSES.cheer, { look: look0(), box: [-98, -256, 196, 272] })}</div>`, crowd: () => `<div class="big wish"><div class="says"><small>The crowd wants</small><div class="box air now">${moment('air')}<div><span class="it">360${arrow('side')}</span></div></div></div></div>` };
function card() {
  const over = school.done, end2 = school.over, q = school.step, n = school.lesson + 1, last = n >= LESSONS; if (end2 && !last) return learn(n); // the next lesson has its own card
  music.far(true); music.quiet(true); state = 'lesson'; endAt = performance.now(); finger = null; keys.clear(); s.held = false; s.arm = null;
  if (over && !end2 && (!store.school || half())) { store.school = last ? 'done' : Math.max(store.school || 0, n); save(store); }
  const go = end2 ? [['pick', 'Pick a pipe']] : over ? [['play', 'Try it out'], last ? ['pick', 'Pick a pipe'] : ['next', `Next: ${NAMES[n]}`]] : [['try', 'Try it']];
  const title = end2 ? 'You are ready!' : over ? ['You can jump!', 'You can spin!', 'Good grabs!', 'You got the 720!', 'You can flip!', 'You know it all!'][n - 1] : q.title, line = end2 ? '' : over ? 'Half a minute to play with what you know.' : words(q.line);
  $('lesson').innerHTML = `<div><div class="dots">${dots(over ? n : n - 1)}</div>${PICS[over ? 'cheer' : q.pic]?.() || `<div class="big" data-trick="${q.pic}">${still1(q.pic, look0())}</div>`}<h2>${title}</h2>${line ? `<p>${line}</p>` : ''}${go.map(([id, text], i) => `<button data-go="${id}" class="${i ? '' : 'main'}">${text}</button>`).join('')}</div>`;
  $('lesson').hidden = false; if (over) sound.play('done'); if (!over && !PICS[q.pic]) still = move($('lesson'), store.who, look0());
}
$('lesson').onclick = e => {
  const go = e.target.closest('[data-go]')?.dataset.go; if (!go || early()) return; if (go === 'next') return learn(school.lesson + 1);
  still(); still = () => {}; if (go === 'pick') return graduate('done'); if (go === 'play') school.practise(); else school.begin(); $('lesson').hidden = true; state = 'run'; last = 0; end = 0; music.far(false); music.quiet(false);
};
const dots = (n, now = n) => Array.from({ length: LESSONS }, (_, i) => `<i class="${i < n ? 'on' : i === now ? 'now' : ''}"></i>`).join('');
function graduate(how) { store.school = how; save(store); sound.play('done'); pick(); }
let taught = '', warned = 0, scold = 0, end = 0, sign = '';
const WORDS = { hold: 'Hold', keep: 'Keep holding', lift: 'Lift thumb', up: 'Swipe up', down: 'Swipe down', left: 'Swipe left', right: 'Swipe right', side: 'Swipe sideways' }, TO = { up: [0, -34], down: [0, 34], left: [-34, 0], right: [34, 0], side: [34, 0] };
// The thumb seen from above, as a dot on the glass: pressed, lifted, or sliding
function thumb(what) {
  const dot = '<circle cx="50" cy="50" r="19" fill="#ff5a4d" stroke="#1c1235" stroke-width="5"/>', way = TO[what];
  if (way) { const [x, y] = way, tip = `M${50 + x * 1.15 + (y ? -10 : -Math.sign(x) * 10)} ${50 + y * 1.15 + (x ? -10 : -Math.sign(y) * 10)}L${50 + x * 1.15} ${50 + y * 1.15}L${50 + x * 1.15 + (y ? 10 : -Math.sign(x) * 10)} ${50 + y * 1.15 + (x ? 10 : -Math.sign(y) * 10)}`; return `<svg viewBox="0 0 100 100"><g transform="translate(${-x * .5} ${-y * .5})"><path d="M50 50L${50 + x * 1.1} ${50 + y * 1.1}${tip}" fill="none" stroke="#1c1235" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/><g class="go" style="--x:${x}px;--y:${y}px">${dot}</g></g></svg>`; }
  return `<svg viewBox="0 0 100 100">${what === 'lift' ? `<circle cx="50" cy="50" r="19" fill="none" stroke="#1c1235" stroke-width="5" stroke-dasharray="7 8"/><g class="off">${dot}</g>` : `<circle class="ring" cx="50" cy="50" r="36" fill="none" stroke="#ff5a4d" stroke-width="6"/>${dot}`}</svg>`;
}
// The same on a computer, as keys that are pressed or let go. air: there it is an arrow that is held
function keycap(what, air) {
  const way = TO[what], cap = (x, w, sign, dy) => `<rect x="${x}" y="${way || air ? 32 : 40}" width="${w}" height="${way || air ? 48 : 36}" rx="10" fill="#1c1235"/><g transform="translate(0 ${dy > 0 ? 0 : 9})"><g class="${what === 'keep' ? '' : 'go'}" style="--x:0px;--y:${dy}px"><rect x="${x}" y="${way || air ? 23 : 31}" width="${w}" height="${way || air ? 46 : 34}" rx="10" fill="#ff5a4d" stroke="#1c1235" stroke-width="5"/><path d="${sign}" fill="none" stroke="#1c1235" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/></g></g>`, dy = what === 'lift' || what === 'keep' ? -9 : 9;
  const SIGN = { up: 'M50 57V36M41 44L50 35L59 44', down: 'M50 35V56M41 48L50 57L59 48', left: 'M61 46H40M48 37L39 46L48 55', right: 'M39 46H60M52 37L61 46L52 55' };
  return `<svg viewBox="0 0 100 100">${what === 'side' || air && !way ? cap(3, 45, 'M35 46H17M24 38L16 46L24 54', dy) + cap(52, 45, 'M65 46H83M76 38L84 46L76 54', dy) : way ? cap(25, 50, SIGN[what], dy) : cap(4, 92, 'M32 44V52H68V44', dy)}</svg>`;
}
function board(dt) {
  const q = school.step, key = `${school.at} ${school.count} ${school.done} ${school.intro} ${school.play > 0}`; if (key !== taught) { const up = taught; taught = key; $('dots').innerHTML = dots(school.done ? school.lesson + 1 : school.lesson); $('say').textContent = school.play > 0 ? 'Try it out' : school.done || school.intro ? 'Well done!' : words(q.say); $('pips').innerHTML = Array.from({ length: q.goal }, (_, i) => `<i class="${i < school.count || school.done ? 'on' : ''}"></i>`).join(''); if (up) sound.play('unlock'); headroom(); }
  const c = school.done ? null : school.cue, air = computer && !!s.air, what = c ? `${c.do === 'side' && c.on ? 'side on' : c.do}` : ''; if (what !== sign) { sign = what; $('cue').innerHTML = c ? (computer ? keycap(c.do, air) : thumb(c.do)) + `<span>${words(what === 'side on' ? 'Swipe and hold' : WORDS[c.do])}</span>` : ''; } $('cue').classList.toggle('stop', !!school.stopped);
  if (school.warned && school.warned !== warned) { warned = school.warned; scold = 1.6; $('dont').textContent = words(school.warning); $('dont').hidden = true; void $('dont').offsetWidth; sound.play('missed'); } scold -= dt; $('dont').hidden = scold <= 0;
  if (school.play !== undefined) { const t = String(Math.ceil(school.play)); if ($('pips').textContent !== t) $('pips').innerHTML = `<b>${t}</b>`; }
  if ((school.over || school.intro || school.done && school.play === undefined) && !s.air && !s.hang && s.mode === 'run' && (end += dt) > .9) card(); // a moment to enjoy it first
}
function dropIn() { if (state !== 'ready') return; s.mode = 'run'; state = 'run'; drop = 1; keys.clear(); input.press = input.release = false; input.swipes = []; only('hud'); hud(); sound.play('drop'); music.go(); if (finger) input.press = true; }
const pause = () => { if (state === 'run') { if (s.held) input.press = false; state = 'pause'; finger = null; keys.clear(); letDrop(s); if (!school) tape?.pause(); $('left').innerHTML = missionList(store.done, s.who, s.where); for (const id of ['left', 'tricks3', 'retry']) $(id).hidden = !!school; $('skipit').hidden = !school; $('pause').hidden = false; music.far(true); music.quiet(true); } }, resume = () => { if (state !== 'pause') return; state = 'run'; last = 0; $('pause').hidden = true; music.far(s.mode === 'fall'); music.quiet(false); };
// Leaving in the middle: the points are gone, but not the stars, so what they opened must still be shown
const leave = () => { announce(opened(store.done, s.who, stars), s.who); save(store); };
$('skipit').onclick = () => graduate('skipped'); $('learn1').onclick = () => learn(); $('learn2').onclick = () => { if (!early()) learn(); };
$('stop').onclick = pause; $('on').onclick = resume; $('retry').onclick = () => { leave(); ready(); }; $('out').onclick = () => { leave(); home(); };
addEventListener('popstate', () => { if (!$('sheet').hidden) return closeSheet(); if (state === 'run') { layer('play'); pause(); } else if (state === 'pick') careers(false); else if (state === 'career' || school && green()) home(); else if (state !== 'start') pick(false); }); // the phone's back button pauses, then leaves
document.addEventListener('visibilitychange', () => { sound.rest(document.hidden); if (document.hidden) pause(); });

// ---- learning by doing: one thing at a time, and each only until it has been done ----

const WHY = { early: 'You let go too early', slow: 'Too slow for that flip', flip: 'The flip was not finished', spin: 'The spin was not finished', grab: 'Still busy when landing', out: 'That trick needs more speed', tired: 'Held on too long' };
function react(e) {
  const at = place(s); sound.play(e.type, e); if (school && e.type === 'land' && s.stats.height) fx.say(`${(lastTop || 0).toFixed(1)} m`, '', '#fff', .9); if (e.type === 'pleased') { glad = time + 1; $('call').classList.add('glad'); }
  if (e.type === 'more') fx.say(e.n > 2 ? 'Triple!' : 'Double!', '', '#ffe14d', .8);
  if (e.type === 'pop') { fx.puff(at.x, at.y, e.perfect ? 16 : 7); if (e.perfect) fx.say('Perfect!', '', '#ffe14d', .7); }
  if (e.type === 'land' || e.type === 'trick' || e.type === 'crash') fx.shake = e.type === 'crash' ? 1 : .45; if (e.type === 'land') fx.puff(at.x, at.y, 12); if (e.type === 'trick') { fx.puff(at.x, at.y, 26, 240); if (e.tea) { fx.say('Tea Break 720!', `+${num(e.pts)}`, '#ffe14d'); fx.puff(at.x, at.y - 60, 40, 420, '#ffe9c9'); sound.play('kettle'); fx.firework(at.x * .4, -700); } else fx.say(e.name, `${school ? '' : `+${num(e.pts)}`}${e.rough ? '  Shaky' : ''}`, e.rough ? '#ffb9a8' : '#ffe14d'); joy = e.tea ? 4 : e.rough ? .4 : 1.6; }
  if (e.type === 'trick') mission(reached(s, e.jump)); if (e.type === 'pleased') { fx.say('The crowd goes wild!', school ? '' : `+${num(e.more)}`, '#ffe14d'); joy = 3; for (let i = 0; i < 3; i++) fx.firework((i - 1) * 190 + Math.random() * 60, -640 - Math.random() * 260); mission(reached(s, null)); } if (e.type === 'crash' || e.type === 'done') { mission(reached(s, null)); }
  if (e.type === 'hang') { fx.puff(at.x, at.y, 14); joy = 0; if (s.hang.id === 'roar') sound.play('roar'); } if (e.type === 'trick' && e.id === 'cannonball') { fx.shake = 1; fx.puff(at.x, at.y, 70, 620); }
  if (e.type === 'crash') music.far(true); if (e.type === 'up') music.far(false);
  if (e.type === 'crash') { fx.puff(at.x, at.y, 40, 320); fx.say('Ouch!', WHY[e.by], '#ff8d9c'); navigator.vibrate?.(60); } if (e.type === 'up') { joy = 1.8; fx.puff(at.x, at.y, 14); } if (e.type === 'done') { fx.say("Time's up!", '', '#ffe14d'); joy = 3; } if (e.type === 'over') finish();
}
// ---- missions, and what the crowd asks for ----
const reached = (s, jump) => school ? [] : achieve(store.done, s, jump); // the tutorial gives no stars
function mission(list) { if (!list.length) return; doneNow.push(...list); save(store); $('toast').innerHTML = STAR + `<span>${list.at(-1)}</span>`; $('toast').classList.remove('go'); void $('toast').offsetWidth; $('toast').classList.add('go'); sound.play('unlock'); }
let shown = '', lastTop = 0;
// What they want, in two boxes: what he must swipe before the jump, and what in the air. The box for right now shines, and what is done gets a tick
function showCall() {
  const c = s.call; if (state === 'run' && time < glad) return; $('call').classList.remove('glad'); $('call').classList.toggle('low', !!school); if (!c || state !== 'run' && state !== 'pause') { $('call').hidden = true; if (shown) headroom(); shown = ''; return; }
  const flips = ['', 'Double ', 'Triple '], a = s.air, arm = s.arm || s.flipNext, dir = a ? -a.side : s.dir, side = d => d > 0 ? 'right' : 'left', now = a || s.hang ? 'air' : 'snow', did = id => !!a && (a.did.includes(id) || a.grab?.id === id || a.next === id || a.wait === id);
  const snow = [c.stunt && [TRICKS[s.me[c.stunt]][0], side(c.stunt === 'wall' ? dir : -dir), arm?.dir === c.stunt || (c.stunt === 'wall' ? s.hang : a?.out)], c.flip && [`${flips[c.flip.n - 1]}${c.flip.dir === 'up' ? 'frontflip' : 'backflip'}`, c.flip.dir, [arm, a?.flip].some(f => f?.dir === c.flip.dir && f.n >= c.flip.n), c.flip.n > 1]];
  const air = [c.spin && [String(c.spin), 'side', a?.spin?.goal >= c.spin, c.spin > 360], ...c.grabs.map(g => [TRICKS[g][0], s.me.up === g ? 'up' : 'down', did(g)])];
  const box = (when, list) => { list = list.filter(Boolean); return list.length ? `<div class="box ${when}${when === now ? ' now' : ''}">${moment(when)}<div>${list.map(([t, d, ok, on]) => `<span class="it${ok ? ' ok' : ''}">${t[0].toUpperCase() + t.slice(1)}${ok ? TICK : arrow(d) + (on ? hold : '')}</span>`).join('')}</div></div>` : ''; };
  const html = `<small>${c.left > 1 ? 'The crowd wants' : 'Last chance'}</small><div class="boxes">${box('snow', snow)}${box('air', air)}</div>`; $('call').hidden = false; if (html === shown) return; shown = html; $('call').innerHTML = html; $('call').classList.toggle('last', c.left < 2); headroom();
}
const HOUSE = '<svg viewBox="0 0 28 28" fill="none" stroke="#1c1235" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M6 13V24H11.500V17H16.500V24H22V13" fill="#ffe14d"/><path d="M3 14L14 4L25 14"/></svg>';
const TICK = '<svg class="way" viewBox="-13 -13 26 26" fill="none" stroke="#168a4a" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"><path d="M-8 1L-2 7L9 -7"/></svg>';
// ---- after a run: what came of it, how far it brought him, and one big button for what comes next ----
function announce(got, who) { for (const g of got) if (g.kind === 'outfit') news.outfit.push(`${g.id}.${who}`); }
async function finish() {
  state = 'over'; finger = null; const run = s, t = store.done, who = s.who, old = store.bests[s.where] || 0, best = s.score > old, got = opened(t, who, stars), on = onward(t, who, s.where, got); if (best) store.bests[s.where] = s.score;
  announce(got, who);
  if (on?.fresh && on.kind === 'pipe') go(on); save(store); // the new place is the next stop, also if the game is closed now
  const c = await picture(s, { look: look(), depth, trail, where: s.where === 'sunny' ? '' : s.pipe.name }); if (s !== run || state !== 'over') return; shot = c; show($('photo'), c); $('photo').alt = `${num(s.score)} points. Can you beat me?`;
  $('verdict').textContent = best ? (old ? `New best! It was ${num(old)}` : 'First score to beat!') : old > s.score ? `${num(old - s.score)} short of your best` : s.score ? 'Same as your best' : 'No points this time';
  const big = got.find(g => g.kind === 'rider') || got.find(g => g.kind === 'pipe'), m = next(t, who, s.where);
  $('got').innerHTML = doneNow.map(q => `<div class="star">${STAR}<span>${q}</span></div>`).join('') + (big ? `<div class="big"><span class="pic">${big.kind === 'pipe' ? pipePic(big.id) : face(dress(big.id, 'own'))}</span><span>${big.kind === 'pipe' ? `The ${PIPES[big.id].name} is open!` : `${RIDERS[big.id].name} wants to ride!`}<small>${big.kind === 'pipe' ? PIPES[big.id].what : POWER[big.id]}</small></span></div>` : '')
    + got.filter(g => g.kind === 'outfit').map(g => `<button data-put="${g.id}">${figure(dress(who, g.id), 'cheer')}<span>New outfit: ${OUTFITS[g.id].name}</span><em></em></button>`).join(''); before = mine().wear; worn();
  $('got').hidden = !(got.length + doneNow.length); $('next').innerHTML = big ? '' : [m ? `Next: ${m}` : 'All missions done here', goal(t, who)].filter(Boolean).join('<br>');
  $('trip').innerHTML = road(t, who, s.where, got.map(g => g.id));
  music.far(true); music.quiet(true); state = 'end'; endAt = performance.now(); $('toast').classList.remove('go'); $('tip').textContent = holdTip ? 'Hold the picture to save it' : ''; only('end', 'version'); rank(); $('learn2').hidden = !(s.stats.landed < 6 || s.stats.falls > 4); $('end').scrollTop = 0; $('version').hidden = $('end').scrollHeight > $('end').clientHeight + 8; if (got.length) sound.play('unlock'); check(); const text = ride?.ticket && tape.text(run.score); blurt?.submit({ [run.where]: run.score }, who, text ? { tape: text, ticket: ride.ticket } : undefined); setTimeout(() => { if (state === 'end' && s === run) blurt?.ask(); }, 900);
}
// A new outfit on the end screen: a tap puts it on, and one more takes it off again
let before = 'own';
function worn() { for (const b of $('got').querySelectorAll('[data-put]')) { const on = b.dataset.put === mine().wear; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); b.querySelector('em').innerHTML = on ? `On ${TICK}` : 'Put on'; } }
$('got').onclick = e => { const id = e.target.closest('[data-put]')?.dataset.put; if (!id || early()) return; mine().wear = mine().wear === id ? before : id; news.outfit = news.outfit.filter(q => q !== `${id}.${store.who}`); save(store); sound.unlock(); sound.play('arm'); worn(); };
function go(o) { mine().where = o.id; save(store); }
// ---- high scores: one list for each pipe, kept by blurt.trade ----
let blurt = null; const LISTS = WHERE.map(id => ({ id, label: PIPES[id].name.replace(/ pipe$/, '') }));
function rank(label = blurt?.label) { $('ranks2').hidden = !blurt; $('ranks2').textContent = label; $('ranks2').classList.toggle('hot', /!$/.test(label)); } // where this run took him, or would
$('ranks1').onclick = () => blurt.scores(LISTS, mine().where); $('ranks2').onclick = () => { if (!early()) blurt.scores(LISTS, s.where); };
join('teabreak', { rules: RULES, onLabel: rank, onPlaces: () => { if (state === 'end' && performance.now() - endAt > 900) blurt.ask(); }, known: store.bests, detail: id => id === 'yeti' && !riderOpen(store.done, id) ? '???' : RIDERS[id]?.name || id }).then(b => { blurt = b; queue(); if (b && state === 'start') $('ranks1').hidden = green(); });
const early = () => performance.now() - endAt < 450; // not by the same tap that ended the run
$('again').onclick = () => { if (early()) return; sound.unlock(); if (newcomers().length) careers(); else pick(); };
$('snap').onclick = async () => { if (early()) return; const r = await share(shot, text(s)); if (r) { $('tip').textContent = r; setTimeout(() => { $('tip').textContent = holdTip ? 'Hold the picture to save it' : ''; }, 2600); } }; // the picture is what one shares, so the picture is the button

// ---- the journey on the first screen, and three small sheets: missions, riders, clothes ----
const no = b => { b.classList.remove('no'); void b.offsetWidth; b.classList.add('no'); sound.play('stand'); };
function travel(e, after) { const b = e.target.closest('[data-pipe],[data-wear]'); if (!b) return; if (b.classList.contains('shut')) return no(b); const { pipe, wear } = b.dataset; if (pipe) mine().where = pipe; if (wear) mine().wear = wear; save(store); sound.unlock(); sound.play('arm'); after(); }
$('pipes').onclick = e => travel(e, ready);
let open = '', still = () => {}; // still(): stops the pictures in the manual
function sheet(kind) {
  still(); still = () => {}; open = kind; const t = store.done, who = store.who; $('title').textContent = kind === 'tricks' ? `${RIDERS[who].name}'s tricks` : `Clothes for ${RIDERS[who].name}`; $('sub').textContent = kind === 'clothes' ? `${count(t, who)} stars so far` : '';
  $('body').innerHTML = kind === 'tricks' ? manual(who, look0(), words, computer ? [['The mouse', 'Works too: hold the button for Space, and drag for the arrows']] : []) : wearList(t, who, mine().wear, news.outfit.filter(id => id.endsWith('.' + who)).map(id => id.split('.')[0]));
  if ($('sheet').hidden) { $('sheet').hidden = false; $('sheet').scrollTop = 0; layer('sheet'); }
  if (kind === 'tricks') still = move($('body'), who, look0());
}
function closeSheet() { still(); still = () => {}; $('sheet').hidden = true; if (open === 'clothes') news.outfit = news.outfit.filter(id => !id.endsWith('.' + store.who)); if (state === 'pause') return; if (state === 'pick') pick(false); else home(); }
$('ready').onclick = () => { if (history.state?.layer === 'sheet') history.back(); else closeSheet(); };
$('body').onclick = e => e.target.closest('#learn3') ? learn() : travel(e, () => sheet(open));
$('clothes').onclick = $('clothes2').onclick = () => sheet('clothes'); for (const b of document.querySelectorAll('.home')) { b.innerHTML = HOUSE; b.onclick = () => { if (state !== 'end' || !early()) home(); }; } $('tricks').onclick = $('tricks2').onclick = $('tricks3').onclick = () => sheet('tricks');
let sure = -1e9; // when it was tapped the first time
$('reset').onclick = () => { if (performance.now() - sure > 4000) { sure = performance.now(); $('reset').textContent = `Sure? ${computer ? 'Click' : 'Tap'} again to delete all`; setTimeout(() => { $('reset').textContent = 'Start all over'; }, 4000); return; } wipe(); store.fresh = true; save(store); location.reload(); }; // fresh: a visit to the old address must not bring it all back
const speaker = () => { sound.mute(!!store.muted); $('mute2').textContent = store.muted ? 'Sound off' : 'Sound on'; $('mute').setAttribute('aria-label', store.muted ? 'Sound off' : 'Sound on'); $('mute').innerHTML = `<svg viewBox="0 0 28 28" fill="none" stroke="#1c1235" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M4 10.5v7h5l7 6v-19l-7 6z" fill="#fff"/>${store.muted ? '<path d="M20.5 11l5 6M25.5 11l-5 6"/>' : '<path d="M20 10q3 4 0 8M23.5 7q5.5 7 0 14"/>'}</svg>`; };
$('mute').onclick = $('mute2').onclick = () => { store.muted = !store.muted; save(store); sound.unlock(); speaker(); };

const put = (id, t) => { if ($(id).textContent !== t) $(id).textContent = t; };
function hud() { showCall(); $('hud').classList.toggle('learning', !!school); if (school) return; put('score', num(s.score)); put('clock', String(Math.ceil(s.left))); $('clock').classList.toggle('low', s.left <= 10); put('flow', s.flow ? `x${(1 + s.flow * .1).toFixed(1)}` : ''); }
// The title picture follows the real clock, so life goes on up there while you are elsewhere. It costs nothing: only what is drawn is worked out
function paint(u) {
  if (state === 'start') return cover(ctx, { w: cv.width, h: cv.height, d: cv.width / stage.clientWidth, time: last / 1000 - entered, lite, ...box });
  const q = place(s), me = { x: was.x + (q.x - was.x) * u, y: was.y + (q.y - was.y) * u, a: was.a + (q.a - was.a) * u };
  if (drop > 0) { const o = place({ mode: 'ready' }), f = drop * drop * (3 - 2 * drop); for (const id of ['x', 'y', 'a']) me[id] += (o[id] - me[id]) * f; } // tips over the edge
  const lean = state === 'ready' ? 1 : drop, close = lean * lean * (3 - 2 * lean) * .16, zoom = scale * (1 + close), jolt = fx.shake * 9 * scale;
  const high = Math.max(0, ceil + 20 * scale - (cy + (me.y - 128) * zoom)); // when he flies high, we look up
  drawScene(ctx, s, { x: (s.hang ? s.hang.side * 40 * raised(s.hang) : 0) - 95 * close / .16, y: 0, scale: zoom, cx: cx + Math.sin(time * 71) * jolt, cy: cy + (state === 'ready' || drop ? low * lean * lean * (3 - 2 * lean) : high) + Math.sin(time * 93) * jolt, w: cv.width, h: cv.height }, { me, look: look(), fx, trail, time, depth: depth + (state === 'run' ? u * DT * SPEED * pace(s) : 0), joy, ceil: ceil / zoom, lite });
}
function frame(now) {
  requestAnimationFrame(frame); const gap = last ? (now - last) / 1000 : 0, dt = Math.min(.1, gap); last = now; if (state === 'enter' || state === 'end' || state === 'pause' || !$('sheet').hidden) return; time += dt; joy = Math.max(0, joy - dt);
  if (state === 'career') return; if (state === 'pick') { if (todraw.length) preview(todraw.shift()); else if (!$('pipes').classList.contains('awake')) awake(); return; } // one for each frame, then nothing
  if (state === 'ready') { const n = Math.ceil(4 - wait); wait += dt; const m = Math.ceil(4 - wait); if (m <= 0) dropIn(); else if (m !== n) tell(m); }
  if (state === 'run') {
    if (gap > .001 && gap < .2) { slow = slow * .985 + (gap > .027 ? .015 : 0); if (slow > .6 && !lite) { lite = true; resize(); } } // a phone that can't keep up gets fewer flakes and softer edges
    drop = Math.max(0, drop - dt / .3); acc += dt;
    while (acc >= DT && state === 'run') { acc -= DT; was = place(s); keys.take(input, s, finger); if (school?.before(input)) { input.press = input.release = false; input.swipes = []; acc = 0; break; } if (s.air) lastTop = s.air.top / METER; if (!school) tape.add(input); step(s, input); school?.after(); input.press = input.release = false; input.swipes = []; depth += DT * SPEED * pace(s); if (s.mode === 'run' || s.mode === 'fall') trail.add(s, depth); if (s.mode === 'run') { if (!s.air && s.tick % 2 === 0 && Math.abs(s.v) > 300) { const g = place(s); fx.puff(g.x, g.y, 1, 90 + Math.abs(s.v) * .12, '#ffffff', -s.v * .16); } } for (const e of [...s.events]) react(e); } hud(); if (school) board(dt);
  }
  if (state === 'run' && s.hang?.id === 'roar' && s.hang.t % 1.25 > .75) fx.shake = Math.max(fx.shake, .4); // everything trembles while the yeti roars
  fx.step(dt); paint(state === 'run' ? acc / DT : 1);
}
async function check() { const v = await newer(); if (v && (state === 'start' || state === 'end') && $('sheet').hidden) { $('update').textContent = `Update to v${v}`; $('update').hidden = false; } }
$('update').onclick = () => { $('update').textContent = 'Updating'; update(); };

speak(stage); $('version').textContent = `v${VERSION}`; try { if (history.state) history.replaceState(null, ''); } catch { /* fine */ } speaker(); resize(); fonts().then(resize);
// Every visit begins with a tap, because phones let no sound start without one. Then the dark slides away, as when a rider has passed the camera
$('go-in').onclick = () => { if (state !== 'enter') return; sound.unlock(); entered = performance.now() / 1000; home(); $('enter').classList.add('gone'); setTimeout(() => $('enter').remove(), 800); };
moveOut(() => store, () => (state === 'enter' || state === 'start') && $('sheet').hidden);
new ResizeObserver(resize).observe(stage); requestAnimationFrame(frame);
if (new URLSearchParams(location.search).has('debug')) window.game = { get s() { return s; }, get state() { return state; }, input, store, pause, resume }; // for the scripts that test the game
