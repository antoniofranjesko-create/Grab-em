// GRAB 'EM BY THE WHISKER: the screens. The server decides everything; this file shows it and sends taps back.
'use strict';
const { rats: RAT, mystery: MYST } = window.CARDS, $ = id => document.getElementById(id), calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const mem = { get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }, set(k, v) { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, v); } catch (e) { /* private browsing */ } } };
let token = mem.get('ge_token'); if (!token) { token = Array.from(crypto.getRandomValues(new Uint8Array(16)), b => b.toString(16).padStart(2, '0')).join(''); mem.set('ge_token', token); }
const linkCode = (new URLSearchParams(location.search).get('table') || '').toUpperCase().replace(/[^A-Z]/g, '').slice(0, 4);
const sock = io();
let room = null, st = null, feed = [], ends = null, span = null, ui = {}, tut = null, joining = false;
const fresh = () => ({ sel: [], faces: {}, mode: null, target: null, open: null, num: null, text: null, replace: null, log: false, menu: ui.menu || false, ask: null });
ui = fresh();

// ---------- drawing ----------
const poly = (p, c) => '<path d="M' + p.map(q => q.join(' ')).join('L') + 'Z" fill="' + c + '"/>';
const SHAPE = { 6: [[-40, -37], [38, -41], [41, 38], [-37, 41]], 8: [[2, -52], [50, 2], [-1, 51], [-51, -3]], 12: [[1, -51], [50, -13], [30, 45], [-32, 43], [-49, -16]] };
function die(f, v, label) { const t = v == null ? 'D' + f : v; return '<svg class="die" viewBox="-60 -60 120 120" role="img" aria-label="D' + f + (v == null ? '' : ' shows ' + v) + '">' + poly(SHAPE[f].map(q => q.map(x => x * 1.16)), '#191613') + poly(SHAPE[f], '#f2e8d3') + '<text x="0" y="' + (v == null ? 13 : f === 12 ? 21 : 18) + '" text-anchor="middle" font-family="Lon" font-weight="900" font-size="' + (v == null ? (f === 12 ? 33 : 36) : 54) + '" fill="#191613">' + (label || t) + '</text></svg>'; }
const small = f => '<svg class="die" viewBox="-58 -58 116 116">' + poly(SHAPE[f], '#f2e8d3') + '<text x="0" y="' + (f === 12 ? 20 : 17) + '" text-anchor="middle" font-family="Lon" font-weight="900" font-size="' + (f === 6 ? 54 : 48) + '" fill="#191613">' + f + '</text></svg>';
const claw = '<svg viewBox="-50 -50 100 100" aria-hidden="true">' + [-24, 4, 32].map(x => poly([[x - 9, -40], [x + 10, -42], [x + 2, 0], [x - 14, 42], [x - 8, 0]], 'currentColor')).join('') + '</svg>';
const shield = '<svg viewBox="-50 -50 100 100" aria-hidden="true">' + poly([[-36, -38], [2, -33], [37, -39], [37, 6], [20, 30], [0, 43], [-22, 29], [-38, 4]], 'currentColor') + '</svg>';
const wedge = '<svg class="wedge" viewBox="-116 -84 242 182" aria-hidden="true">' + poly([[-112, 22], [60, -78], [118, -52], [122, 2], [118, 78], [-106, 92]], 'currentColor') + '<g fill="#191613"><circle cx="-40" cy="60" r="16"/><circle cx="40" cy="48" r="20"/><circle cx="44" cy="-28" r="13"/><path d="M-112 26L122 4L122 -4L-112 17Z"/></g></svg>';
const nd = d => (d[0] ? (d[0] > 1 ? d[0] : '') + 'D' + d[1] : '–'), art = k => '/art/' + (RAT[k] || MYST[k]).art + '.webp';
const cheese = n => n + ' cheese', andList = a => (a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1]);

