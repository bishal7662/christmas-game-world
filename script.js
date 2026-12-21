/* Christmas Game World - script.js
   Sections: 1 helpers, 2 festival themes, 3 countdown, 4 sound, 5 storage + leaderboard,
   6 game (Santa Gift Rush), 7 start-up. */
'use strict';
const $ = id => document.getElementById(id);
const store = {
  get(k, fallback) { try { const v = localStorage.getItem(k); return v === null ? fallback : JSON.parse(v); } catch { return fallback; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* storage blocked: ignore */ } }
};

/* ---------- 2. Festival themes (chosen by date; add more rows to extend) ---------- */
// Dates are month*100+day. "to" smaller than "from" means the range wraps over New Year.
const THEMES = [
  { id: 'christmas', from: 1201, to: 1226, title: 'Merry Christmas!', sub: 'Play free arcade games. No login, no sign-up.', name: 'Christmas theme' },
  { id: 'newyear',   from: 1227, to: 103,  title: 'Happy New Year!', sub: 'Start the year with a new high score.', name: 'New Year theme' },
  { id: 'valentine', from: 207,  to: 214,  title: "Happy Valentine's Day!", sub: 'Spread the love, one game at a time.', name: "Valentine's theme" },
  { id: 'halloween', from: 1020, to: 1031, title: 'Happy Halloween!', sub: 'Spooky fun, still no sign-up.', name: 'Halloween theme' }
];
const WINTER = { id: 'winter', title: 'Christmas Game World', sub: 'Free arcade games. No login, no sign-up.', name: 'Winter theme' };

// Welcome greetings: {n} = player name, {y} = year to show on New Year
const GREET = {
  christmas: 'Merry Christmas, {n}!', newyear: 'Happy New Year {y}, {n}!',
  valentine: "Happy Valentine's Day, {n}!", halloween: 'Happy Halloween, {n}!', winter: 'Welcome, {n}!'
};
const ICON = { christmas: '🎅', newyear: '🎆', valentine: '💝', halloween: '🎃', winter: '⛄' };
function greeting(name) {
  const now = new Date(), year = now.getMonth() === 11 ? now.getFullYear() + 1 : now.getFullYear(); // 27 Dec -> next year
  const text = GREET[document.body.dataset.theme || 'winter'].replace('{y}', year);
  return name ? text.replace('{n}', name) : text.replace(', {n}', '');
}

// Wish links look like index.html?to=Anita (name is URL-encoded, shown with textContent so it is safe)
function cleanName(s) { return String(s || '').replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, 20); }
const wishName = cleanName(new URLSearchParams(location.search).get('to'));

