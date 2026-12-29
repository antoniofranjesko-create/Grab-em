// GRAB 'EM BY THE WHISKER: the screens. The server decides everything; this file shows it and sends taps back.
'use strict';
let RAT = window.CARDS.rats, MYST = window.CARDS.mystery;
const $ = id => document.getElementById(id), calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const mem = { get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }, set(k, v) { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, v); } catch (e) { /* private browsing */ } } };
let token = mem.get('ge_token'); if (!token) { token = Array.from(crypto.getRandomValues(new Uint8Array(16)), b => b.toString(16).padStart(2, '0')).join(''); mem.set('ge_token', token); }
const linkCode = (new URLSearchParams(location.search).get('table') || '').toUpperCase().replace(/[^A-Z]/g, '').slice(0, 4);
const sock = io(); let pickMode = mem.get('ge_mode') === 'classic' ? 'classic' : 'clans';
let gang = false;                       // true while "Clans and bets" is on screen
function useCards(m) { gang = m === 'clans'; RAT = gang ? window.CLANS.rats : window.CARDS.rats; MYST = gang ? {} : window.CARDS.mystery; }
let room = null, st = null, feed = [], ends = null, span = null, ui = {}, tut = null, joining = false;
const fresh = () => ({ sel: [], mode: null, target: null, open: null, num: null, text: null, log: false, menu: ui.menu || false, ask: null });
ui = fresh();

// ---------- drawing ----------
const poly = (p, c) => '<path d="M' + p.map(q => q.join(' ')).join('L') + 'Z" fill="' + c + '"/>';
const SHAPE = { 6: [[-40, -37], [38, -41], [41, 38], [-37, 41]], 8: [[2, -52], [50, 2], [-1, 51], [-51, -3]], 12: [[1, -51], [50, -13], [30, 45], [-32, 43], [-49, -16]] };
function die(f, v, label) { const t = v == null ? 'D' + f : v; return '<svg class="die" viewBox="-60 -60 120 120" role="img" aria-label="D' + f + (v == null ? '' : ' shows ' + v) + '">' + poly(SHAPE[f].map(q => q.map(x => x * 1.16)), '#191613') + poly(SHAPE[f], '#f2e8d3') + '<text x="0" y="' + (v == null ? 13 : f === 12 ? 21 : 18) + '" text-anchor="middle" font-family="Lon" font-weight="900" font-size="' + (v == null ? (f === 12 ? 33 : 36) : 54) + '" fill="#191613">' + (label || t) + '</text></svg>'; }
const small = f => '<svg class="die" viewBox="-58 -58 116 116">' + poly(SHAPE[f], '#f2e8d3') + '<text x="0" y="' + (f === 12 ? 20 : 17) + '" text-anchor="middle" font-family="Lon" font-weight="900" font-size="' + (f === 6 ? 54 : 48) + '" fill="#191613">' + f + '</text></svg>';
const claw = '<svg viewBox="-50 -50 100 100" aria-hidden="true">' + [-24, 4, 32].map(x => poly([[x - 9, -40], [x + 10, -42], [x + 2, 0], [x - 14, 42], [x - 8, 0]], 'currentColor')).join('') + '</svg>';
const shield = '<svg viewBox="-50 -50 100 100" aria-hidden="true">' + poly([[-36, -38], [2, -33], [37, -39], [37, 6], [20, 30], [0, 43], [-22, 29], [-38, 4]], 'currentColor') + '</svg>';
const wedge = '<svg class="wedge" viewBox="-116 -84 242 182" aria-hidden="true">' + poly([[-112, 22], [60, -78], [118, -52], [122, 2], [118, 78], [-106, 92]], 'currentColor') + '<g fill="#191613"><circle cx="-40" cy="60" r="16"/><circle cx="40" cy="48" r="20"/><circle cx="44" cy="-28" r="13"/><path d="M-112 26L122 4L122 -4L-112 17Z"/></g></svg>';
const nd = d => (d[0] ? (d[0] > 1 ? d[0] : '') + 'D' + d[1] : '–'), art = k => '/art/' + (gang ? 'c/' : '') + (RAT[k] || MYST[k]).art + '.webp';
const cheese = n => n + ' cheese', andList = a => (a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1]);

function bigCard(k) {
  const r = RAT[k], dice = d => (d[0] ? small(d[1]).repeat(d[0]) : '–');
  if (!r) return '<div class="card c-Mystery"><img src="' + art(k) + '" alt=""><h3 class="' + (k.length > 12 ? 'lg' : '') + '">' + k + '</h3><p>' + MYST[k].text + '</p><div class="ft">' + 'Mystery · play on your turn</div></div>';
  if (gang) return '<div class="card gang ' + cClass(r.clan) + (r.trap ? ' trap' : '') + '"><img src="' + art(k) + '" alt=""><div class="bar a" aria-label="Attack dice ' + nd(r.atk) + '">' + claw + dice(r.atk) + '</div><div class="bar d" aria-label="Defence dice ' + nd(r.def) + '">' + dice(r.def) + shield + '</div><h3 class="' + (k.length > 12 ? 'lg' : '') + '">' + k + '</h3><p class="' + (n => (n > 150 ? 'xs' : n > 118 ? 'sm' : ''))(cText(k).replace(/<[^>]+>/g, '').length) + '">' + cText(k) + '</p><div class="ft">' + clanIcon(r.clan) + r.clan + '</div></div>';
  return '<div class="card c-' + r.clan.split(' ')[0] + (r.trap ? ' trap' : '') + '"><img src="' + art(k) + '" alt=""><div class="bar a" aria-label="Attack dice ' + nd(r.atk) + '">' + claw + dice(r.atk) + '</div><div class="bar d" aria-label="Defence dice ' + nd(r.def) + '">' + dice(r.def) + shield + '</div><h3 class="' + (k.length > 12 ? 'lg' : '') + '">' + k + '</h3><p>' + (r.when ? '<i>' + r.when + '</i> ' : '') + r.text + '</p><div class="ft">' + r.clan + ' · ' + r.job + '</div></div>';
}
function tile(c, act, o) {               // o: on (true, or its place in the line), no, tag, out
  o = o || {}; const attr = (act ? ' data-act="' + act + '" data-id="' + c.id + '"' + (c.k ? ' data-k="' + c.k + '"' : '') : ' disabled') + (o.on ? ' aria-pressed="true" data-n="' + (o.on === true ? '✓' : o.on) + '"' : ''), cls = (o.on ? ' on' : '') + (o.no ? ' no' : '') + (o.out ? ' out' : '');
  if (!c.k) return '<button class="tile back' + cls + '"' + attr + ' aria-label="Hidden rat"><img src="/art/back.webp" alt=""></button>';
  const r = RAT[c.k], tag = o.tag ? '<span class="tag">' + o.tag + '</span>' : '';
  if (!r) return '<button class="tile ' + 'mys' + cls + '"' + attr + ' aria-label="' + c.k + '"><img src="' + art(c.k) + '" alt="">' + tag + '<span class="nm">' + c.k + '</span></button>';
  return '<button class="tile' + (r.trap ? ' trap' : '') + cls + '"' + attr + ' aria-label="' + c.k + (gang ? ', ' + r.clan : '') + ', attack ' + nd(r.atk) + ', defence ' + nd(r.def) + '"><img src="' + art(c.k) + '" alt="">' + (gang ? '<span class="cl ' + cClass(r.clan) + '">' + clanIcon(r.clan) + '</span>' : '') + tag + '<span class="nm">' + c.k + '</span><span class="st"><span>' + claw + nd(r.atk) + '</span><span>' + nd(r.def) + shield + '</span></span></button>';
}
const btn = (act, text, cls, extra) => '<button class="btn ' + (cls || '') + '" data-act="' + act + '" ' + (extra || '') + '>' + text + '</button>';
const words = k => { const r = RAT[k]; return gang ? cWords(k) : r ? '<b>' + k + '.</b> ' + (r.when ? r.when + ' ' : '') + r.text + ' <span style="white-space:nowrap">(' + r.clan + ', ' + r.job + ')</span>' : '<b>' + k + '.</b> ' + MYST[k].text; };
function put(id, html, show) { const e = $(id); if (show === false) { if (!e.hidden) { e.hidden = true; e._h = ''; e.innerHTML = ''; } return; } if (e._h !== html) { const f = document.activeElement, key = f && e.contains(f) && f.dataset ? [f.dataset.act, f.dataset.id] : null, keep = [...e.querySelectorAll('[data-keep]')].map(x => [x.dataset.keep, x.scrollLeft, x.scrollTop]); e._h = html; e.innerHTML = html; for (const [k, l, t] of keep) { const x = e.querySelector('[data-keep="' + k + '"]'); if (x) { x.scrollLeft = l; x.scrollTop = t; } } if (key && key[0]) { const x = [...e.querySelectorAll('[data-act="' + key[0] + '"]')].find(y => !key[1] || y.dataset.id === key[1]); if (x) x.focus({ preventScroll: true }); } } e.hidden = false; }
let toastT; function toast(m) { const t = $('toast'); t.textContent = m; t.hidden = false; clearTimeout(toastT); toastT = setTimeout(() => { t.hidden = true; }, 3200 + 45 * Math.max(0, m.length - 50)); }