function bigCard(k) {
  const r = RAT[k], dice = d => (d[0] ? small(d[1]).repeat(d[0]) : '–');
  if (!r) return '<div class="card c-Mystery"><img src="' + art(k) + '" alt=""><h3 class="' + (k.length > 12 ? 'lg' : '') + '">' + k + '</h3><p>' + MYST[k].text + '</p><div class="ft">' + (k === 'Cheese' ? 'Cheese' : 'Mystery') + ' · play on your turn</div></div>';
  return '<div class="card c-' + r.clan.split(' ')[0] + (r.trap ? ' trap' : '') + '"><img src="' + art(k) + '" alt=""><div class="bar a" aria-label="Attack dice ' + nd(r.atk) + '">' + claw + dice(r.atk) + '</div><div class="bar d" aria-label="Defence dice ' + nd(r.def) + '">' + dice(r.def) + shield + '</div><h3 class="' + (k.length > 12 ? 'lg' : '') + '">' + k + '</h3><p>' + (r.when ? '<i>' + r.when + '</i> ' : '') + r.text + '</p><div class="ft">' + r.clan + ' · ' + r.job + '</div></div>';
}
function tile(c, act, o) {               // o: on, no, tag, out
  o = o || {}; const attr = (act ? ' data-act="' + act + '" data-id="' + c.id + '"' + (c.k ? ' data-k="' + c.k + '"' : '') : ' disabled') + (o.on ? ' aria-pressed="true"' : ''), cls = (o.on ? ' on' : '') + (o.no ? ' no' : '') + (o.out ? ' out' : '');
  if (!c.k) return '<button class="tile back' + cls + '"' + attr + ' aria-label="Face-down rat"><img src="/art/back.webp" alt=""></button>';
  const r = RAT[c.k], tag = o.tag ? '<span class="tag">' + o.tag + '</span>' : '';
  if (!r) return '<button class="tile ' + (c.k === 'Cheese' ? 'che' : 'mys') + cls + '"' + attr + ' aria-label="' + c.k + '"><img src="' + art(c.k) + '" alt="">' + tag + '<span class="nm">' + c.k + '</span></button>';
  return '<button class="tile' + (r.trap ? ' trap' : '') + cls + '"' + attr + ' aria-label="' + c.k + ', attack ' + nd(r.atk) + ', defence ' + nd(r.def) + '"><img src="' + art(c.k) + '" alt="">' + tag + '<span class="nm">' + c.k + '</span><span class="st"><span>' + claw + nd(r.atk) + '</span><span>' + nd(r.def) + shield + '</span></span></button>';
}
const btn = (act, text, cls, extra) => '<button class="btn ' + (cls || '') + '" data-act="' + act + '" ' + (extra || '') + '>' + text + '</button>';
const words = k => { const r = RAT[k]; return r ? '<b>' + k + '.</b> ' + (r.when ? r.when + ' ' : '') + r.text + ' <span style="white-space:nowrap">(' + r.clan + ', ' + r.job + ')</span>' : '<b>' + k + '.</b> ' + MYST[k].text; };
function put(id, html, show) { const e = $(id); if (show === false) { if (!e.hidden) { e.hidden = true; e._h = ''; e.innerHTML = ''; } return; } if (e._h !== html) { const f = document.activeElement, key = f && e.contains(f) && f.dataset ? [f.dataset.act, f.dataset.id] : null, keep = [...e.querySelectorAll('[data-keep]')].map(x => [x.dataset.keep, x.scrollLeft, x.scrollTop]); e._h = html; e.innerHTML = html; for (const [k, l, t] of keep) { const x = e.querySelector('[data-keep="' + k + '"]'); if (x) { x.scrollLeft = l; x.scrollTop = t; } } if (key && key[0]) { const x = [...e.querySelectorAll('[data-act="' + key[0] + '"]')].find(y => !key[1] || y.dataset.id === key[1]); if (x) x.focus({ preventScroll: true }); } } e.hidden = false; }
let toastT; function toast(m) { const t = $('toast'); t.textContent = m; t.hidden = false; clearTimeout(toastT); toastT = setTimeout(() => { t.hidden = true; }, 3200); }