function pickTheme(date) {
  const forced = new URLSearchParams(location.search).get('theme'); // e.g. index.html?theme=newyear
  const t = date.getMonth() * 100 + 100 + date.getDate();
  const found = THEMES.find(h => forced ? h.id === forced : (h.from <= h.to ? t >= h.from && t <= h.to : t >= h.from || t <= h.to));
  return found || WINTER;
}
// New Year fireworks: a transparent canvas behind the page content
let fireworksOn = false;
function startFireworks() {
  if (fireworksOn || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  fireworksOn = true;
  const c = document.createElement('canvas'); c.id = 'fireworks'; document.body.append(c);
  const x = c.getContext('2d'); let P = [];
  const size = () => { c.width = innerWidth; c.height = innerHeight; }; size(); addEventListener('resize', size);
  const burst = () => {
    const cx = Math.random() * c.width, cy = 40 + Math.random() * c.height * 0.45, h = Math.random() * 360;
    for (let i = 0; i < 36; i++) { const a = i / 36 * 6.283, sp = 2 + Math.random() * 3; P.push({ x: cx, y: cy, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, l: 1, h }); }
  };
  setInterval(() => { if (!document.hidden && $('game').classList.contains('hidden')) burst(); }, 900);
  (function frame() {
    x.clearRect(0, 0, c.width, c.height); P = P.filter(p => p.l > 0);
    P.forEach(p => { p.x += p.vx; p.y += p.vy; p.vy += 0.05; p.vx *= 0.99; p.l -= 0.014;
      x.fillStyle = 'hsla(' + p.h + ',100%,65%,' + p.l + ')'; x.beginPath(); x.arc(p.x, p.y, 2.2, 0, 6.283); x.fill(); });
    requestAnimationFrame(frame);
  })();
}

function applyTheme() {
  const t = pickTheme(new Date());
  document.body.dataset.theme = t.id;
  $('snow').style.display = ['newyear', 'halloween', 'valentine'].includes(t.id) ? 'none' : '';
  if (t.id === 'newyear') startFireworks();
  $('themeTitle').textContent = t.title;
  $('themeSub').textContent = t.sub;
  $('themeName').textContent = '(' + t.name + ')';
}

/* ---------- 3. Countdown to Christmas ---------- */
// Add a festival here to include it in the countdown (m = month 0-11, d = day)
const FESTIVALS = [
  { n: 'Christmas', m: 11, d: 25 }, { n: 'New Year', m: 0, d: 1 },
  { n: "Valentine's Day", m: 1, d: 14 }, { n: 'Halloween', m: 9, d: 31 }
];
function tickCountdown() {
  const now = new Date();
  const today = FESTIVALS.find(f => f.m === now.getMonth() && f.d === now.getDate());
  if (today) { $('cdLabel').textContent = '🎉 Happy ' + today.n + '! 🎉'; $('cdRow').classList.add('hidden'); return; }
  let next = null, nextDate = null;
  FESTIVALS.forEach(f => {
    let t = new Date(now.getFullYear(), f.m, f.d);
    if (t < now) t = new Date(now.getFullYear() + 1, f.m, f.d);
    if (!nextDate || t < nextDate) { next = f; nextDate = t; }
  });
  $('cdRow').classList.remove('hidden');
  $('cdLabel').textContent = 'Countdown to ' + next.n;
  const s = Math.floor((nextDate - now) / 1000);
  $('cdD').textContent = Math.floor(s / 86400);
  $('cdH').textContent = Math.floor(s % 86400 / 3600);
  $('cdM').textContent = Math.floor(s % 3600 / 60);
  $('cdS').textContent = s % 60;
}

/* ---------- 4. Sound (Web Audio, no files needed) ---------- */
let audioCtx = null, muted = store.get('cgw_mute', false);
function beep(freq, dur = 0.12, type = 'sine', delay = 0) {
  if (muted) return;
  try {
    audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
    if (audioCtx.state === 'suspended') audioCtx.resume(); // needed on iPhone/Chrome
    const o = audioCtx.createOscillator(), g = audioCtx.createGain(), t = audioCtx.currentTime + delay;
    o.type = type; o.frequency.value = freq;
    g.gain.setValueAtTime(0.12, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g); g.connect(audioCtx.destination); o.start(t); o.stop(t + dur);
  } catch { /* audio not available */ }
}
const sfx = {
  gift: () => beep(660, .1, 'triangle'),
  star: () => { beep(880, .1, 'triangle'); beep(1320, .15, 'triangle', .1); },
  coal: () => beep(140, .3, 'sawtooth'),
  start: () => { beep(523, .12); beep(659, .12, 'sine', .12); beep(784, .2, 'sine', .24); },
  end: () => { beep(784, .15); beep(659, .15, 'sine', .15); beep(523, .3, 'sine', .3); },
  click: () => beep(440, .05, 'square')
};
function renderMute() {
  $('muteBtn').textContent = muted ? '🔇' : '🔊';
  $('muteBtn').setAttribute('aria-label', muted ? 'Unmute sound' : 'Mute sound');
}

/* ---------- 4b. Background music ----------
   "Jingle Bells" (James Lord Pierpont, 1857) is public domain. It is generated here with Web Audio:
   bell-like tones plus a soft bass, looped forever. No audio files, nothing downloaded. */
const BARS = (() => {
  const E = 64, G = 67, C = 60, D = 62, F = 65;     // MIDI note numbers
  const b = (r, ...n) => ({ r, n });                  // r = bass note, n = [note, beats] pairs (4 beats per bar)
  const intro = [b(48, [E, 1], [E, 1], [E, 2]), b(48, [E, 1], [E, 1], [E, 2]), b(48, [E, 1], [G, 1], [C, 1.5], [D, .5]), b(48, [E, 4]),
                 b(53, [F, 1], [F, 1], [F, 1.5], [F, .5]), b(48, [F, 1], [E, 1], [E, 1], [E, .5], [E, .5])];
  return [...intro, b(55, [E, 1], [D, 1], [D, 1], [E, 1]), b(55, [D, 2], [G, 2]),
          ...intro, b(55, [G, 1], [G, 1], [F, 1], [D, 1]), b(48, [C, 4])];
})();
const BEAT = 0.4;                                     // seconds per beat (about 150 bpm)
let musicWanted = false, vol = 0.5, musicBus = null;
const music = { sess: null, timer: 0 };

function applyVolume() { if (musicBus) musicBus.gain.value = muted ? 0 : vol * 0.6; }
function tone(dest, type, freq, t, dur, level) {
  const o = audioCtx.createOscillator(), g = audioCtx.createGain();
  o.type = type; o.frequency.value = freq;
  g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(level, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0005, t + dur);
  o.connect(g); g.connect(dest); o.start(t); o.stop(t + dur + 0.05);
}
const hz = m => 440 * Math.pow(2, (m - 69) / 12);
function scheduleLoop(start) {                        // schedules one full pass of the tune, returns its end time
  let t = start;
  BARS.forEach(bar => {
    let nt = t;
    bar.n.forEach(([m, len]) => {
      const dur = Math.min(1.5, len * BEAT + 0.7);
      tone(music.sess, 'sine', hz(m + 12), nt, dur, 0.34);          // bell body
      tone(music.sess, 'sine', hz(m + 12) * 2.76, nt, dur * 0.5, 0.07); // bright bell overtone
      nt += len * BEAT;
    });
    tone(music.sess, 'triangle', hz(bar.r), t, BEAT * 1.6, 0.22);
    tone(music.sess, 'triangle', hz(bar.r + 7), t + 2 * BEAT, BEAT * 1.6, 0.16);
    t += 4 * BEAT;
  });
  return t;
}
function startMusic() {                               // call only from a click/tap (browser autoplay rules)
  if (music.sess) return;
  try {
    audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
    if (audioCtx.state === 'suspended') audioCtx.resume();
    if (!musicBus) { musicBus = audioCtx.createGain(); musicBus.connect(audioCtx.destination); }
    applyVolume();
    music.sess = audioCtx.createGain(); music.sess.connect(musicBus);
    let next = audioCtx.currentTime + 0.1;
    const run = () => {
      if (!music.sess) return;
      if (next - audioCtx.currentTime < 30) next = scheduleLoop(next);  // never queue too far ahead
      music.timer = setTimeout(run, Math.max(500, (next - audioCtx.currentTime - 2) * 1000));
    };
    run();
  } catch { music.sess = null; }
}
function stopMusic() {
  if (!music.sess) return;
  clearTimeout(music.timer);
  const s = music.sess; music.sess = null;
  s.gain.setTargetAtTime(0, audioCtx.currentTime, 0.08);
  setTimeout(() => s.disconnect(), 700);
}
function renderMusic() {
  $('musicBtn').textContent = musicWanted ? '🎵 Music ON' : '🎵 Music OFF';
  $('musicBtn').setAttribute('aria-pressed', musicWanted);
  $('hudMusic').textContent = musicWanted ? '🎵' : '🔕';
}
function toggleMusic() {
  musicWanted = !musicWanted; store.set('cgw_music', musicWanted);
  musicWanted ? startMusic() : stopMusic(); renderMusic();
}
function updatePreview() {                            // live preview of the greeting inside the wish card
  $('pvIcon').textContent = ICON[document.body.dataset.theme] || '🎄';
  $('pvTitle').textContent = greeting(cleanName($('friendName').value) || 'Friend');
}

/* ---------- 5. Scores, nickname and leaderboard ---------- */
const DIFFS = ['easy', 'medium', 'hard'];
const getNick = () => $('nickname').value.trim() || 'Anonymous Elf';
const getBest = d => (store.get('cgw_best', {}))[d] || 0;
function setBest(d, v) { const b = store.get('cgw_best', {}); b[d] = v; store.set('cgw_best', b); }
const getBoard = () => store.get('cgw_board', []);

// Future anonymous global leaderboard: set enabled=true and url to your own free backend
// (e.g. a Cloudflare Worker or Firebase). Players are identified only by a random id.
const GlobalBoard = {
  enabled: false,
  url: '',
  playerId() { let id = store.get('cgw_pid', null); if (!id) { id = Math.random().toString(36).slice(2, 10); store.set('cgw_pid', id); } return id; },
  async submit(entry) {
    if (!this.enabled) return false;
    try { await fetch(this.url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...entry, pid: this.playerId() }) }); return true; }
    catch { return false; }
  },
  async top(diff) {
    if (!this.enabled) return [];
    try { return await (await fetch(this.url + '?difficulty=' + diff)).json(); } catch { return []; }
  }
};

