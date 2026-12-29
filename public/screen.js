// The shared screen (a TV, tablet or laptop everyone can see) and the simple phone view that goes with it. Only for "Clans and bets".
'use strict';
const isScreen = new URLSearchParams(location.search).has('screen'), screenCode = (new URLSearchParams(location.search).get('screen') || '').toUpperCase().replace(/[^A-Z]/g, '').slice(0, 4);
let tvGone = isScreen && screenCode.length !== 4 ? 'Shared screen' : null, tvBase = null, tvGain = null;      // why the table closed; cheese before a fight; what the fight changed
if (isScreen) document.documentElement.classList.add('tv');

// ---------- keep phones and screens awake during a game ----------
let lock = null;
async function awake() { if (lock || !(st || isScreen) || document.visibilityState !== 'visible' || !navigator.wakeLock) return; lock = 'asking'; try { lock = await navigator.wakeLock.request('screen'); lock.addEventListener('release', () => { lock = null; }); } catch (e) { lock = null; } }
document.addEventListener('visibilitychange', awake); document.addEventListener('click', awake);

// ---------- the big screen ----------
const site = location.host, qr = url => { const q = qrcode(0, 'M'); q.addData(url); q.make(); return q.createSvgTag({ cellSize: 4, margin: 0, scalable: true, alt: 'Scan to join' }); };
// Full screen: a real button where the browser allows it. iPhones don't, so there it explains the Home Screen way.
const fsOn = () => !!(document.fullscreenElement || document.webkitFullscreenElement), fsCan = () => !!(document.fullscreenEnabled || document.webkitFullscreenEnabled), standalone = () => matchMedia('(display-mode: standalone),(display-mode: fullscreen)').matches || navigator.standalone;
const fsBtn = () => (standalone() && !fsOn() ? '' : '<button class="fsb" data-act="fullscreen" aria-label="' + (fsOn() ? 'Leave full screen' : 'Full screen') + '"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="' + (fsOn() ? 'M9 3v6H3M15 3v6h6M9 21v-6H3M15 21v-6h6' : 'M3 9V3h6M21 9V3h-6M3 15v6h6M21 15v6h-6') + '"/></svg></button>');
function goFull() {
  const e = document.documentElement;
  if (fsOn()) return (document.exitFullscreen || document.webkitExitFullscreen).call(document);
  if (!fsCan()) return toast(/iPhone|iPod/.test(navigator.userAgent) ? 'iPhone: tap Share, then “Add to Home Screen”. Open the game from there and it fills the screen.' : 'This browser has no full screen. Try Chrome, or add the page to your home screen.');
  const p = (e.requestFullscreen || e.webkitRequestFullscreen).call(e); if (p && p.catch) p.catch(() => {});
}
document.addEventListener('webkitfullscreenchange', () => render());
const names = L => andList(L.map(id => P(id).name)), full = () => (document.fullscreenEnabled && !document.fullscreenElement ? '<button class="link" data-act="fullscreen">Full screen</button>' : '');
function tvState(old, s) {
  const c = x => Object.fromEntries(x.players.map(p => [p.id, p.cheese]));
  if (s.fight && !tvBase) tvBase = c(old || s);
  if (!s.fight && tvBase) { const now = c(s); tvGain = {}; for (const id in now) if (now[id] !== tvBase[id]) tvGain[id] = now[id] - tvBase[id]; tvBase = null; clearTimeout(tvState.t); tvState.t = setTimeout(() => { tvGain = null; render(); }, 9000); }
}
function tvRender() {
  for (const x of ['fight', 'show', 'ask', 'detail']) put(x, '', false);
  if (tvGone) { document.documentElement.classList.remove('tv'); return put('app', '<main class="home tvform"><div class="in"><h2 style="font-size:32px">' + tvGone + '</h2>' + (tvGone === 'Shared screen' ? '<p>Type the code of your table. It is on your phone.</p>' : '') + '<div class="row"><label class="field">Table code<input id="code" maxlength="4" autocapitalize="characters" autocomplete="off" spellcheck="false"></label>' + btn('screen', 'Show it', 'go') + '</div><a class="btn low" href="/">Back to the start</a></div></main>'); }
  if (!room) return put('app', '<main class="tvw tvc"><h1>Finding table ' + screenCode + '…</h1></main>');
  if (!room.started) return tvLobby();
  if (!st) return put('app', '<main class="tvw tvc"><h1>' + (room.mode === 'classic' ? 'Play this one on your phones' : 'One moment…') + '</h1>' + (room.mode === 'classic' ? '<p>The shared screen works with “Clans and bets” for now.</p>' : '') + '</main>');
  if (st.phase === 'over') return tvEnd(); if (st.show) return tvShow(); if (st.fight) return tvFight(); tvTable();
}
function tvLobby() {
  const url = location.origin + '/?table=' + room.code, n = room.players.length;
  put('app', '<main class="tvw tvlobby"><div class="tvjoin"><h1>Grab ’Em by<br>the Whisker</h1><div class="qr">' + qr(url) + '</div><p>Scan this with your phone, or open <b>' + site + '</b> and type</p><div class="code">' + room.code + '</div></div><div class="tvseats"><h2>' + (n < room.min ? 'Waiting for ' + (room.min - n) + ' more' : n + ' at the table') + '</h2><ul>' + room.players.map(p => '<li>' + p.name + (p.bot ? '<span>computer</span>' : p.online ? '' : '<span>offline</span>') + '</li>').join('') + '</ul><p>' + (n < room.min ? 'You need at least ' + room.min + ' players.' : 'Start from any phone.') + '</p>' + full() + '</div></main>');
}
const tvTop = h => '<header class="tvtop"><b>Round ' + Math.max(1, st.round) + ' of ' + st.rounds + '</b><h1>' + h + '</h1><span><b class="secs"></b>' + full() + 'Table ' + st.code + '</span></header><div class="clock"><i></i></div>';
const look = w => (w.length ? '<b>' + names(w) + '</b>, look at your phone' + (w.length > 1 ? 's' : '') + '.' : '&nbsp;');
function tvTable() {
  const n = st.players.length, w = st.waiting, news = feed.slice(-2).map(x => x.text), setup = !st.turn || st.phase === 'setup' || w.some(id => id !== st.turn);
  put('app', '<div class="tvw">' + tvTop(setup && w.length ? 'Choosing rats' : st.turn ? P(st.turn).name + '’s turn' : 'Round ' + st.round) + '<main class="tvgrid p' + n + '">' + st.players.map(p => { const g = tvGain && tvGain[p.id]; return '<section class="tvp' + (st.turn === p.id ? ' now' : '') + '"><div class="tvwho"><b>' + p.name + '</b>' + (w.includes(p.id) && setup ? '<i>choosing…</i>' : !p.online ? '<i>offline</i>' : '') + (g ? '<em class="' + (g > 0 ? 'up' : 'dn') + '">' + (g > 0 ? '+' : '−') + Math.abs(g) + '</em>' : '') + '<span class="ch" aria-label="' + cheese(p.cheese) + '">' + wedge + p.cheese + '</span></div><div class="army' + (p.army.length > 3 ? ' many' : '') + (p.army.length > 5 ? ' six' : '') + '">' + (p.army.map(c => tile(c, null)).join('') || '<p>No rats yet</p>') + '</div></section>'; }).join('') + '</main><footer class="tvnews">' + (news.map((x, i) => '<p class="' + (i === news.length - 1 ? 'last' : '') + '">' + x + '</p>').join('') || '<p>&nbsp;</p>') + '</footer></div>');
}
function tvSide(f, z) {
  const id = z ? f.def : f.att, S = f.sides[z], won = f.shown && !f.shown.tie && (z ? !f.shown.win : f.shown.win), r = S.front;
  const dice = S.dice ? S.dice.map(d => dieBox(f.n + ':' + f.duel + '.' + (f.tries || 0) + ':' + z + ':' + d.id, d)).join('') : '';
  const q = S.wait.map(c => tile(c, null)).join('') + S.gone.map(c => tile(c, null, { out: true })).join('');
  return '<section class="tvs z' + z + (won ? ' win' : '') + (r && r.out ? ' lost' : '') + '"><div class="tvwho"><b>' + P(id).name + '</b><i>' + (z ? 'defending' : 'attacking') + '</i><span class="ch">' + wedge + P(id).cheese + '</span></div><div class="tvc1">' + (r ? (r.k ? bigCard(r.k) : tile(r, null)) : '') + '</div><div class="tvc2"><div class="dz">' + dice + '</div>' + (S.total != null ? '<strong>' + S.total + '</strong><p>' + ['dice ' + S.sum].concat(S.parts.map(p => (p.n > 0 ? '+' : '−') + Math.abs(p.n) + ' ' + p.t)).concat(S.mult).join(', ') + '</p>' : '') + '</div><div class="tvq">' + (q ? '<span>' + (S.wait.length ? 'Next' : 'Beaten') + '</span>' + q : '') + '</div></section>';
}
function tvFight() {
  const f = st.fight, A = P(f.att).name, D = P(f.def).name, w = st.waiting, h = A + ' attacks ' + D; let body, foot = look(w);
  if (!f.sides) {
    const by = st.players.filter(p => p.id !== f.att && p.id !== f.def), bets = f.stage === 'bets', b = f.bets;
    const mid = f.result ? '<div class="notes">' + cMid(f) + '</div>' + betStrip(f) : bets && b ? '<h2>Place your bets</h2><div class="blist">' + b.cards.map(i => betCard(i)).join('') + '</div><ul class="tvchips">' + by.map(p => '<li class="' + (w.includes(p.id) ? '' : 'ok') + '">' + p.name + (w.includes(p.id) ? '' : ' ✓') + '</li>').join('') + '</ul>' : '<h2>Both sides choose in secret</h2>' + betStrip(f);
    body = '<main class="tvearly">' + [f.att, f.def].map((id, z) => { const p = P(id); return '<section class="tvp"><div class="tvwho"><b>' + p.name + '</b><i>' + (z ? 'defending' : 'attacking') + '</i><span class="ch">' + wedge + p.cheese + '</span></div><div class="army' + (p.army.length > 3 ? ' many' : '') + (p.army.length > 5 ? ' six' : '') + '">' + p.army.map(c => tile(c, null)).join('') + '</div></section>'; }).join('<div class="tvmid">' + mid + '</div>') + '</main>';
  } else body = '<main class="tvring">' + tvSide(f, 0) + '<div class="notes" aria-live="polite">' + (cMid(f) || '<span class="vs">against</span>') + f.notes.slice(f.result ? -1 : -3).map(x => '<span>' + x + '</span>').join('') + '</div>' + tvSide(f, 1) + '</main>';
  put('app', '<div class="tvw">' + tvTop(h) + body + '<footer class="tvnews">' + (f.sides && !w.length ? betStrip(f) : '') + (f.sides && !w.length && betStrip(f) ? '' : '<p class="last">' + foot + '</p>') + '</footer></div>');
}
function tvShow() {
  const s = st.show, any = s.rows.some(r => r.n);
  put('app', '<main class="tvw tvc"><h1>Round ' + s.round + ' of ' + st.rounds + '</h1><p>' + P(s.first).name + ' starts.</p>' + (any ? '<div class="income">' + s.rows.map(r => '<div><b>' + P(r.id).name + '</b><span>' + (r.n ? '+' + r.n + ' ' + wedge : '–') + '</span></div>').join('') + '</div><p class="dim">Cheese from Scavengers</p>' : '<p class="dim">No Scavengers, no extra cheese.</p>') + '</main>');
}
function tvEnd() {
  const W = st.winners || [st.winner], L = st.players.slice().sort((a, b) => W.includes(b.id) - W.includes(a.id) || b.cheese - a.cheese), s = st.summary;
  put('app', '<main class="tvw tvc"><h1>' + (W.length > 1 ? names(W) + ' share the win!' : P(W[0]).name + ' wins!') + '</h1><div class="income' + (L.length > 5 ? ' two' : '') + '">' + L.map(p => '<div class="' + (W.includes(p.id) ? 'won' : '') + '"><b>' + p.name + '</b><span>' + p.cheese + ' ' + wedge + '</span></div>').join('') + '</div><p>' + s.minutes + ' minutes, ' + s.fights + ' fights. ' + s.hits + ' of ' + s.bets + ' bets came true.</p><p class="dim">Play again from any phone.</p><div class="rain" aria-hidden="true">' + Array.from({ length: 26 }, (_, i) => '<span style="left:' + (i * 37 % 100) + '%;animation-delay:-' + (i * 0.53 % 5).toFixed(2) + 's;font-size:' + (2 + i % 4) + 'rem">' + wedge + '</span>').join('') + '</div></main>');
}