// ---------- home and lobby ----------
function home() {
  const n = ui.name0 != null ? ui.name0 : (ui.name0 = mem.get('ge_name') || ''), join = linkCode && !ui.nolink;
  put('app', '<main class="home"><div class="hero"><img src="/art/' + (join ? 'cheese' : 'big-unit') + '.webp" alt=""><h1>Grab ’Em by<br>the Whisker</h1></div><div class="in"><p class="dim">Build a rat army, roll dice, steal cheese. 3 to 6 players.</p><label class="field">Your name<input id="name" maxlength="12" autocomplete="nickname" value="' + n.replace(/"/g, '') + '"></label>' +
    (join ? btn('join', 'Join table ' + linkCode, 'go', 'data-code="' + linkCode + '"') + '<button class="link" data-act="nolink">Start something else instead</button>' :
      btn('create', 'Start a table with friends', 'go') + btn('solo', 'Play against the computer') + '<div class="row"><label class="field">Table code<input id="code" maxlength="4" autocapitalize="characters" autocomplete="off" spellcheck="false"></label>' + btn('join', 'Join', 'low') + '</div>') +
    '<button class="link" data-act="tut">How to play</button></div></main>');
}
function lobby() {
  const full = room.players.length >= room.max, few = room.players.length < room.min, host = room.host === room.you;
  put('app', '<main class="home"><div class="in" style="padding-top:max(26px,env(safe-area-inset-top))"><p>Your table code</p><div class="code">' + room.code + '</div><div class="btns">' + btn('share', 'Send the link', 'go') + '</div><h2 style="font-size:26px;margin-top:10px">At the table</h2><ul class="seats">' +
    room.players.map(p => '<li><span>' + p.name + (p.id === room.you ? ' (you)' : '') + (p.bot ? ' <span class="dim small">computer</span>' : p.online ? '' : ' <span class="dim small">offline</span>') + '</span>' + (p.bot ? '<button class="link" data-act="removeBot" data-id="' + p.id + '">Remove</button>' : '') + '</li>').join('') + '</ul>' +
    (full ? '' : btn('addBot', 'Add a computer player', 'low')) + btn('start', few ? 'Needs ' + room.min + ' players' : 'Start the game', 'go', few ? 'disabled' : '') + (host || few ? '' : '<p class="dim small">Anyone at the table can start.</p>') +
    '<p class="dim small">Best with 4 or 5 players. Games are saved for playtesting: the moves, the timings and the name you type.</p><div style="display:flex;justify-content:space-between"><button class="link" data-act="tut">How to play</button><button class="link" data-act="leave">Leave</button></div></div></main>');
}

// ---------- the table ----------
const P = id => st.players.find(p => p.id === id), me = () => P(st.you), nm = id => (id === st.you ? 'you' : P(id).name), Nm = id => (id === st.you ? 'You' : P(id).name);
const myTurn = () => st.ask && st.ask.type === 'turn';
const canTeam = ids => { const L = ids.map(i => me().army.find(c => c.id === i)); return L.length <= 2 || (L.length === 3 && (L.some(c => c.k === 'General') || L.every(c => c.k === 'Blind Mouse'))); };
function targetBlock(q) { const m = st.ask.menu, team = ui.sel.map(i => me().army.find(c => c.id === i)); if (m.targets[q.id]) return m.targets[q.id]; if (team.length > 1 && q.army.some(c => c.up && c.k === 'Doorman')) return 'Doorman: one rat only'; if (team.some(c => c.k === 'Kingslayer') && q.cheese < m.richest) return 'Kingslayer needs the leader'; return null; }

function rivalRow(p) {
  const atk = ui.mode === 'attack' && myTurn(), block = atk && targetBlock(p), can = atk && !block && ui.sel.length;
  return '<div class="rival' + (st.turn === p.id ? ' now' : '') + (can ? ' can' : '') + (ui.target === p.id && atk ? ' on' : '') + (atk && block ? ' cant' : '') + '"' + (can ? ' data-act="target" data-id="' + p.id + '" role="button" tabindex="0"' : '') + '><div class="who"><span class="n">' + p.name + '</span><span class="ch" aria-label="' + cheese(p.cheese) + '">' + wedge + p.cheese + '</span><span class="h">' + (atk && block ? block : p.hand + ' in hand') + '</span>' + tags(p) + (p.online ? '' : '<button class="link small" data-act="botify" data-id="' + p.id + '">Offline: let the computer play</button>') + '</div><div class="army">' + p.army.map(c => tile(c, atk ? null : 'read')).join('').replace(/ disabled/g, atk ? ' tabindex="-1" style="pointer-events:none"' : '') + '</div></div>';
}
const tags = p => (p.robbed ? '<span class="tagr">Robbed: +D6</span>' : '') + (p.siesta ? '<span class="tagr z">Siesta</span>' : '');
function table() {
  const m = me(), i = st.players.indexOf(m), rivals = st.players.map((_, k) => st.players[(i + k) % st.players.length]).slice(1), atk = ui.mode === 'attack' && myTurn(), last = feed.length ? feed[feed.length - 1].text : '';
  const army = m.army.map(c => { const cant = atk && (!c.up || !RAT[c.k].atk[0]); return tile(c, cant ? null : atk ? 'sel' : 'read', { on: atk && ui.sel.includes(c.id), no: cant, tag: c.up ? '' : 'Face down' }); }).join('');
  put('app', '<div class="table"><header class="topbar"><b>First to ' + st.goal + ' cheese</b>' + (st.stakes ? '<span class="tagr z">High Stakes</span>' : '') + '<span class="dim small">Deck ' + st.deck + '</span><button class="link" data-act="menu">Menu</button></header><div class="clock"><i></i></div><div class="mid" data-keep="mid"><div class="rivals r' + rivals.length + '">' + rivals.map(rivalRow).join('') + '</div></div>' +
    '<button class="news" data-act="log" aria-label="Open the game log"><span>' + last + '</span><u>Log</u></button><section class="me"><div class="mehead"><span class="n">' + m.name + '</span><span class="ch" aria-label="' + cheese(m.cheese) + '">' + wedge + m.cheese + '</span>' + tags(m) + '</div><div class="meg"><div><div class="army">' + (army || '<p class="dim">No rats in your army</p>') + '</div></div><div><div class="lbl"><span>Your hand</span><span>' + st.hand.length + ' cards</span></div><div class="hand" data-keep="hand">' + st.hand.map(c => tile(c, 'hand', { tag: c.isNew ? 'New' : '', no: atk })).join('') + '</div></div></div></section>' + actions() + '</div>');
}
function actions() {
  if (!myTurn()) { const w = st.waiting.filter(x => x !== st.you).map(x => P(x).name); return '<div class="act wait"><p>' + (st.phase === 'setup' ? 'Waiting for ' + andList(w) + ' to choose rats.' : st.turn === st.you ? 'Your turn. One moment.' : P(st.turn).name + '’s turn.') + '</p></div>'; }
  const m = st.ask.menu, extra = m.special ? ' You can also play one Mystery or Cheese card.' : '';
  if (ui.mode === 'attack') return '<div class="act"><p>' + (!ui.sel.length ? 'Tap one or two of your rats.' : !ui.target ? 'Now tap a player to attack.' : 'Ready?') + '</p><div class="btns">' + btn('cancel', 'Back', 'low') + btn('attack', ui.target ? 'Attack ' + P(ui.target).name : 'Attack', 'go', ui.sel.length && ui.target ? '' : 'disabled') + '</div></div>';
  if (m.rats) return '<div class="act"><p>Your turn. Tap ' + (m.rats > 1 ? m.rats + ' rats' : 'a rat') + ' in your hand to play.' + extra + '</p></div>';
  if (!m.attacks) return '<div class="act"><p>' + (m.attack ? 'Attack, or draw a card and end your turn.' : 'You have nobody to attack or no rat that can. Draw a card to end your turn.') + extra + '</p><div class="btns">' + btn('draw', 'Draw a card', 'low') + btn('mode', 'Attack', 'go', m.attack ? '' : 'disabled') + '</div></div>';
  return '<div class="act"><p>You may attack again, or stop.</p><div class="btns">' + btn('stop', 'Stop', 'low') + btn('mode', 'Attack again', 'go') + '</div></div>';
}

// ---------- questions ----------
function placeUI(a) {
  const R = st.hand.filter(c => RAT[c.k]), left = a.n - ui.sel.length;
  return '<h2>' + a.title + '</h2><p>' + (a.why === 'setup' ? 'You keep the other cards in your hand. “Played face up” abilities don’t work yet.' : 'Your army must never be empty. “Played face up” abilities don’t work here.') + ' Face-down rats hide, but can’t attack.</p><div class="opts" data-keep="o">' + R.map(c => { const on = ui.sel.includes(c.id), up = ui.faces[c.id]; return '<div class="pick">' + tile(c, 'sel', { on, no: !on && !left }) + (on ? '<button class="fl' + (up ? '' : ' dn') + '" data-act="face" data-id="' + c.id + '">' + (up ? 'Face up' : 'Face down') + '<br><u>change</u></button>' : '') + '</div>'; }).join('') + '</div><div class="txt">' + (ui.text ? words(ui.text) : 'Tap a rat to read it and choose it.') + '</div><div class="btns">' + btn('place', left ? 'Choose ' + left + ' more' : 'Ready', 'go', left ? 'disabled' : '') + '</div>';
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
    else body = (a.extra ? '<p class="small">On top of the deck: ' + a.extra.map(x => x.k).join(', ') + '.</p>' : '') + '<div class="opts' + (a.opts.length > 8 ? ' many' : '') + '" data-keep="o">' + a.opts.map(o => tile(o, 'sel', Object.assign(sel(o.id), { tag: o.up === false ? 'Face down' : '' }))).join('') + '</div>' + (a.opts.length ? '<div class="txt">' + (ui.text ? words(ui.text) : 'Tap a card to read it and choose it.') + '</div>' : '');
    return head + body + '<div class="btns">' + (a.skip ? btn('skip', a.skip, a.opts.length ? 'low' : 'go') : '') + (a.opts.length ? btn('choose', 'Choose', 'go', n < Math.max(1, a.min) ? 'disabled' : '') : '') + '</div>';
  }
  return '';
}