// round = simple facts about the game. A future global leaderboard server should NOT trust the score alone:
// it should check score <= a plausible maximum for round.seconds and difficulty, rate-limit each anonymous id,
// and ideally verify a signed token issued when the round starts.
function saveScore(diff, score, round) {
  const entry = { name: getNick(), score, difficulty: diff, date: new Date().toLocaleDateString(), round };
  const board = getBoard(); board.push(entry);
  board.sort((a, b) => b.score - a.score);
  store.set('cgw_board', board.slice(0, 60));
  GlobalBoard.submit(entry);
}
let boardDiff = 'easy';
function renderBoard() {
  const list = $('boardList'); list.innerHTML = '';
  const rows = getBoard().filter(e => e.difficulty === boardDiff).slice(0, 10);
  if (!rows.length) { const li = document.createElement('li'); li.className = 'empty'; li.textContent = 'No scores yet. Be the first to play!'; list.append(li); }
  rows.forEach(e => {
    const li = document.createElement('li'), n = document.createElement('span'), s = document.createElement('b');
    n.textContent = e.name + ' · ' + e.date; s.textContent = e.score; li.append(n, s); list.append(li);
  });
  document.querySelectorAll('.tab').forEach(t => t.classList.toggle('active', t.dataset.d === boardDiff));
  $('cardBest').textContent = Math.max(getBest('easy'), getBest('medium'), getBest('hard'));
}