// ---------- the fight show: plays over the big screen, in its own layer so that redrawing the table never restarts it ----------
const WORDS = ['SCRAP!', 'CRUNCH!', 'CHOMP!', 'THWACK!', 'SQUEAK!', 'BONK!', 'KAPOW!', 'GNASH!'];
let fxT, fxKey = ''; const fxBox = document.createElement('div'); fxBox.id = 'fx'; fxBox.hidden = true; fxBox.setAttribute('aria-hidden', 'true'); document.body.appendChild(fxBox);
function fx(key, html, ms) { if (key === fxKey) return; fxKey = key; clearTimeout(fxT); fxBox.innerHTML = html; fxBox.hidden = false; fxT = setTimeout(() => { fxBox.hidden = true; fxBox.innerHTML = ''; }, ms); pace(); }
// If this screen can't draw the show smoothly twice in a row, it gets a lighter version from then on.
let slow = 0; function pace() { const L = []; let l = 0; const f = n => { if (l) L.push(n - l); l = n; if (L.length < 200 && !fxBox.hidden) return requestAnimationFrame(f); if (L.length < 8 || document.hidden) return; const m = L.reduce((a, x) => a + x, 0) / L.length; slow = m > 38 ? slow + 1 : 0; if (slow > 1) document.documentElement.classList.add('lite'); }; requestAnimationFrame(f); }
const blob = (n, r, w, s) => Array.from({ length: n }, (_, i) => { const a = 2 * Math.PI * i / n, q = r * (1 + w * Math.sin(i * 2.7 + s) * (i % 2 ? 1 : -0.6)); return [Math.round(q * Math.cos(a)), Math.round(q * Math.sin(a) * 0.86)]; });
const spike = (n, r1, r2, s) => Array.from({ length: n * 2 }, (_, i) => { const a = Math.PI * i / n + s, q = i % 2 ? r2 : r1 * (1 + 0.14 * Math.sin(i * 3.1)); return [Math.round(q * Math.cos(a)), Math.round(q * Math.sin(a))]; });
const cloudSVG = () => { const puff = (x, y, r, s, d) => '<g transform="translate(' + x + ' ' + y + ')"><g class="puff" style="animation-delay:' + d + 's">' + poly(blob(15, r + 9, 0.09, s), '#191613') + poly(blob(15, r, 0.09, s), '#f2e8d3') + '</g></g>', limb = (a, d) => '<g transform="rotate(' + a + ')"><g class="limb" style="animation-delay:' + d + 's"><path d="M0-14 190-20 240-44 262-24 246-8 268 4 246 14 254 36 226 26 188 16 0 14z" fill="#191613"/></g></g>', tail = (a, d) => '<g transform="rotate(' + a + ')"><g class="limb" style="animation-delay:' + d + 's"><path d="M0 0C120-60 170 70 290-10" fill="none" stroke="#c96a5a" stroke-width="17"/></g></g>', star = (a, r, d) => '<g transform="rotate(' + a + ') translate(' + r + ' 0)"><g class="star" style="animation-delay:' + d + 's">' + poly(spike(5, 44, 19, 0.3), '#191613') + poly(spike(5, 33, 13, 0.3), '#efb21f') + '</g></g>';
  return '<svg viewBox="-420 -330 840 660">' + limb(-38, 0) + limb(152, 0.1) + limb(66, 0.18) + limb(-112, 0.07) + tail(18, 0.05) + tail(205, 0.14) + puff(-120, 40, 105, 1, 0) + puff(125, 30, 112, 4, 0.09) + puff(-55, -80, 104, 7, 0.16) + puff(75, -85, 92, 2, 0.05) + puff(0, 95, 116, 5, 0.12) + puff(0, 0, 125, 9, 0.2) + star(-62, 250, 0) + star(8, 285, 0.13) + star(118, 240, 0.08) + star(196, 280, 0.2) + star(250, 215, 0.04) + '</svg>'; };