// ---------- a fight ----------
const rolls = {};                       // when each die stops tumbling
function dieBox(key, d) {
  if (d.v != null && !(key in rolls)) rolls[key] = calm ? 0 : Date.now() + 750; const busy = d.v != null && Date.now() < rolls[key];
  return '<div class="dwrap' + (busy ? ' rolling' : d.hit ? ' hit' : '') + '">' + die(d.f, d.v == null ? null : busy ? 1 + Math.floor(Math.random() * d.f) : d.v) + (!busy && d.was && d.was.length ? '<span class="cg">' + d.was[d.was.length - 1] + '</span>' : '') + '</div>';
}
function sideUI(f, z) {
  const id = z ? f.def : f.att, S = f.sides && f.sides[z], team = z ? f.guards : f.team, r = f.result, won = r && !r.gave && (z ? !r.won : r.won);
  let right = ''; if (S && S.dice) right = S.dice.map(d => dieBox(f.n + ':' + z + ':' + d.id, Object.assign({}, d, { hit: !z && r && r.won && S.match > 1 && String(d.v) === String(S.face) }))).join('');
  else if (z && !f.guards.length) right = '<span class="dim">' + (r && r.gave ? (r.chose ? 'Gave up a cheese' : 'Nobody to defend') : 'Choosing…') + '</span>';
  const tot = S && S.total != null ? '<div class="tot"><strong>' + S.total + '</strong><span>' + ['dice ' + S.sum].concat(S.parts.map(p => (p.n > 0 ? '+' : '') + p.n + ' ' + p.t)).concat(S.mult).join(', ') + '</span></div>' : '';
  return '<section class="side' + (won ? ' win' : '') + '"><div class="sh"><b>' + Nm(id) + '</b><span>' + (z ? 'defending' : 'attacking') + (P(id).robbed && !r ? ', Robbed +D6' : '') + '</span></div><div class="team">' + team.map(c => tile(c, 'read', { out: c.out })).join('') + '</div><div class="dz">' + right + '</div>' + tot + '</section>';
}
function fightUI() {
  const f = st.fight, a = st.ask, r = f.result, dfd = f.def === st.you; let mid = '', foot, notes = f.notes.slice(-3);
  if (r) { const A = Nm(f.att), D = Nm(f.def), s = f.att === st.you ? '' : 's'; if (r.gave) mid = A + ' take' + s + ' 1 cheese'; else if (r.won) mid = A + ' win' + s + ' and steal' + s + ' ' + cheese(r.n); else mid = D + (f.def === st.you ? ' hold!' : ' holds!') + (r.back ? ' And takes ' + cheese(r.back) + '.' : ''); mid = '<span class="big' + (r.won || r.gave ? '' : ' n') + '">' + mid + '</span>' + (r.why && r.why.length ? '<span>' + r.why.join(', ') + '</span>' : ''); if (r.lost) notes.push(Nm(r.won ? f.def : f.att) + (r.won ? dfd ? ' lose ' : ' loses ' : f.att === st.you ? ' lose ' : ' loses ') + r.lost + '.'); notes = notes.slice(-2); }
  if (a && a.type === 'defend') {
    const n = ui.sel.length; foot = '<div class="fa"><h2>Defend, or give up a cheese?</h2><p class="small">Send ' + (a.max > 1 ? 'up to ' + a.max + ' rats' : 'one rat') + '. Win and ' + P(f.att).name + ' loses a rat. Giving up costs 1 cheese but no rat.</p><div class="opts" data-keep="o" style="--t:72px;gap:7px">' + me().army.map(c => tile(c, a.able.includes(c.id) ? 'sel' : null, { on: ui.sel.includes(c.id), no: !a.able.includes(c.id), tag: c.up ? '' : 'Face down' })).join('') + '</div>' + (ui.text ? '<div class="txt">' + words(ui.text) + '</div>' : '') + '<div class="btns">' + btn('giveup', 'Give up 1 cheese', 'low') + btn('defend', n ? 'Defend with ' + n : 'Choose a rat', 'go', n ? '' : 'disabled') + '</div></div>';
  } else if (a && a.type === 'roll') foot = '<div class="fa"><div class="btns">' + btn('roll', 'Roll your dice', 'go rollbtn') + '</div></div>';
  else if (a) foot = '<div class="fa">' + askUI(a) + '</div>';
  else { const w = st.waiting.map(x => P(x).name); foot = '<div class="fa wait"><p>' + (w.length ? 'Waiting for ' + andList(w) : '&nbsp;') + '</p></div>'; }
  return '<div class="inn"><div class="clock"><i></i></div><h2>' + (f.att === st.you ? 'You attack ' + P(f.def).name : P(f.att).name + ' attacks ' + nm(f.def)) + '</h2>' + sideUI(f, 0) + '<div class="notes" aria-live="polite">' + mid + notes.map(x => '<span>' + x + '</span>').join('') + '</div>' + sideUI(f, 1) + '</div>' + foot;
}
function showUI() {
  const s = st.show; let h = '<h2>' + (s.by === st.you ? 'You play' : P(s.by).name + ' plays') + '</h2>' + bigCard(s.k);
  if (s.dice) h += '<div style="display:flex;gap:8px">' + s.dice.map((d, i) => dieBox('s' + s.n + ':' + i, d)).join('') + '</div>';
  if (s.rows) h += '<div style="display:grid;gap:6px;width:min(420px,100%)">' + s.rows.map(w => '<div style="display:flex;align-items:center;gap:10px;background:var(--row);padding:5px 12px;min-height:56px;text-align:left"><b style="flex:1">' + Nm(w.id) + '<br><span class="dim small">' + w.k + '</span></b>' + w.dice.map((d, i) => dieBox('s' + s.n + w.id + w.roll + i, d)).join('') + '</div>').join('') + '</div>';
  return h + s.lines.map(x => '<p class="ln">' + x + '</p>').join('');
}