/* ---------- 6. Santa Gift Rush ---------- */
const LEVELS = {
  easy:   { time: 60, lives: 5, speed: 140, spawn: 0.95, coal: 0.12 },
  medium: { time: 45, lives: 3, speed: 200, spawn: 0.7,  coal: 0.22 },
  hard:   { time: 40, lives: 3, speed: 270, spawn: 0.5,  coal: 0.32 }
};
const canvas = $('canvas'), ctx = canvas.getContext('2d');
let W = 0, H = 0, g = null, raf = 0, last = 0, keys = {};

function resize() {
  const dpr = window.devicePixelRatio || 1, r = canvas.getBoundingClientRect();
  W = r.width; H = r.height; canvas.width = W * dpr; canvas.height = H * dpr;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  if (g) g.x = Math.min(Math.max(g.x, 30), W - 30);
}

function startGame(diff) {
  if (g && !g.over) return;        // ignore double taps while a round is running
  keys = {}; resize();             // fresh keys and correct canvas size every start
  const L = LEVELS[diff];
  g = { diff, L, score: 0, time: L.time, lives: L.lives, x: W / 2, target: W / 2, items: [], spawnT: 0, elapsed: 0, over: false };
  $('startPanel').classList.add('hidden'); $('endPanel').classList.add('hidden');
  updateHud(); sfx.start();
  last = performance.now(); cancelAnimationFrame(raf); raf = requestAnimationFrame(loop);
}