const rays = c => '<svg class="rays" viewBox="-100 -100 200 200" preserveAspectRatio="xMidYMid slice">' + Array.from({ length: 12 }, (_, i) => { const a = Math.PI * i / 6, b = a + 0.27; return poly([[0, 0], [400 * Math.cos(a), 400 * Math.sin(a)], [400 * Math.cos(b), 400 * Math.sin(b)]].map(p => p.map(Math.round)), c); }).join('') + '</svg>';
const burst = (t, c) => '<div class="burst ' + (c || '') + '"><svg viewBox="-200 -130 400 260" preserveAspectRatio="none">' + poly(spike(13, 205, 128, 0.1).map(([x, y]) => [x, Math.round(y * 0.64)]), '#191613') + poly(spike(13, 190, 116, 0.1).map(([x, y]) => [x, Math.round(y * 0.62)]), '#efb21f') + '</svg><b>' + t + '</b></div>';
function fxIntro(f) { fx('i' + f.n, '<div class="fxs intro">' + rays('#8f2a19') + '<div class="nm l"><b>' + P(f.att).name + '</b></div><div class="nm r"><b>' + P(f.def).name + '</b></div>' + burst(f.count[0] + ' v ' + f.count[1]) + '</div>', 1750); }
function fxDuel(f) {
  const [A, D] = f.sides.map(s => s.front), w = f.shown.win ? 0 : 1, tie = f.shown.tie, T = [f.shown.a, f.shown.b], S = f.sides[w];
  const half = (c, z) => '<div class="hf h' + z + ' ' + cClass(RAT[c.k].clan) + (tie ? '' : z === w ? ' wins' : ' loses') + '"><img src="' + art(c.k) + '" alt=""><div class="hn"><b>' + c.k + '</b><span>' + P(z ? f.def : f.att).name + '</span></div></div>';
  if (!A || !D || !A.k || !D.k) return;
  fx('d' + f.n + ':' + f.duel + ':' + (f.tries || 0), '<div class="fxs duel' + (tie ? ' tie' : ' w' + w) + '">' + half(A, 0) + half(D, 1) + '<div class="cloud">' + cloudSVG() + '</div>' + burst(WORDS[(f.n * 3 + f.duel + (f.tries || 0) * 5) % WORDS.length], 'word') + '<div class="flash"></div><div class="verdict">' + (tie ? '<b>A tie!</b><p>' + T[0] + ' all. Both roll again.</p>' : '<b>' + (w ? D.k : A.k) + ' wins' + (f.shown.tieFor ? ' the tie' : '') + '!</b><div><strong>' + T[w] + '</strong><i>against</i><strong class="lo">' + T[1 - w] + '</strong></div>' + (S.parts && S.parts.length ? '<p>' + S.parts.map(p => (p.n > 0 ? '+' : '−') + Math.abs(p.n) + ' ' + p.t).join(', ') + '</p>' : '')) + '</div></div>', 3050);
}
function fxEnd(f) {
  const r = f.result, won = r.won || r.gave, n = won ? r.n : r.back || 0, dir = won ? 'toL' : 'toR', t = r.gave ? P(f.def).name + ' gives up!' : r.won ? P(f.att).name + ' wins!' : r.fled ? P(f.att).name + ' runs home!' : P(f.def).name + ' holds!';
  fx('e' + f.n, '<div class="fxs finale ' + (won ? 'won' : 'held') + '">' + rays(won ? '#8f2a19' : '#1c4661') + '<h1>' + t + '</h1><div class="loot ' + dir + '">' + Array.from({ length: n }, (_, i) => '<span style="animation-delay:' + (0.3 + i * 0.17) + 's">' + wedge + '</span>').join('') + '</div><p>' + (n ? P(won ? f.att : f.def).name + ' steals ' + cheese(n) : r.fled ? 'Nothing is stolen' : 'The cheese is safe') + '</p></div>', 2300);
}
function tvFx(old, s) {
  if (calm || s.phase === 'over') { fxBox.hidden = true; return; } const f = s.fight; if (!f || document.hidden) return;
  if (f.result) return fxEnd(f); if (f.shown && f.sides) return fxDuel(f); if (f.stage === 'lines' && f.count && f.duel < 2) fxIntro(f);
}
// ---------- phones know when a shared screen is there ----------
const shared = () => gang && room && room.screens > 0;

// Keep every picture ready, so that a slow TV never has to fetch or unpack one in the middle of a fight.
if (isScreen) window.keepArt = Object.values(window.CLANS.rats).map(r => { const i = new Image(); i.src = '/art/c/' + r.art + '.webp'; if (i.decode) i.decode().catch(() => {}); return i; });