// ---------- card details, menu, log ----------
function detailUI() {
  if (ui.log) return '<h2 style="align-self:flex-start">What happened</h2><div class="log" id="log" style="width:100%">' + feed.map(f => '<div class="' + f.kind + '">' + f.text + '</div>').join('') + '</div><div class="btns">' + btn('close', 'Close') + '</div>';
  if (ui.menu) return '<h2>Table ' + st.code + '</h2><div class="btns col" style="width:100%">' + btn('tut', 'How to play') + btn('pile', 'Look at the discard pile') + '<a class="btn" href="/log/' + st.code + '" download>Download the game so far</a>' + btn('leave', 'Leave the game', 'low') + btn('close', 'Back to the game', 'go') + '</div><p class="small">Version ' + st.version + '</p>';
  if (ui.pile) { const c = {}; for (const k of st.discard) c[k] = (c[k] || 0) + 1; return '<h2>Discard pile</h2><div class="opts many">' + (Object.keys(c).sort().map((k, i) => tile({ id: 'd' + i, k }, 'read', { tag: c[k] > 1 ? '×' + c[k] : '' })).join('') || '<p>It is empty.</p>') + '</div>' + '<div class="btns">' + btn('close', 'Close') + '</div>'; }
  const o = ui.open, k = o.k; let b = '', why = '';
  if (o.where === 'hand') {
    const c = st.hand.find(x => x.id === o.id); if (!c) return null; const m = myTurn() && st.ask.menu;
    if (RAT[k]) {
      if (!m) why = 'You can play this on your turn.'; else if (!m.rats) why = m.attacks ? 'You have already attacked this turn.' : 'You have played your rat this turn.';
      else if (ui.replace) return '<h2>Your army is full</h2><p>Choose a rat to discard, so ' + k + ' can join.</p><div class="opts">' + me().army.map(x => tile(x, 'swapout', { tag: x.up ? '' : 'Face down' })).join('') + '</div><div class="btns">' + btn('close', 'Keep my army', 'low') + '</div>';
      else b = '<div class="btns">' + btn('playdown', 'Play face down', RAT[k].trap ? 'go' : 'low') + btn('playup', 'Play face up', RAT[k].trap ? 'low' : 'go') + '</div><button class="link" data-act="tossit">Discard it instead of adding a rat</button>';
      if (m && m.rats && RAT[k].trap) why = 'Traps only work if you play them face down.';
    } else if (!m) why = 'You can play this on your turn.'; else if (!m.special) why = m.attacks ? 'Play these before you attack.' : 'You can play one of these a turn.'; else if (m.blocked[c.id]) why = m.blocked[c.id]; else b = '<div class="btns">' + btn('playcard', 'Play it now', 'go') + '</div>';
  } else if (o.down) why = 'Face down: rivals can’t see it. It can defend but not attack.';
  return bigCard(k) + (why ? '<p class="why">' + why + '</p>' : '') + b + '<button class="link" data-act="close">Close</button>';
}
function endUI() {
  const L = st.players.slice().sort((a, b) => (b.id === st.winner) - (a.id === st.winner) || b.cheese - a.cheese), s = st.summary;
  put('app', '<main class="end"><h1>' + (st.winner === st.you ? 'You win!' : P(st.winner).name + ' wins!') + '</h1><table>' + L.map(p => '<tr><td>' + p.name + (p.id === st.you ? ' (you)' : '') + '</td><td>' + p.cheese + ' ' + wedge + '</td></tr>').join('') + '</table><p>' + s.minutes + ' min, ' + s.turns + ' turns and ' + s.fights + ' fights. Attackers won ' + s.won + ' of them. ' + (s.gave ? 'A cheese was given up ' + (s.gave === 1 ? 'once' : s.gave + ' times') + '.' : 'Nobody gave up a cheese.') + (s.half ? ' ' + s.half + ' was ahead half-way.' : '') + '</p><div class="btns col">' + btn('again', 'Play again', 'go') + '<a class="btn" href="/log/' + st.code + '" download>Download the playtest notes</a>' + btn('leave', 'Leave', 'low') + '</div><p class="dim small">Download the notes before you leave: they are not kept.</p></main>');
}