function updateHud() {
  $('score').textContent = g.score;
  $('time').textContent = Math.ceil(g.time);
  $('lives').textContent = '❤️'.repeat(Math.max(g.lives, 0));
}

function spawn() {
  const r = Math.random();
  const type = r < g.L.coal ? 'coal' : r < g.L.coal + 0.08 ? 'star' : 'gift';
  const emoji = type === 'coal' ? '🪨' : type === 'star' ? '⭐' : ['🎁', '🎀', '🎁'][Math.floor(Math.random() * 3)];
  g.items.push({ type, emoji, x: 24 + Math.random() * (W - 48), y: -30, vy: g.L.speed * (0.85 + Math.random() * 0.4) * (1 + g.elapsed / 120), spin: Math.random() * 6 });
}

function loop(now) {
  if (!g || g.over) return;
  const dt = Math.min((now - last) / 1000, 0.05); last = now;
  g.elapsed += dt; g.time -= dt;
  // movement: keyboard + pointer target
  if (keys.ArrowLeft || keys.a) g.target -= 420 * dt;
  if (keys.ArrowRight || keys.d) g.target += 420 * dt;
  g.target = Math.min(Math.max(g.target, 30), W - 30);
  g.x += (g.target - g.x) * Math.min(1, dt * 18);
  // spawning
  g.spawnT -= dt;
  if (g.spawnT <= 0) { spawn(); g.spawnT = g.L.spawn * (0.6 + Math.random() * 0.8) * Math.max(0.5, 1 - g.elapsed / 120); }
  // items
  const sy = H - 60;
  g.items = g.items.filter(it => {
    it.y += it.vy * dt; it.spin += dt * 3;
    if (it.y > sy - 28 && it.y < sy + 30 && Math.abs(it.x - g.x) < 42) {
      if (it.type === 'coal') { g.lives--; sfx.coal(); g.hit = 0.3; }
      else if (it.type === 'star') { g.score += 30; sfx.star(); }
      else { g.score += 10; sfx.gift(); }
      updateHud(); return false;
    }
    return it.y < H + 40;
  });
  if (g.hit) g.hit = Math.max(0, g.hit - dt);
  updateHud(); draw();
  if (g.time <= 0 || g.lives <= 0) return endGame(g.lives <= 0 ? 'Out of lives!' : "Time's up!");
  raf = requestAnimationFrame(loop);
}

function draw() {
  ctx.clearRect(0, 0, W, H);
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillStyle = '#e8f4ff'; ctx.fillRect(0, H - 22, W, 22);           // snowy ground
  g.items.forEach(it => { ctx.font = '34px serif'; ctx.save(); ctx.translate(it.x, it.y); if (it.type === 'star') ctx.rotate(Math.sin(it.spin) * .4); ctx.fillText(it.emoji, 0, 0); ctx.restore(); });
  ctx.font = '56px serif'; ctx.fillText(g.hit ? '😵' : '🎅', g.x, H - 60);
  ctx.font = '26px serif'; ctx.fillText('🛷', g.x, H - 26);
}

function endGame(title) {
  g.over = true; sfx.end();
  const prev = getBest(g.diff), isBest = g.score > prev;
  if (isBest) setBest(g.diff, g.score);
  if (g.score > 0) saveScore(g.diff, g.score, { seconds: Math.round(g.elapsed), livesLeft: g.lives });
  $('endTitle').textContent = title;
  $('endPlayer').textContent = 'Well played, ' + getNick() + '!';
  $('finalScore').textContent = g.score;
  $('endMsg').textContent = isBest && g.score > 0 ? '🏆 New personal best!' : 'Your best on ' + g.diff + ': ' + Math.max(prev, g.score);
  $('endPanel').classList.remove('hidden');
  boardDiff = g.diff; renderBoard();
}

function openGame() { $('game').classList.remove('hidden'); $('startPanel').classList.remove('hidden'); $('endPanel').classList.add('hidden'); g = null; resize(); $('startPlayer').textContent = 'Playing as ' + getNick(); sfx.click(); }
function closeGame() { if (g) g.over = true; cancelAnimationFrame(raf); $('game').classList.add('hidden'); sfx.click(); renderBoard(); }