// ---------- home and lobby ----------
function home() {
  const n = ui.name0 != null ? ui.name0 : (ui.name0 = mem.get('ge_name') || ''), join = linkCode && !ui.nolink;
  put('app', '<main class="home"><div class="hero"><img src="/art/' + (join ? 'cheese' : 'big-unit') + '.webp" alt=""><h1>Grab ’Em by<br>the Whisker</h1>' + fsBtn() + '</div><div class="in"><p class="dim">Build a rat army, roll dice, steal cheese.</p><label class="field">Your name<input id="name" maxlength="12" autocomplete="nickname" value="' + n.replace(/"/g, '') + '"></label>' +
    (join ? btn('join', 'Join table ' + linkCode, 'go', 'data-code="' + linkCode + '"') + '<button class="link" data-act="nolink">Start something else instead</button>' :
      modePick(pickMode, 'pickmode') + btn('create', 'Start a table with friends', 'go') + btn('solo', 'Play against the computer') + '<div class="row"><label class="field">Table code<input id="code" maxlength="4" autocapitalize="characters" autocomplete="off" spellcheck="false"></label>' + btn('join', 'Join', 'low') + '</div>' + btn('screen', 'Use this as the shared screen', 'low')) +
    '<button class="link" data-act="tut">How to play</button></div></main>');
}
function lobby() {
  const full = room.players.length >= room.max, few = room.players.length < room.min, host = room.host === room.you;
  put('app', '<main class="home"><div class="in" style="padding-top:max(26px,env(safe-area-inset-top))"><div class="lobh"><p>Your table code</p>' + fsBtn() + '</div><div class="code">' + room.code + '</div><div class="btns">' + btn('share', 'Send the link', 'go') + '</div>' + modePick(room.mode, 'roommode') + '' + (room.mode === 'clans' ? '<p class="sharep">' + (room.screens ? '<b>Shared screen connected.</b>' : '<b>Shared screen (optional).</b> On a TV, tablet or laptop everyone can see, open ' + location.host + '/tv and type ' + room.code + '.') + '</p>' : '') + '<h2 style="font-size:26px;margin-top:10px">At the table</h2><ul class="seats">' +
    room.players.map(p => '<li><span>' + p.name + (p.id === room.you ? ' (you)' : '') + (p.bot ? ' <span class="dim small">computer</span>' : p.online ? '' : ' <span class="dim small">offline</span>') + '</span>' + (p.bot ? '<button class="link" data-act="removeBot" data-id="' + p.id + '">Remove</button>' : '') + '</li>').join('') + '</ul>' +
    (full ? '' : btn('addBot', 'Add a computer player', 'low')) + btn('start', few ? 'Needs ' + room.min + ' players' : 'Start the game', 'go', few ? 'disabled' : '') + (host || few ? '' : '<p class="dim small">Anyone at the table can start.</p>') +
    '<p class="dim small">Best with 4 or 5 players. Games are saved for playtesting: the moves, the timings and the name you type.</p><div style="display:flex;justify-content:space-between"><button class="link" data-act="tut">How to play</button><button class="link" data-act="leave">Leave</button></div></div></main>');
}

// ---------- the table ----------
const P = id => st.players.find(p => p.id === id), me = () => P(st.you), nm = id => (id === st.you ? 'you' : P(id).name), Nm = id => (id === st.you ? 'You' : P(id).name);
const myTurn = () => st.ask && st.ask.type === 'turn';
const badTrap = L => L.length && RAT[(me().army.find(c => c.id === L[0]) || {}).k || 'Digger'].trap;        // a trap in first place does nothing
const place = id => ui.sel.indexOf(id) + 1 || false;                  // 1 fights first
function targetBlock(q) { if (gang) return st.ask.menu.targets[q.id]; const m = st.ask.menu, team = ui.sel.map(i => me().army.find(c => c.id === i)); if (m.targets[q.id]) return m.targets[q.id]; if (team.length > 2 && q.army.some(c => c.k === 'Doorman')) return 'Doorman: two rats at most'; if (team.some(c => c.k === 'Kingslayer') && q.cheese < m.richest) return 'Kingslayer needs the leader'; return null; }

function rivalRow(p) {
  const atk = ui.mode === 'attack' && myTurn(), block = atk && targetBlock(p), can = atk && !block && (gang || ui.sel.length);
  return '<div class="rival' + (st.turn === p.id ? ' now' : '') + (can ? ' can' : '') + (ui.target === p.id && atk ? ' on' : '') + (atk && block ? ' cant' : '') + '"' + (can ? ' data-act="target" data-id="' + p.id + '" role="button" tabindex="0"' : '') + '><div class="who"><span class="n">' + p.name + '</span><span class="ch" aria-label="' + cheese(p.cheese) + '">' + wedge + p.cheese + '</span><span class="h">' + (atk && block ? block : p.hand + ' in hand') + '</span>' + tags(p) + (p.online ? '' : '<button class="link small" data-act="botify" data-id="' + p.id + '">Offline: let the computer play</button>') + '</div><div class="army">' + p.army.map(c => tile(c, atk ? null : 'read')).join('').replace(/ disabled/g, atk ? ' tabindex="-1" style="pointer-events:none"' : '') + '</div></div>';
}
const tags = p => (gang && p.free && p.id === st.you ? '<span class="tagr">Next rat free</span>' : '') + (p.grudge ? '<span class="tagr">+' + (p.grudge > 1 ? p.grudge : '') + 'D6 defending</span>' : '') + (p.siesta ? '<span class="tagr z">Siesta</span>' : '');
function meUI(atk) {
  const m = me(), army = m.army.map(c => { const cant = atk && !RAT[c.k].atk[0]; return tile(c, cant ? null : atk ? 'sel' : 'read', { on: atk && place(c.id), no: cant }); }).join('');
  return '<section class="me"><div class="mehead"><span class="n">' + m.name + '</span><span class="ch" aria-label="' + cheese(m.cheese) + '">' + wedge + m.cheese + '</span>' + tags(m) + (m.army.length > 5 ? '<span class="dim small" style="margin-left:auto">' + m.army.length + ' rats</span>' : '') + '</div><div class="meg"><div style="min-width:0"><div class="army' + (m.army.length > 5 ? ' lots' : '') + '" data-keep="army">' + (army || '<p class="dim">No rats in your army</p>') + '</div></div><div><div class="lbl"><span>Your hand</span><span>' + st.hand.length + (st.hand.length === 1 ? ' card' : ' cards') + (gang ? ', ' + st.pile.length + ' in your pile, ' + st.lost.length + ' beaten' : '') + '</span></div><div class="hand" data-keep="hand">' + st.hand.map(c => tile(c, 'hand', { tag: c.isNew ? 'New' : '', no: atk })).join('') + '</div></div></div></section>';
}
function table() {
  const m = me(), i = st.players.indexOf(m), rivals = st.players.map((_, k) => st.players[(i + k) % st.players.length]).slice(1), atk = ui.mode === 'attack' && myTurn() && !gang, last = feed.length ? feed[feed.length - 1].text : '';
  put('app', '<div class="table"><header class="topbar">' + (gang ? cTop() : '<b>First to ' + st.goal + ' cheese</b>' + (st.mods.length ? '<span class="tagr z">' + st.mods.join(', ') + '</span>' : '') + '<span class="dim small">Deck ' + st.deck + '</span>') + '' + fsBtn() + '<button class="link" data-act="menu">Menu</button></header><div class="clock"><i></i></div><div class="mid" data-keep="mid"><div class="rivals r' + rivals.length + '">' + rivals.map(rivalRow).join('') + '</div></div>' +
    '<button class="news" data-act="log" aria-label="Open the game log"><span>' + last + '</span><u>Log</u></button>' + meUI(atk) + actions() + '</div>');
}
function actions() {
  if (!myTurn()) { const w = st.waiting.filter(x => x !== st.you).map(x => P(x).name); return '<div class="act wait"><p>' + (st.phase === 'setup' ? 'Waiting for ' + andList(w) + ' to choose rats.' : gang && !st.turn ? 'One moment.' : st.turn === st.you ? 'Your turn. One moment.' : P(st.turn).name + '’s turn.') + '</p>' + (st.change ? '<div class="btns">' + btn('change', 'Change my rats', 'low') + '</div>' : '') + '</div>'; }
  if (gang) return cActions();
  const m = st.ask.menu, extra = m.special ? ' You can also play one Mystery card.' : '';
  if (ui.mode === 'attack') return '<div class="act"><p>' + (!ui.sel.length ? 'Tap up to three of your rats, in the order they will fight.' : !ui.target ? (ui.sel.length === 1 ? 'Add more rats, or tap' : 'Number 1 fights first. Now tap') + ' a player to attack.' : 'Nobody sees who is coming, or how many.') + (badTrap(ui.sel) ? ' A trap does nothing in first place.' : '') + '</p><div class="btns">' + btn('cancel', 'Back', 'low') + btn('attack', ui.target ? 'Attack ' + P(ui.target).name : 'Attack', 'go', ui.sel.length && ui.target ? '' : 'disabled') + '</div></div>';
  const go = '<div class="btns">' + (m.undo ? btn('undo', 'Undo', 'undo', 'aria-label="Undo ' + m.undo + '"') : '') + btn('draw', 'Draw a card', 'low') + btn('mode', 'Attack', m.rats ? 'low' : 'go', m.attack ? '' : 'disabled') + '</div>';
  if (m.rats) return '<div class="act"><p>Your turn. Tap ' + (m.rats > 1 ? 'a rat in your hand to play it. You can play ' + m.rats + '.' : 'a rat in your hand to play it.') + extra + '</p>' + go + '</div>';
  if (!m.attacks) return '<div class="act"><p>' + (m.attack ? 'Attack, or draw a card and end your turn.' : 'You have nobody to attack or no rat that can. Draw a card to end your turn.') + extra + '</p>' + go + '</div>';
  return '<div class="act"><p>You may attack again, or stop.</p><div class="btns">' + btn('stop', 'Stop', 'low') + btn('mode', 'Attack again', 'go') + '</div></div>';
}

// ---------- questions ----------
function placeUI(a) {
  const R = st.hand.filter(c => RAT[c.k]), left = a.n - ui.sel.length;
  return '<h2>' + a.title + '</h2>' + (gang ? '<p>' + cPlaceNote(a) + '</p>' : '<p>' + (a.why === 'setup' ? (a.n > 3 ? 'You play last, so you start with one rat more. ' : '') + 'You keep the other cards in your hand. “When played” abilities don’t work yet.' : (a.why === 'burrow' ? 'It joins you at once. ' : 'Your army must never be empty. ') + '“When played” abilities don’t work here.') + '</p>') + '<div class="opts" data-keep="o">' + R.map(c => { const on = ui.sel.includes(c.id); return tile(c, 'sel', { on, no: !on && !left }); }).join('') + '</div><div class="txt">' + (ui.text ? words(ui.text) : 'Tap a rat to read it and choose it.') + '</div><div class="btns">' + btn('place', left ? 'Choose ' + left + ' more' : 'Ready', 'go', left ? 'disabled' : '') + '</div>';
}
function askUI(a) {
  if (a.type === 'place') return placeUI(a);
  const head = '<h2>' + a.title + '</h2>' + (a.note ? '<p>' + a.note + '</p>' : '');
  if (a.type === 'yesno') return head + '<div class="btns">' + btn('no', a.no, 'low') + btn('yes', a.yes, 'go') + '</div>';
  if (a.type === 'number') {
    if (a.hi - a.lo < 12) return head + '<div class="nums">' + Array.from({ length: a.hi - a.lo + 1 }, (_, i) => '<button data-act="num" data-id="' + (a.lo + i) + '" class="' + (ui.num === a.lo + i ? 'on' : '') + '">' + (a.lo + i) + '</button>').join('') + '</div><div class="btns">' + btn('number', ui.num == null ? 'Pick a number' : 'Call ' + ui.num, 'go', ui.num == null ? 'disabled' : '') + '</div>';
    if (ui.num == null) { const d = st.fight && st.fight.sides[0].dice || []; ui.num = Math.max(a.lo, Math.min(a.hi, Math.round(d.reduce((x, y) => x + (y.f + 1) / 2, 0)))); }
    return head + '<div class="guess"><button data-act="less" aria-label="One less">−</button><output id="gv">' + ui.num + '</output><button data-act="more" aria-label="One more">+</button><input type="range" id="gr" aria-label="Your guess" min="' + a.lo + '" max="' + a.hi + '" value="' + ui.num + '"></div><div class="btns">' + btn('number', 'Guess ' + ui.num, 'go') + '</div>';
  }
  if (a.type === 'choose') {
    const n = ui.sel.length, sel = id => ({ on: ui.sel.includes(id) }); let body;
    if (a.kind === 'player') body = '<div class="plist">' + a.opts.map(o => '<button data-act="sel" data-id="' + o.id + '" class="' + (ui.sel.includes(o.id) ? 'on' : '') + '"><span>' + Nm(o.id) + '</span><span>' + cheese(P(o.id).cheese) + '</span></button>').join('') + '</div>';
    else if (a.kind === 'die') body = '<div class="opts">' + a.opts.map(o => '<button data-act="sel" data-id="' + o.id + '" aria-pressed="' + ui.sel.includes(o.id) + '" style="' + (ui.sel.includes(o.id) ? 'outline:4px solid var(--red);outline-offset:2px' : '') + '">' + die(o.f, o.v) + '</button>').join('') + '</div>';
    else if (gang) body = (a.extra && a.extra.length ? '<p class="small">' + a.extraName + ': ' + a.extra.map(x => x.k).join(', ') + '.</p>' : '') + '<div class="rows pick" data-keep="o">' + a.opts.map(o => row(o, 'sel', Object.assign(sel(o.id), { tag: o.of || '' }))).join('') + '</div>';
    else body = (a.extra && a.extra.length ? '<p class="small">' + a.extraName + ': ' + a.extra.map(x => x.k).join(', ') + '.</p>' : '') + '<div class="opts' + (a.opts.length > 8 ? ' many' : '') + '" data-keep="o">' + a.opts.map(o => tile(o, 'sel', Object.assign(sel(o.id), { tag: o.of || '' }))).join('') + '</div>' + (a.opts.length ? '<div class="txt">' + (ui.text ? words(ui.text) : 'Tap a card to read it and choose it.') + '</div>' : '');
    return head + body + '<div class="btns">' + (a.skip ? btn('skip', a.skip, a.opts.length ? 'low' : 'go') : '') + (a.opts.length ? btn('choose', 'Choose', 'go', n < Math.max(1, a.min) ? 'disabled' : '') : '') + '</div>';
  }
  return '';
}

// ---------- a fight ----------
const rolls = {};                       // when each die stops tumbling
function dieBox(key, d) {
  if (d.v != null && !(key in rolls)) rolls[key] = calm ? 0 : Date.now() + 750; const busy = d.v != null && Date.now() < rolls[key];
  return '<div class="dwrap' + (busy ? ' rolling" data-f="' + d.f : d.hit ? ' hit' : '') + '">' + die(d.f, d.v == null ? null : busy ? 1 : d.v) + (!busy && d.was && d.was.length ? '<span class="cg">' + d.was[d.was.length - 1] + '</span>' : '') + '</div>';
}
function sideUI(f, z) {
  const id = z ? f.def : f.att, S = f.sides && f.sides[z], won = f.shown && (z ? !f.shown.win : f.shown.win), head = '<div class="sh"><b>' + Nm(id) + '</b><span>' + (z ? 'defending' : 'attacking') + '</span></div>', box = (a, b, c, d) => '<section class="side' + (won ? ' win' : '') + '">' + head + '<div class="front">' + a + '</div><div class="dz">' + b + '</div><div class="queue">' + c + '</div>' + d + '</section>';
  if (!S) {
    if (!z) return f.team ? box(tile(f.team[0], 'read'), '', f.team.slice(1).map(c => tile(c, 'read')).join(''), '') : box(tile({ id: 'x' }, null), '<span class="dim">Could be one rat, two or three.</span>', '', '');
    return box('', '<span class="dim">' + (f.result ? (f.result.chose ? (gang ? 'Gave up' : 'Gave up a cheese') : 'Nobody to defend') : f.stage === 'light' ? 'Lined up' : 'Choosing in secret…') + '</span>', '', '');
  }
  const rd = c => (c.k ? 'read' : null), dice = S.dice ? S.dice.map(d => dieBox(f.n + ':' + f.duel + '.' + (f.tries || 0) + ':' + z + ':' + d.id, d)).join('') : '';
  const tot = '<div class="tot">' + (S.total != null ? '<strong>' + S.total + '</strong><span>' + ['dice ' + S.sum].concat(S.parts.map(p => (p.n > 0 ? '+' : '−') + Math.abs(p.n) + ' ' + p.t)).concat(S.mult).join(', ') + '</span>' : '') + '</div>' + (gang && S.front && S.front.k ? '<p class="fab ' + cClass(RAT[S.front.k].clan) + '">' + cRowText(S.front.k) + '</p>' : gang && S.front ? '<p class="fab">Still secret. It is turned over when the duel starts.</p>' : '');
  return box(S.front ? tile(S.front, rd(S.front), { out: S.front.out }) : '', dice, S.wait.map(c => tile(c, rd(c))).join('') + S.gone.map(c => tile(c, rd(c), { out: true })).join(''), tot);
}
function fightUI() {
  const f = st.fight, a = st.ask, r = f.result; let mid = '', foot; const notes = f.notes.slice(r ? -1 : -2);
  if (r) {
    const A = Nm(f.att), D = Nm(f.def), s = f.att === st.you ? '' : 's';
    mid = r.gave ? A + ' take' + s + ' 1 cheese' : r.won ? A + ' win' + s + ' and steal' + s + ' ' + cheese(r.n) : r.fled ? A + ' go' + (s ? 'es' : '') + ' home' : D + (f.def === st.you ? ' hold!' : ' holds!'); if (r.back) mid += ', ' + D + ' take' + (f.def === st.you ? '' : 's') + ' ' + cheese(r.back);
    mid = '<span class="big' + (r.won || r.gave ? '' : ' n') + '">' + mid + '</span>' + (r.why && r.why.length ? '<span>' + r.why.join(', ') + '</span>' : '');
  } else if (f.shown) { const w = f.sides[f.shown.win ? 0 : 1].front, tie = f.shown.a === f.shown.b; mid = '<span class="big n">' + (w ? w.k : '') + ' wins' + (tie ? ': ties go to the defender' : '') + '</span>'; }
  else if (f.count && f.duel < 2 && f.stage === 'lines') mid = '<span class="big n">' + f.count[0] + ' against ' + f.count[1] + '</span>';
  if (a && a.type === 'defend') {
    const n = ui.sel.length; foot = '<div class="fa"><h2>Defend, or give up a cheese?</h2><p class="small">' + (a.raid ? 'Night Raid: send one rat.' : a.max > 1 ? 'Send up to three rats, in the order they will fight.' : 'Send your rat.') + (a.light ? ' Searchlight: they will see your line and can change theirs.' : '') + (badTrap(ui.sel) ? ' <b>A trap does nothing in first place.</b>' : ' If you lose, they steal 1 or 2 cheese. Giving up costs 1, but no rats.') + '</p><div class="opts" data-keep="o" style="--t:72px;gap:7px">' + me().army.map(c => tile(c, a.able.includes(c.id) ? 'sel' : null, { on: place(c.id), no: !a.able.includes(c.id) })).join('') + '</div>' + (ui.text ? '<div class="txt">' + words(ui.text) + '</div>' : '') + '<div class="btns">' + btn('giveup', 'Give up 1 cheese', 'low') + btn('defend', n ? 'Defend with ' + n : 'Choose a rat', 'go', n ? '' : 'disabled') + '</div></div>';
  } else if (a && a.type === 'lineup') {
    const n = ui.sel.length; foot = '<div class="fa"><h2>Searchlight: this is their line</h2><div class="opts" style="--t:62px;gap:7px">' + a.guard.map((c, i) => tile(c, 'read', { on: i + 1 })).join('') + '</div><p class="small">Keep your line or change it.' + (badTrap(ui.sel) ? ' <b>A trap does nothing in first place.</b>' : '') + '</p><div class="opts" data-keep="o" style="--t:72px;gap:7px">' + me().army.map(c => tile(c, a.able.includes(c.id) ? 'sel' : null, { on: place(c.id), no: !a.able.includes(c.id) })).join('') + '</div>' + (ui.text ? '<div class="txt">' + words(ui.text) + '</div>' : '') + '<div class="btns">' + btn('choose', n ? 'Attack with ' + n : 'Choose a rat', 'go', n ? '' : 'disabled') + '</div></div>';
  } else if (a && a.type === 'takeback') foot = '<div class="fa"><p>Waiting for ' + P(f.def).name + ' to choose.</p><div class="btns">' + btn('yes', 'Undo the attack', 'low') + '</div></div>';
  else if (a && a.type === 'roll') foot = '<div class="fa"><div class="btns">' + btn('roll', 'Roll your dice', 'go rollbtn') + '</div></div>';
  else if (a) foot = '<div class="fa">' + askUI(a) + '</div>';
  else { const w = st.waiting.map(x => P(x).name); foot = '<div class="fa wait"><p>' + (w.length ? 'Waiting for ' + andList(w) : '&nbsp;') + '</p></div>'; }
  return '<div class="inn"><div class="clock"><i></i></div><h2>' + (f.att === st.you ? 'You attack ' + P(f.def).name : P(f.att).name + ' attacks ' + nm(f.def)) + '</h2><div class="ring">' + sideUI(f, 0) + '<div class="notes" aria-live="polite">' + mid + notes.map(x => '<span>' + x + '</span>').join('') + '</div>' + sideUI(f, 1) + '</div></div>' + foot;
}
function showUI() {
  if (gang) return cShow();
  const s = st.show; let h = '<h2>' + (s.by === st.you ? 'You play' : P(s.by).name + ' plays') + '</h2>' + bigCard(s.k);
  if (s.dice) h += '<div style="display:flex;gap:8px">' + s.dice.map((d, i) => dieBox('s' + s.n + ':' + i, d)).join('') + '</div>';
  if (s.rows) h += '<div style="display:grid;gap:6px;width:min(420px,100%)">' + s.rows.map(w => '<div style="display:flex;align-items:center;gap:10px;background:var(--row);padding:5px 12px;min-height:56px;text-align:left"><b style="flex:1">' + Nm(w.id) + '<br><span class="dim small">' + w.k + '</span></b>' + w.dice.map((d, i) => dieBox('s' + s.n + w.id + w.roll + i, d)).join('') + '</div>').join('') + '</div>';
  return h + s.lines.map(x => '<p class="ln">' + x + '</p>').join('') + (st.change ? '<div class="btns" style="max-width:300px">' + btn('change', 'Change my choice', 'low') + '</div>' : '');
}

// ---------- card details, menu, log ----------
function detailUI() {
  if (ui.log) return '<h2 style="align-self:flex-start">What happened</h2><div class="log" id="log" style="width:100%">' + feed.map(f => '<div class="' + f.kind + '">' + f.text + '</div>').join('') + '</div><div class="btns">' + btn('close', 'Close') + '</div>';
  if (gang) return cDetail();
  if (ui.menu) return '<h2>Table ' + st.code + '</h2><div class="btns col" style="width:100%">' + btn('tut', 'How to play') + btn('pile', 'Look at the discard pile') + '<a class="btn" href="/log/' + st.code + '" download>Download the game so far</a>' + btn('leave', 'Leave the game', 'low') + btn('close', 'Back to the game', 'go') + '</div><p class="small">Version ' + st.version + '</p>';
  if (ui.pile) { const c = {}; for (const k of st.discard) c[k] = (c[k] || 0) + 1; return '<h2>Discard pile</h2><div class="opts many">' + (Object.keys(c).sort().map((k, i) => tile({ id: 'd' + i, k }, 'read', { tag: c[k] > 1 ? '×' + c[k] : '' })).join('') || '<p>It is empty.</p>') + '</div>' + '<div class="btns">' + btn('close', 'Close') + '</div>'; }
  const o = ui.open, k = o.k; let b = '', why = '';
  if (o.where === 'hand') {
    const c = st.hand.find(x => x.id === o.id); if (!c) return null; const m = myTurn() && st.ask.menu;
    if (RAT[k]) {
      if (!m) why = 'You can play this on your turn.'; else if (!m.rats) why = m.attacks ? 'Play rats before you attack.' : 'You have played your rat for this turn.';
      else b = '<div class="btns">' + btn('playrat', 'Play it', 'go') + '</div>';
    } else if (!m) why = 'You can play this on your turn.'; else if (!m.special) why = m.attacks ? 'Play Mystery cards before you attack.' : 'You can play one Mystery card a turn.'; else if (m.blocked[c.id]) why = m.blocked[c.id]; else b = '<div class="btns">' + btn('playcard', 'Play it now', 'go') + '</div>';
  }
  return bigCard(k) + (why ? '<p class="why">' + why + '</p>' : '') + b + '<button class="link" data-act="close">Close</button>';
}
function endUI() {
  if (gang) return cEnd();
  const L = st.players.slice().sort((a, b) => (b.id === st.winner) - (a.id === st.winner) || b.cheese - a.cheese), s = st.summary;
  put('app', '<main class="end"><h1>' + (st.winner === st.you ? 'You win!' : P(st.winner).name + ' wins!') + '</h1><table>' + L.map(p => '<tr><td>' + p.name + (p.id === st.you ? ' (you)' : '') + '</td><td>' + p.cheese + ' ' + wedge + '</td></tr>').join('') + '</table><p>' + s.minutes + ' min, ' + s.turns + ' turns and ' + s.fights + ' fights. Attackers won ' + s.won + ' of them. ' + (s.gave ? 'A cheese was given up ' + (s.gave === 1 ? 'once' : s.gave + ' times') + '.' : 'Nobody gave up a cheese.') + (s.half ? ' ' + s.half + ' was ahead half-way.' : '') + '</p><div class="btns col">' + btn('again', 'Play again', 'go') + '<a class="btn" href="/log/' + st.code + '" download>Download the playtest notes</a>' + btn('leave', 'Leave', 'low') + '</div><p class="dim small">Download the notes before you leave: they are not kept.</p></main>');
}

// ---------- tutorial ----------
const num = (k, n) => tile({ id: 'n' + n, k }, null, { on: n });
const TUT1 = [
  { h: 'Steal the cheese', v: () => '<div class="toks">' + (wedge.repeat(5) + wedge.replace('class="wedge', 'class="off wedge').repeat(4)) + '</div>', t: '<p>Everyone starts with <b>5 cheese</b>.</p><p>Send your rats to steal more, up to 3 in a turn. The first player with <b>9 wins</b>.</p>' },
  { h: 'Read a rat', v: () => bigCard('Slugger') + '<div class="call"><div>' + claw + '<span><b>Claws:</b> the dice it rolls to attack</span></div><div>' + shield + '<span><b>Shield:</b> the dice it rolls to defend</span></div></div>', t: '<p>The words are its special power. Slugger hits hardest when it goes first.</p><p>Tap any card in the game to read it.</p>' },
  { h: 'Your turn', v: () => '<ol class="steps"><li><b>Draw</b>This happens by itself. You always get a rat.</li><li><b>Play a rat</b>Two if your army has fewer than three. You can also play one Mystery card.</li><li><b>Attack</b>Or draw one more card instead.</li></ol>', t: '' },
  { h: 'Line them up', v: () => '<div class="three" style="--t:96px">' + num('Slugger', 1) + num('Digger', 2) + num('Sniper', 3) + '</div>', t: '<p>Send <b>one, two or three</b> rats, in the order you choose. The defender does the same. <b>Both choose in secret.</b></p><p>Some rats help from behind. While Sniper waits, every enemy gets −2. If it dies, that help is gone.</p>' },
  { h: 'Try a fight', v: tryFight, t: () => { const r = tut.r; return !r ? '<p>One against one. The higher total wins, and <b>ties go to the defender</b>. The loser dies. The winner stays for the next rat.</p>' : r.busy ? '<p>Rolling…</p>' : r.end ? '<p><b>' + (r.you.length ? 'You win! ' + (r.you.length > 1 ? 'Two rats still standing, so you steal 2 cheese.' : 'One rat still standing, so you steal 1 cheese. With two or more left you’d steal 2.') : 'The defender holds. You steal nothing.') + '</b></p>' : '<p><b>' + (r.win ? 'Your rat wins.' : 'Their rat wins.') + '</b> Next duel!</p><p>In the game you can <b>go home</b> after any duel. You steal nothing, but your rats are safe.</p>'; } },
  { h: 'Good to know', v: () => '<div class="three" style="--t:96px">' + num('Digger', 1) + num('Landmine', 2) + '</div>', t: '<p><b>Under attack?</b> Defend, or give up 1 cheese and keep all your rats.</p><p><b>Traps</b> (black cards) only work from behind another rat. They go off when they step up.</p><p><b>Lost rats defending?</b> Your next first defender gets an extra D6 for each, until your turn.</p><p><b>Army empty?</b> You put in three new rats straight away.</p><p><b>Changed your mind?</b> Press Undo before anybody reacts.</p>' },
];
const newTry = () => ({ n: 0, you: ['Slugger', 'Sniper'], foe: ['Big Unit', 'Spy'], v: null });
function tryFight() {
  const r = tut.r || newTry(), pair = r.pair || [r.you[0], r.foe[0]], show = r.v && !r.busy, part = z => (z ? (r.help ? '−2 Sniper' : '') : r.plus ? '+5 going first' : '');
  const box = z => { const L = z ? r.foe : r.you, rest = r.v ? (show && !(z ? r.win : !r.win) ? L.slice(1) : show ? L : L.slice(1)) : L.slice(1); return '<section class="side' + (show && (z ? !r.win : r.win) ? ' win' : '') + '"><div class="front">' + tile({ id: 't' + z, k: pair[z] }, null, { out: show && (z ? r.win : !r.win) }) + '</div><div class="dz">' + dieBox('t' + r.n + z, { f: 8, v: r.v ? r.v[z] : null }) + (show ? '<strong style="font:900 38px Lon">' + r.t[z] + '</strong><span class="small dim" style="line-height:1.1">' + part(z) + '</span>' : '') + '</div><div class="queue">' + rest.map((k, i) => tile({ id: 'w' + z + i, k }, null)).join('') + '</div></section>'; };
  return '<div class="mini">' + box(0) + box(1) + btn('tutroll', !tut.r ? 'Roll the dice' : r.end ? 'Start again' : 'Next duel', 'go', r.busy ? 'disabled' : '') + '</div>';
}
function tutRoll() {
  let r = tut.r; if (!r || r.end) r = newTry(); const d = () => 1 + Math.floor(Math.random() * 8), pair = [r.you[0], r.foe[0]], plus = pair[0] === 'Slugger', help = r.you[1] === 'Sniper', v = [d(), d()], t = [v[0] + (plus ? 5 : 0), Math.max(0, v[1] - (help ? 2 : 0))], win = t[0] > t[1];
  tut.r = { ...r, n: ++tut.n, pair, plus, help, v, t, win, busy: true }; setTimeout(() => { if (!tut || !tut.r || tut.r.n !== tut.n) return; const q = tut.r; q.busy = false; q[q.win ? 'foe' : 'you'] = q[q.win ? 'foe' : 'you'].slice(1); q.end = !q.foe.length || !q.you.length; render(); }, calm ? 50 : 850);
}
const tutList = () => (tut && tut.mode === 'clans' ? TUT2 : TUT1);
function tutUI() { const TUT = tutList(), p = TUT[tut.i], last = tut.i === TUT.length - 1; return '<div class="inn"><div class="hd"><div class="dots" aria-label="Step ' + (tut.i + 1) + ' of ' + TUT.length + '">' + TUT.map((_, i) => '<i class="' + (i <= tut.i ? 'on' : '') + '"></i>').join('') + '</div><button class="link" data-act="tutend">' + (last ? 'Close' : 'Skip') + '</button></div><h2>' + p.h + '</h2><div class="vis">' + p.v() + '</div><div class="tx">' + (typeof p.t === 'function' ? p.t() : p.t) + '</div><div class="btns">' + (tut.i ? btn('tutback', 'Back', 'low') : '') + btn(last ? 'tutend' : 'tutnext', last ? 'Got it' : 'Next', 'go') + '</div></div>'; }

// ---------- putting it on screen ----------
function render() {
  useCards(isScreen ? 'clans' : st ? st.mode : room ? room.mode : pickMode);
  if (isScreen) { tvRender(); clock(); return tumble(); }
  if (!room) { home(); for (const x of ['fight', 'show', 'ask', 'detail']) put(x, '', false); }
  else if (!st) { lobby(); for (const x of ['fight', 'show', 'ask', 'detail']) put(x, '', false); }
  else {
    const over = st.phase === 'over', a = st.ask; const own = gang && !over; if (over) endUI(); else if (own) cScreen(); else table();
    put('fight', !own && !over && st.fight ? fightUI() : '', !own && !over && !!st.fight); put('show', !over && st.show ? showUI() : '', !over && !!st.show);
    put('ask', !own && !over && a && a.type !== 'turn' && !st.fight ? askUI(a) : '', !own && !over && !!a && a.type !== 'turn' && !st.fight);
    const d = ui.open || ui.log || ui.menu || ui.pile || ui.clans || ui.betlist ? detailUI() : null; put('detail', d || '', !!d);
  }
  if (tut) useCards(tut.mode); put('tut', tut ? tutUI() : '', !!tut); useCards(st ? st.mode : room ? room.mode : pickMode); clock();
  tumble();
}
// While dice tumble only the dice are redrawn, not the whole screen: a TV's browser is slow.
function tumble() { clearTimeout(render.t); if (!Object.values(rolls).some(t => Date.now() < t)) return; const L = document.querySelectorAll('.dwrap.rolling'); for (const e of L) e.innerHTML = die(+e.dataset.f, 1 + Math.floor(Math.random() * +e.dataset.f)); const end = Math.max(...Object.values(rolls)), left = end - Date.now(); render.t = left > 100 && L.length ? setTimeout(tumble, 100) : setTimeout(render, Math.max(20, left + 10)); }
let buzzed = 0;
function clock() {
  const mine = st && st.ask, left = ends && st ? Math.max(0, ends - Date.now()) : 0, last = !!(ends && st && left < 10400 && (mine || isScreen)), n = Math.ceil(Math.max(0, left - 400) / 1000);
  for (const i of document.querySelectorAll('.clock i')) { i.style.width = ends && span ? Math.min(100, 100 * left / span) + '%' : '0'; i.parentNode.classList.toggle('hurry', last); }
  for (const e of document.querySelectorAll('.secs')) { const t = ends && st ? String(n) : ''; if (e.textContent !== t) e.textContent = t; } const w = document.querySelector('.tt,.tvw'); if (w) w.classList.toggle('hurry', last);
  if (last && mine && !isScreen && buzzed !== st.ask.id && navigator.vibrate) { buzzed = st.ask.id; try { navigator.vibrate([60, 60, 60]); } catch (e) { /* not allowed */ } }
}
setInterval(clock, 250); document.addEventListener('fullscreenchange', () => render());

// ---------- talking to the server ----------
sock.on('connect', () => { if (isScreen) return screenCode.length === 4 && sock.emit('screen', { code: screenCode }); const c = mem.get('ge_room'); if (c) sock.emit('rejoin', { code: c, token }); });
sock.on('rejoinFail', () => { mem.set('ge_room', null); room = st = null; render(); });
sock.on('screenEnd', m => { tvGone = m; room = st = null; render(); });
sock.on('room', r => { if (isScreen) { room = r; if (!r.started) { st = tvBase = tvGain = null; feed = []; } awake(); return render(); } const fresh1 = !room; room = r; joining = false; mem.set('ge_room', r.code); if (!r.started && r.mode === 'clans' && (fresh1 || !tut) && !mem.get('ge_tut2')) { tut = { i: 0, n: 0, mode: 'clans' }; mem.set('ge_tut2', '1'); } if (!r.started) { st = null; feed = []; ui = fresh(); } if (location.search) history.replaceState(null, '', '/'); render(); });
// With a shared screen, a phone waits for the fight show before it tells who won the duel.
let heldT = null, held = null; const letGo = () => { clearTimeout(heldT); heldT = null; const s = held; held = null; if (s) onState(s); };
sock.on('state', s => {
  if (held) letGo(); const f = s.fight, o = st && st.fight, id = f && f.n + ':' + f.duel + ':' + (f.tries || 0);
  if (!isScreen && !calm && s.mode === 'clans' && room && room.screens && f && f.shown && !f.result && o && !o.shown && id !== null) { held = s; heldT = setTimeout(letGo, 1450); return; } onState(s);
});
function onState(s) {
  if (s.feedAt === 0) feed = []; feed = feed.concat(s.feed); if (feed.length > 400) feed = feed.slice(-400);
  const old = st; st = s; awake(); if (isScreen) tvState(old, s); else if (s.mode === 'clans') { useCards('clans'); pickTab(old, s); } ends = s.left == null ? null : Date.now() + s.left; span = s.total;
  const id = s.ask ? s.ask.id : null; if (id !== ui.ask) { const keep = { open: ui.open, log: ui.log, menu: ui.menu, pile: ui.pile, clans: ui.clans, betlist: ui.betlist }; ui = fresh(); ui.ask = id; if (s.ask && Array.isArray(s.ask.prev)) ui.sel = s.ask.prev.slice(); Object.assign(ui, keep); if (s.ask && s.ask.type !== 'turn') { ui.open = null; ui.log = ui.menu = ui.pile = ui.clans = ui.betlist = false; } if (ui.open && ui.open.where === 'hand' && !s.hand.some(c => c.id === ui.open.id)) ui.open = null; if (s.ask && navigator.vibrate && (!old || !old.ask)) try { navigator.vibrate(room && room.screens ? [90, 60, 90] : 40); } catch (e) { /* not allowed */ } }
  if (s.phase === 'over') { ui.menu = ui.log = ui.pile = false; ui.open = null; } render(); if (isScreen) tvFx(old, s); if (s.mode === 'clans') betPop(old, s);
}
sock.on('oops', m => { joining = false; toast(m); });
sock.on('left', () => { mem.set('ge_room', null); room = st = null; feed = []; ui = fresh(); render(); });
sock.on('replaced', () => { room = st = null; sock.disconnect(); $('app').innerHTML = ''; $('app')._h = ''; put('app', '<main class="home"><div class="in" style="padding-top:60px"><h2 style="font-size:32px">You opened this game somewhere else</h2><p>Go on playing there, or reload this page to play here.</p></div></main>'); for (const x of ['fight', 'show', 'ask', 'detail']) put(x, '', false); });
sock.on('disconnect', () => { if (room) toast('Connection lost. Trying to get back in…'); });
const send = v => sock.emit('act', { ask: st.ask && st.ask.id, v });
function enter(ev, extra) { const n = $('name').value.trim(); if (!n) { toast('Type your name first.'); $('name').focus(); return; } mem.set('ge_name', n); if (joining) return; joining = true; setTimeout(() => { joining = false; }, 2500); sock.emit(ev, Object.assign({ name: n, token }, extra)); }

function toggle(id, k) {
  const a = st.ask, max = a.type === 'place' ? a.n : a.type === 'choose' ? a.max : a.type === 'defend' || a.type === 'send' || a.type === 'lineup' ? a.max : 3; if (k) ui.text = k;
  if (a.kind === 'die') id = +id;
  if (ui.sel.includes(id)) ui.sel = ui.sel.filter(x => x !== id);
  else { if (ui.sel.length >= max) { if (max === 1) ui.sel = []; else return toast(a.type === 'place' || a.type === 'choose' ? 'That’s ' + max + ' already. Tap one to take it back.' : 'Three rats at most. Tap one to take it back.'); } ui.sel.push(id); }
  if (a.type === 'turn' && ui.target && (!ui.sel.length || targetBlock(P(ui.target)))) ui.target = null;
}
const shut = () => { ui.open = null; ui.log = ui.menu = ui.pile = ui.clans = ui.betlist = false; };
const act = {
  create: () => enter('create', { mode: pickMode }), solo: () => enter('solo', { mode: pickMode }), pickmode: d => { pickMode = d.id; mem.set('ge_mode', d.id); }, roommode: d => { if (d.id !== room.mode) sock.emit('mode', { mode: d.id }); },
  buy: () => send({ do: 'buy' }), attack2: () => send({ do: 'attack', target: ui.target }), betpick: d => { ui.num = ui.num === +d.id ? null : +d.id; }, bet: () => send(ui.num), nobet: () => send(-1), clans: () => { shut(); ui.clans = true; }, betlist: () => { shut(); ui.betlist = true; },
  join: d => { const c = d.code || $('code').value.trim().toUpperCase(); if (c.length !== 4) return toast('Type the 4-letter table code.'); enter('join', { code: c }); }, nolink: () => { ui.nolink = true; ui.name0 = null; },
  addBot: () => sock.emit('addBot'), removeBot: d => sock.emit('removeBot', { id: d.id }), start: () => sock.emit('start'), again: () => sock.emit('again'), botify: d => sock.emit('botify', { id: d.id }),
  screen: () => { const c = $('code').value.trim().toUpperCase(); if (isScreen && c.length !== 4) return toast('Type the 4-letter table code.'); location.href = '/?screen=' + (c.length === 4 ? c : ''); }, fullscreen: goFull,
  tab: d => { tab = d.id; }, foe: d => { ui.foe = ui.foe === d.id ? null : d.id; }, playhand: d => { send({ do: 'rat', id: d.id }); },
  jump: d => { if (ui.mode === 'attack' && myTurn() && !targetBlock(P(d.id))) ui.target = d.id; setTimeout(() => { const e = $('riv-' + d.id); if (e) e.scrollIntoView({ block: 'start', behavior: calm ? 'auto' : 'smooth' }); }, 30); },
  leave: () => { if (st && st.phase !== 'over' && !confirm('Leave the game? A computer player will take over.')) return; sock.emit('leave'); },
  share: async () => { const url = location.origin + '/?table=' + room.code; try { if (navigator.share) await navigator.share({ title: 'Grab ’Em by the Whisker', text: 'Come and steal my cheese. Table ' + room.code, url }); else { await navigator.clipboard.writeText(url); toast('Link copied.'); } } catch (e) { if (e.name !== 'AbortError') prompt('Copy this link:', url); } },
  read: d => { if (!d.k) return; shut(); ui.open = { k: d.k, id: d.id, where: 'army' }; }, hand: d => { if (ui.mode) return; ui.open = { k: d.k, id: d.id, where: 'hand' }; }, close: shut, log: () => { shut(); ui.log = true; }, menu: () => { shut(); ui.menu = true; }, pile: () => { shut(); ui.pile = true; },
  mode: () => { shut(); tab = 'rivals'; ui.mode = 'attack'; ui.sel = []; ui.target = null; if (gang) { const T = Object.entries(st.ask.menu.targets).filter(x => !x[1]); if (T.length === 1) ui.target = T[0][0]; return; } const f = me().army.filter(c => RAT[c.k].atk[0]); if (f.length === 1) ui.sel = [f[0].id]; }, cancel: () => { if (gang) tab = 'mine'; ui.mode = null; ui.sel = []; ui.target = null; }, target: d => { ui.target = d.id; },
  sel: d => toggle(d.id, d.k), undo: () => send({ do: 'undo' }), change: () => sock.emit('change'),
  attack: () => send({ do: 'attack', target: ui.target, rats: ui.sel }), draw: () => send({ do: 'draw' }), stop: () => send({ do: 'stop' }),
  playrat: () => { send({ do: 'rat', id: ui.open.id }); shut(); }, playcard: () => { send({ do: 'card', id: ui.open.id }); shut(); },
  place: () => send(ui.sel), defend: () => send(ui.sel), giveup: () => send([]), roll: () => send(true), yes: () => send(true), no: () => send(false), choose: () => send(ui.sel), skip: () => send([]), number: () => send(ui.num),
  num: d => { ui.num = +d.id; }, less: () => { ui.num = Math.max(st.ask.lo, ui.num - 1); }, more: () => { ui.num = Math.min(st.ask.hi, ui.num + 1); },
  tut: () => { shut(); tut = { i: 0, n: 0, mode: st ? st.mode : room ? room.mode : pickMode }; }, tutnext: () => { tut.i++; }, tutback: () => { tut.i--; }, tutend: () => { mem.set(tut.mode === 'clans' ? 'ge_tut2' : 'ge_tut', '1'); tut = null; },
  tutroll: tutRoll,
};
document.addEventListener('click', e => { const b = e.target.closest('[data-act]'); if (!b || b.disabled) { if (!b && ui.open && st && !e.target.closest('.sheet')) { shut(); render(); } return; } act[b.dataset.act](b.dataset); render(); const l = $('log'); if (l && b.dataset.act === 'log') l.scrollTop = l.scrollHeight; });
document.addEventListener('keydown', e => { if (e.key === 'Escape' && (ui.open || ui.log || ui.menu || ui.pile || ui.clans || ui.betlist)) { shut(); render(); } if (e.key === 'Escape' && tut) { act.tutend(); render(); } if (e.target.matches && e.target.matches('.rival.can') && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); act.target(e.target.dataset); render(); } if (e.key === 'Enter' && e.target.id === 'code') { isScreen ? act.screen() : act.join({}); } });
document.addEventListener('input', e => { if (e.target.id === 'name') mem.set('ge_name', e.target.value.trim() || null); if (e.target.id === 'gr') { ui.num = +e.target.value; $('gv').textContent = ui.num; const b = document.querySelector('[data-act="number"]'); if (b) b.textContent = 'Guess ' + ui.num; } });
let x0 = null; $('tut').addEventListener('touchstart', e => { x0 = e.touches[0].clientX; }, { passive: true }); $('tut').addEventListener('touchend', e => { if (x0 == null || !tut) return; const d = e.changedTouches[0].clientX - x0; x0 = null; if (Math.abs(d) < 60) return; if (d < 0 && tut.i < tutList().length - 1) tut.i++; else if (d > 0 && tut.i) tut.i--; else return; render(); });
if (!mem.get(pickMode === 'clans' ? 'ge_tut2' : 'ge_tut') && !mem.get('ge_room')) tut = { i: 0, n: 0, mode: pickMode };
render();