// ---------- tutorial ----------
const TUT = [
  { h: 'Steal the cheese', v: () => '<div class="toks">' + (wedge.repeat(5) + wedge.replace('class="wedge', 'class="off wedge').repeat(4)) + '</div>', t: '<p>Everyone starts with <b>5 cheese</b>.</p><p>Send your rats to steal more. The first player with <b>9 wins</b>.</p>' },
  { h: 'Read a rat', v: () => bigCard('Slugger') + '<div class="call"><div>' + claw + '<span><b>Claws:</b> the dice it rolls to attack</span></div><div>' + shield + '<span><b>Shield:</b> the dice it rolls to defend</span></div></div>', t: '<p>The words are its special power. Slugger adds 3 to your total when it attacks.</p><p>Tap any card in the game to read it.</p>' },
  { h: 'Your turn', v: () => '<ol class="steps"><li><b>Draw</b>This happens by itself. You always get a rat.</li><li><b>Play a rat</b>Two if your army has fewer than three. You can add one Mystery or Cheese card.</li><li><b>Attack</b>Or draw one more card instead.</li></ol>', t: '' },
  { h: 'Try a fight', v: tryFight, t: () => (tut.r ? '<p><b>' + (tut.r.a > tut.r.d ? 'You win, so you steal 1 cheese' + (tut.r.pair ? '. A pair, so make that 2!' : '.') : 'The defender holds.') + '</b> ' + (tut.r.a === tut.r.d ? 'Ties go to the defender. ' : '') + 'The loser discards one fighter.</p><p>If you win, your attacks are over. If you lose, you may attack again.</p>' : '<p>You send Big Unit. Bin Lid defends. The highest total wins, and ties go to the defender.</p>') },
  { h: 'Steal more, lose less', v: () => '<div class="toks" style="max-width:none;align-items:center;font-size:36px;color:inherit">' + die(8, 5) + die(6, 5) + '<b style="font:900 30px Lon">=</b><span style="color:var(--cheese)">' + wedge.repeat(2) + '</span></div>', t: '<p>Win with <b>a pair</b> and you steal 2. <b>Three the same</b> steals 3. Any type of dice can match.</p><p>Being attacked? Defend, or <b>give up 1 cheese</b> and keep all your rats.</p>' },
  { h: 'Three more things', v: () => '<div style="--t:128px;display:flex;gap:16px">' + tile({ id: 'x' }, null).replace('class="tile back"', 'class="tile back" style="height:158px"') + tile({ id: 'y', k: 'Landmine' }, null) + '</div>', t: '<p><b>Face down:</b> nobody can see the rat. It can defend but can’t attack. Black cards are traps, so hide them.</p><p><b>Robbed?</b> You roll an extra D6 until your next turn ends.</p><p><b>Army empty?</b> You put in two new rats straight away.</p>' },
];
function tryFight() {
  const r = tut.r, box = (n, k, d, z) => '<section class="side" style="min-height:0"><div class="team">' + tile({ id: 'q' + z, k }, null) + '</div><div class="dz">' + d.map((f, i) => dieBox('t' + (r ? r.n : 0) + z + i, { f, v: r ? r.v[z * 2 + i] : null })).join('') + (r && Date.now() > r.at ? '<strong style="font:900 38px Lon;margin-left:6px">' + (z ? r.d : r.a) + '</strong>' : '') + '</div></section>';
  return '<div class="mini">' + box('You', 'Big Unit', [8, 8], 0) + box('Rival', 'Bin Lid', [6, 6], 1) + btn('tutroll', r ? 'Roll again' : 'Roll the dice', 'go') + '</div>';
}
function tutUI() { const p = TUT[tut.i], last = tut.i === TUT.length - 1; return '<div class="inn"><div class="hd"><div class="dots" aria-label="Step ' + (tut.i + 1) + ' of ' + TUT.length + '">' + TUT.map((_, i) => '<i class="' + (i <= tut.i ? 'on' : '') + '"></i>').join('') + '</div><button class="link" data-act="tutend">' + (last ? 'Close' : 'Skip') + '</button></div><h2>' + p.h + '</h2><div class="vis">' + p.v() + '</div><div class="tx">' + (typeof p.t === 'function' ? p.t() : p.t) + '</div><div class="btns">' + (tut.i ? btn('tutback', 'Back', 'low') : '') + btn(last ? 'tutend' : 'tutnext', last ? 'Got it' : 'Next', 'go') + '</div></div>'; }