/* ---------- 7. Start-up: wire up every button ---------- */
function init() {
  // decorations
  const lights = document.querySelector('.lights');
  for (let i = 0; i < 24; i++) lights.append(document.createElement('i'));
  const snow = $('snow');
  for (let i = 0; i < 34; i++) {
    const f = document.createElement('span'); f.className = 'flake'; f.textContent = '❄';
    f.style.left = Math.random() * 100 + '%'; f.style.fontSize = 10 + Math.random() * 16 + 'px';
    f.style.animationDuration = 8 + Math.random() * 10 + 's'; f.style.animationDelay = -Math.random() * 15 + 's';
    snow.append(f);
  }
  applyTheme(); tickCountdown(); setInterval(tickCountdown, 1000);

  // nickname + sound
  $('nickname').value = store.get('cgw_nick', '');
  $('nickname').addEventListener('input', e => store.set('cgw_nick', e.target.value.trim()));
  renderMute();
  $('muteBtn').addEventListener('click', () => { muted = !muted; store.set('cgw_mute', muted); renderMute(); applyVolume(); sfx.click(); });

  // game buttons
  $('playBtn').addEventListener('click', openGame);
  document.querySelectorAll('.lvl').forEach(b => b.addEventListener('click', () => startGame(b.dataset.d)));
  $('againBtn').addEventListener('click', () => { $('endPanel').classList.add('hidden'); $('startPanel').classList.remove('hidden'); sfx.click(); });
  $('homeBtn').addEventListener('click', closeGame);
  $('quitBtn').addEventListener('click', closeGame);

  // controls
  canvas.addEventListener('pointermove', e => { if (g) g.target = e.clientX - canvas.getBoundingClientRect().left; });
  canvas.addEventListener('pointerdown', e => { if (g) g.target = e.clientX - canvas.getBoundingClientRect().left; });
  window.addEventListener('keydown', e => { keys[e.key.length === 1 ? e.key.toLowerCase() : e.key] = true; if (e.key === 'Escape' && !$('game').classList.contains('hidden')) closeGame(); });
  window.addEventListener('keyup', e => { keys[e.key.length === 1 ? e.key.toLowerCase() : e.key] = false; });
  window.addEventListener('resize', resize);

  // leaderboard
  document.querySelectorAll('.tab').forEach(t => t.addEventListener('click', () => { boardDiff = t.dataset.d; renderBoard(); }));
  $('clearBtn').addEventListener('click', () => {
    if (confirm('Delete all scores saved on this device?')) { store.set('cgw_board', []); store.set('cgw_best', {}); renderBoard(); }
  });
  renderBoard();

  // welcome screen (name is stored under the same key as the header name box)
  $('welcomeForm').addEventListener('submit', e => {
    e.preventDefault();
    const v = $('welcomeName').value.trim();
    if (!v) { $('welcomeErr').textContent = 'Please type a name to continue.'; return; }
    store.set('cgw_nick', v); $('nickname').value = v; sfx.click(); showWelcome(false);
  });
  $('welcomeSkip').addEventListener('click', enterHome);
  $('welcomePlay').addEventListener('click', enterHome);
  $('changeName').addEventListener('click', () => { sfx.click(); showWelcome(true); });
  // music: on by default only during Christmas; the saved choice always wins
  const pref = store.get('cgw_music', null);
  musicWanted = pref === null ? document.body.dataset.theme === 'christmas' : !!pref;
  vol = store.get('cgw_vol', 0.5); $('volume').value = Math.round(vol * 100);
  renderMusic();
  $('musicBtn').addEventListener('click', toggleMusic);
  $('hudMusic').addEventListener('click', toggleMusic);
  $('volume').addEventListener('input', e => { vol = e.target.value / 100; store.set('cgw_vol', vol); applyVolume(); });
  document.addEventListener('visibilitychange', () => {   // pause music while the tab is hidden
    if (audioCtx && music.sess) { document.hidden ? audioCtx.suspend() : audioCtx.resume(); }
  });

  // wish-link maker
  $('siteUrlRow').classList.toggle('hidden', location.protocol !== 'file:');
  $('siteUrl').value = store.get('cgw_site', '');
  $('friendName').value = store.get('cgw_friend', '');   // owner's last friend name
  $('makeLink').addEventListener('click', makeWish);
  $('friendName').addEventListener('input', updatePreview);
  updatePreview();
  if (wishName) $('wishSection').classList.add('hidden');   // friends who open a wish link do not see the creator tool
  $('friendName').addEventListener('keydown', e => { if (e.key === 'Enter') makeWish(); });
  $('copyLink').addEventListener('click', copyWish);
   $('shareFriendsBtn').addEventListener('click', async () => {
  const url = $('wishLink').value;
  if (!url) return;

  const shareData = {
    title: 'Christmas Game World',
    text: '🎄 Check out this personalised Christmas greeting!',
    url: url
  };

  if (navigator.share) {
    try {
      await navigator.share(shareData);
    } catch (error) {
      if (error.name !== 'AbortError') alert('Unable to share. Please copy the link instead.');
    }
  } else {
    copyWish();
    alert('Your wish link is copied. You can now share it with your friends!');
  }
});

  // a visitor who opens a wish link and has no saved name plays under that name
  if (wishName && !store.get('cgw_nick', '')) { store.set('cgw_nick', wishName); $('nickname').value = wishName; }
  showWelcome(false);
}

