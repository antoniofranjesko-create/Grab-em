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
const tvTop = h => '<header class="tvtop"><b>Round ' + Math.max(1, st.round) + ' of ' + st.rounds + '</b><h1>' + h + '</h1><span>' + full() + 'Table ' + st.code + '</span></header><div class="clock"><i></i></div>';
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
  put('app', '<main class="tvw tvc"><h1>' + (W.length > 1 ? names(W) + ' share the win!' : P(W[0]).name + ' wins!') + '</h1><div class="income' + (L.length > 5 ? ' two' : '') + '">' + L.map(p => '<div class="' + (W.includes(p.id) ? 'won' : '') + '"><b>' + p.name + '</b><span>' + p.cheese + ' ' + wedge + '</span></div>').join('') + '</div><p>' + s.minutes + ' minutes, ' + s.fights + ' fights. ' + s.hits + ' of ' + s.bets + ' bets came true.</p><p class="dim">Play again from any phone.</p></main>');
}

// ---------- the simple phone view: only what this player has to do ----------
const shared = () => gang && room && room.screens > 0, mini = () => shared() && st && mem.get('ge_full') !== st.code;
const viewLink = () => (shared() ? '<button class="link" data-act="fullview">' + (mini() ? 'Full view' : 'Simple view') + '</button>' : '');
function miniTable() {
  const w = st.waiting.filter(x => x !== st.you), atk = ui.mode === 'attack' && myTurn(); let mid;
  if (atk) mid = '<div class="tgts">' + st.players.filter(p => p.id !== st.you).map(p => { const no = targetBlock(p); return '<button class="tgt' + (ui.target === p.id ? ' on' : '') + '" ' + (no ? 'disabled' : 'data-act="target" data-id="' + p.id + '" aria-pressed="' + (ui.target === p.id) + '"') + '><b>' + p.name + '</b><span>' + (no || p.army.length + ' rats') + '</span><i>' + p.cheese + ' ' + wedge + '</i></button>'; }).join('') + '</div>';
  else mid = '<div class="look"><h2>' + (myTurn() ? 'Your turn' : w.length && (st.phase === 'setup' || !st.turn) ? 'Waiting for ' + names(w) : st.turn === st.you ? 'Your turn' : st.turn ? P(st.turn).name + '’s turn' : 'One moment') + '</h2>' + (myTurn() ? '' : '<p>Watch the shared screen.</p>') + '</div>';
  put('app', '<div class="table simple"><header class="topbar">' + cTop() + '<button class="link" data-act="menu">Menu</button></header><div class="clock"><i></i></div><div class="mid" data-keep="mid">' + mid + '</div>' + meUI(false) + (myTurn() || st.change ? actions() : '') + '</div>');
}
function miniFight() {
  const f = st.fight, a = st.ask, early = !f.sides, z = f.att === st.you ? 0 : f.def === st.you ? 1 : null, b = f.bets, i = b && b.open ? b.on[st.you] : null; let body = '';
  if (f.sides) {
    const n = x => (x && x.k ? x.k : 'a hidden rat'), T = f.sides.map(s => (s.total != null ? ' <strong>' + s.total + '</strong>' : ''));
    body = '<div class="ring">' + (z == null ? '' : sideUI(f, z)) + '<div class="notes" aria-live="polite">' + cMid(f) + '<p class="vsl">' + (z == null ? '<b>' + n(f.sides[0].front) + '</b>' + T[0] + ' against <b>' + n(f.sides[1].front) + '</b>' + T[1] : 'Against <b>' + n(f.sides[1 - z].front) + '</b>' + T[1 - z]) + '</p></div></div>';
  } else if (f.result) body = '<div class="ring"><div class="notes">' + cMid(f) + '</div></div>';
  else if (f.team) body = '<p class="seen">Lighthouse sees them coming: ' + f.team.map((c, k) => (k + 1) + ' ' + c.k).join(', ') + '.</p>';
  if (i != null) body += '<div class="bets"><p class="' + (b.done ? (b.done[i] ? 'yes' : 'no') : '') + '"><b>Your bet</b> ' + betText(b.cards[i]) + ' <span>' + (b.done ? (b.done[i] ? 'Yes! +' + C2.bets[b.cards[i]].p : b.back ? 'Bet back' : 'No') : pays(b.cards[i])) + '</span></p></div>';
  if (!a) body += '<div class="look"><p>Watch the shared screen.</p></div>';
  return '<div class="inn simple"><div class="clock"><i></i></div><h2>' + (z === 0 ? 'You attack ' + P(f.def).name : P(f.att).name + ' attacks ' + nm(f.def)) + '</h2>' + body + '</div>' + cFoot(f, a, early);
}