// ---------- putting it on screen ----------
function render() {
  if (!room) { home(); for (const x of ['fight', 'show', 'ask', 'detail']) put(x, '', false); }
  else if (!st) { lobby(); for (const x of ['fight', 'show', 'ask', 'detail']) put(x, '', false); }
  else {
    const over = st.phase === 'over', a = st.ask; if (over) endUI(); else table();
    put('fight', !over && st.fight ? fightUI() : '', !over && !!st.fight); put('show', !over && st.show ? showUI() : '', !over && !!st.show);
    put('ask', !over && a && a.type !== 'turn' && !st.fight ? askUI(a) : '', !over && !!a && a.type !== 'turn' && !st.fight);
    const d = ui.open || ui.log || ui.menu || ui.pile ? detailUI() : null; put('detail', d || '', !!d);
  }
  put('tut', tut ? tutUI() : '', !!tut); clock();
  const busy = Object.values(rolls).some(t => Date.now() < t); if (busy) { clearTimeout(render.t); render.t = setTimeout(render, 90); }
}
function clock() { const mineNow = st && st.ask, left = ends ? Math.max(0, ends - Date.now()) : 0; for (const i of document.querySelectorAll('.clock i')) { i.style.width = ends && span ? Math.min(100, 100 * left / span) + '%' : '0'; i.parentNode.classList.toggle('hurry', !!(mineNow && ends && left < 10000)); } }
setInterval(clock, 250);

// ---------- talking to the server ----------
sock.on('connect', () => { const c = mem.get('ge_room'); if (c) sock.emit('rejoin', { code: c, token }); });
sock.on('rejoinFail', () => { mem.set('ge_room', null); room = st = null; render(); });
sock.on('room', r => { room = r; joining = false; mem.set('ge_room', r.code); if (!r.started) { st = null; feed = []; ui = fresh(); } if (location.search) history.replaceState(null, '', '/'); render(); });
sock.on('state', s => {
  if (s.feedAt === 0) feed = []; feed = feed.concat(s.feed); if (feed.length > 400) feed = feed.slice(-400);
  const old = st; st = s; ends = s.left == null ? null : Date.now() + s.left; span = s.total;
  const id = s.ask ? s.ask.id : null; if (id !== ui.ask) { const keep = { open: ui.open, log: ui.log, menu: ui.menu, pile: ui.pile }; ui = fresh(); ui.ask = id; Object.assign(ui, keep); if (s.ask && s.ask.type !== 'turn') { ui.open = null; ui.log = ui.menu = ui.pile = false; } if (ui.open && ui.open.where === 'hand' && !s.hand.some(c => c.id === ui.open.id)) ui.open = null; if (s.ask && navigator.vibrate && (!old || !old.ask)) try { navigator.vibrate(40); } catch (e) { /* not allowed */ } }
  if (s.phase === 'over') { ui.menu = ui.log = ui.pile = false; ui.open = null; } render();
});
sock.on('oops', m => { joining = false; toast(m); });
sock.on('left', () => { mem.set('ge_room', null); room = st = null; feed = []; ui = fresh(); render(); });
sock.on('replaced', () => { room = st = null; sock.disconnect(); $('app').innerHTML = ''; $('app')._h = ''; put('app', '<main class="home"><div class="in" style="padding-top:60px"><h2 style="font-size:32px">You opened this game somewhere else</h2><p>Go on playing there, or reload this page to play here.</p></div></main>'); for (const x of ['fight', 'show', 'ask', 'detail']) put(x, '', false); });
sock.on('disconnect', () => { if (room) toast('Connection lost. Trying to get back in…'); });
const send = v => sock.emit('act', { ask: st.ask && st.ask.id, v });
function enter(ev, extra) { const n = $('name').value.trim(); if (!n) { toast('Type your name first.'); $('name').focus(); return; } mem.set('ge_name', n); if (joining) return; joining = true; setTimeout(() => { joining = false; }, 2500); sock.emit(ev, Object.assign({ name: n, token }, extra)); }