function makeWish() {
  const name = cleanName($('friendName').value), err = $('wishErr');
  err.textContent = '';
  if (!name) { err.textContent = "Please enter your friend's name."; return; }
  let base = location.origin + location.pathname;
  if (location.protocol === 'file:') {            // opened from a folder: use the online address instead
    const site = $('siteUrl').value.trim();
    if (!/^https?:\/\//i.test(site)) { err.textContent = 'Type your website address first, for example https://yourname.github.io/christmas/'; return; }
    store.set('cgw_site', site); base = site.split('?')[0].split('#')[0];
  }
  const url = base + '?to=' + encodeURIComponent(name);
  $('wishLink').value = url;
  $('waBtn').href = 'https://wa.me/?text=' + encodeURIComponent(greeting(name) + ' 🎁 I made a little game greeting for you: ' + url);
  store.set('cgw_friend', name);
  updatePreview();
  $('wishResult').classList.remove('hidden'); sfx.start();
}
function copyWish() {
  const box = $('wishLink'); box.select();
  const done = () => { $('copyLink').textContent = 'Copied!'; setTimeout(() => { $('copyLink').textContent = 'Copy link'; }, 1500); };
  if (navigator.clipboard) navigator.clipboard.writeText(box.value).then(done, () => { document.execCommand('copy'); done(); });
  else { document.execCommand('copy'); done(); }
}

function showWelcome(editing) {
  const name = wishName || store.get('cgw_nick', ''), asking = !wishName && (!name || editing);
  $('welcomeIcon').textContent = ICON[document.body.dataset.theme] || '🎄';
  $('welcomeTitle').textContent = greeting(asking ? '' : name);
  $('welcomeText').textContent = asking ? 'What should we call you?' : wishName ? 'A special greeting just for you!' : 'Ready to catch some gifts?';
  $('welcomeErr').textContent = '';
  $('welcomeName').value = name;
  $('welcomeForm').classList.toggle('hidden', !asking);
  $('welcomePlay').classList.toggle('hidden', asking);
  $('changeName').classList.toggle('hidden', asking || !!wishName);
  $('welcome').classList.remove('hidden', 'leaving');
  if (asking) setTimeout(() => $('welcomeName').focus(), 300);
}
function enterHome() {
  sfx.start();
  if (musicWanted) startMusic();      // PLAY NOW is the visitor's first click, so music may start
  $('welcome').classList.add('leaving');
  setTimeout(() => $('welcome').classList.add('hidden'), 500);
}
init();