function toggle(id, k) {
  const a = st.ask, max = a.type === 'place' ? a.n : a.type === 'choose' ? a.max : a.type === 'defend' ? a.max : 3; if (k) ui.text = k;
  if (a.kind === 'die') id = +id;
  if (ui.sel.includes(id)) ui.sel = ui.sel.filter(x => x !== id);
  else { if (ui.sel.length >= max) { if (max === 1) ui.sel = []; else if (a.type === 'defend') ui.sel.shift(); else return; } ui.sel.push(id); if (a.type === 'place') ui.faces[id] = !RAT[k].trap; if (a.type === 'turn' && !canTeam(ui.sel)) { if (ui.sel.length === 3) ui.sel.splice(0, 1); if (!canTeam(ui.sel)) ui.sel = [id]; } }
  if (a.type === 'turn' && ui.target && (!ui.sel.length || targetBlock(P(ui.target)))) ui.target = null;
}
const shut = () => { ui.open = null; ui.log = ui.menu = ui.pile = false; ui.replace = null; };
const act = {
  create: () => enter('create'), solo: () => enter('solo'), join: d => { const c = d.code || $('code').value.trim().toUpperCase(); if (c.length !== 4) return toast('Type the 4-letter table code.'); enter('join', { code: c }); }, nolink: () => { ui.nolink = true; ui.name0 = null; },
  addBot: () => sock.emit('addBot'), removeBot: d => sock.emit('removeBot', { id: d.id }), start: () => sock.emit('start'), again: () => sock.emit('again'), botify: d => sock.emit('botify', { id: d.id }),
  leave: () => { if (st && st.phase !== 'over' && !confirm('Leave the game? A computer player will take over.')) return; sock.emit('leave'); },
  share: async () => { const url = location.origin + '/?table=' + room.code; try { if (navigator.share) await navigator.share({ title: 'Grab ’Em by the Whisker', text: 'Come and steal my cheese. Table ' + room.code, url }); else { await navigator.clipboard.writeText(url); toast('Link copied.'); } } catch (e) { if (e.name !== 'AbortError') prompt('Copy this link:', url); } },
  read: d => { if (!d.k) return toast('Face down. Only its owner can look.'); const c = st && me().army.find(x => x.id === d.id); shut(); ui.open = { k: d.k, id: d.id, where: 'army', down: !!(c && !c.up) }; }, hand: d => { if (ui.mode) return; ui.open = { k: d.k, id: d.id, where: 'hand' }; }, close: shut, log: () => { shut(); ui.log = true; }, menu: () => { shut(); ui.menu = true; }, pile: () => { shut(); ui.pile = true; },
  mode: () => { shut(); ui.mode = 'attack'; ui.sel = []; ui.target = null; const f = me().army.filter(c => c.up && RAT[c.k].atk[0]); if (f.length === 1) ui.sel = [f[0].id]; }, cancel: () => { ui.mode = null; ui.sel = []; ui.target = null; }, target: d => { ui.target = d.id; },
  sel: d => toggle(d.id, d.k), face: d => { ui.faces[d.id] = !ui.faces[d.id]; },
  attack: () => send({ do: 'attack', target: ui.target, rats: ui.sel }), draw: () => send({ do: 'draw' }), stop: () => send({ do: 'stop' }),
  playup: () => play(true), playdown: () => play(false), swapout: d => { send({ do: 'rat', id: ui.open.id, up: ui.replace.up, replace: d.id }); shut(); }, tossit: () => { send({ do: 'toss', id: ui.open.id }); shut(); }, playcard: () => { send({ do: 'card', id: ui.open.id }); shut(); },
  place: () => send(ui.sel.map(id => ({ id, up: ui.faces[id] }))), defend: () => send(ui.sel), giveup: () => send([]), roll: () => send(true), yes: () => send(true), no: () => send(false), choose: () => send(ui.sel), skip: () => send([]), number: () => send(ui.num),
  num: d => { ui.num = +d.id; }, less: () => { ui.num = Math.max(st.ask.lo, ui.num - 1); }, more: () => { ui.num = Math.min(st.ask.hi, ui.num + 1); },
  tut: () => { shut(); tut = { i: 0, n: 0 }; }, tutnext: () => { tut.i++; }, tutback: () => { tut.i--; }, tutend: () => { tut = null; mem.set('ge_tut', '1'); },
  tutroll: () => { const v = [8, 8, 6, 6].map(f => 1 + Math.floor(Math.random() * f)); tut.r = { n: ++tut.n, v, a: v[0] + v[1], d: v[2] + v[3], pair: v[0] === v[1], at: Date.now() + (calm ? 0 : 750) }; setTimeout(render, 800); },
};
function play(up) { const m = st.ask.menu; if (m.full && !(ui.open.k === 'Big Burrow' && up)) { ui.replace = { up }; return; } send({ do: 'rat', id: ui.open.id, up }); shut(); }
document.addEventListener('click', e => { const b = e.target.closest('[data-act]'); if (!b || b.disabled) { if (!b && ui.open && st && !e.target.closest('.sheet')) { shut(); render(); } return; } act[b.dataset.act](b.dataset); render(); const l = $('log'); if (l && b.dataset.act === 'log') l.scrollTop = l.scrollHeight; });
document.addEventListener('keydown', e => { if (e.key === 'Escape' && (ui.open || ui.log || ui.menu || ui.pile)) { shut(); render(); } if (e.key === 'Escape' && tut) { act.tutend(); render(); } if (e.target.matches && e.target.matches('.rival.can') && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); act.target(e.target.dataset); render(); } if (e.key === 'Enter' && e.target.id === 'code') { act.join({}); } });
document.addEventListener('input', e => { if (e.target.id === 'name') mem.set('ge_name', e.target.value.trim() || null); if (e.target.id === 'gr') { ui.num = +e.target.value; $('gv').textContent = ui.num; const b = document.querySelector('[data-act="number"]'); if (b) b.textContent = 'Guess ' + ui.num; } });
let x0 = null; $('tut').addEventListener('touchstart', e => { x0 = e.touches[0].clientX; }, { passive: true }); $('tut').addEventListener('touchend', e => { if (x0 == null || !tut) return; const d = e.changedTouches[0].clientX - x0; x0 = null; if (Math.abs(d) < 60) return; if (d < 0 && tut.i < TUT.length - 1) tut.i++; else if (d > 0 && tut.i) tut.i--; else return; render(); });
if (!mem.get('ge_tut') && !mem.get('ge_room')) tut = { i: 0, n: 0 };
render();
