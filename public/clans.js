// "Clans and bets": the parts of the screens that differ from the classic game. app.js draws everything else and calls these.
'use strict';
const C2 = { rats: window.CLANS.rats, clans: window.CLANS.clans, bets: window.CLANS.bets };
const CLAN_ICON = {
  Water: [[0, -46], [16, -14], [31, 12], [24, 36], [0, 46], [-24, 36], [-31, 12], [-16, -14]], Tree: [[0, -48], [30, -18], [34, 14], [8, 30], [6, 48], [-6, 48], [-8, 30], [-34, 14], [-30, -18]],
  Burrow: [[-10, -46], [10, -46], [10, -4], [34, -4], [28, 28], [0, 46], [-28, 28], [-34, -4], [-10, -4]], Grave: [[-32, 44], [-32, -16], [-18, -40], [0, -46], [18, -40], [32, -16], [32, 44]],
  Scavengers: [[-44, 16], [22, -40], [46, -20], [46, 36], [-44, 36]], 'Every clan': [[0, -48], [13, -16], [47, -14], [21, 8], [29, 42], [0, 23], [-29, 42], [-21, 8], [-47, -14], [-13, -16]],
};
const clanIcon = c => '<svg class="ci" viewBox="-54 -54 108 108" role="img" aria-label="' + c + '">' + poly(CLAN_ICON[c], 'currentColor') + '</svg>';
const cClass = c => 'c-' + c.split(' ')[0];
const mech = r => (r.mech && C2.clans[r.clan] ? C2.clans[r.clan] : null);
function cText(k) { const r = C2.rats[k], m = mech(r); return (r.text || r.when ? (r.when ? '<i>' + r.when + '</i> ' : '') + r.text : '') + (m ? (r.text ? '<br>' : '') + '<i>' + m.short + '</i> ' + m.text : ''); }
const cWords = k => { const r = C2.rats[k], m = mech(r); return '<b>' + k + '</b> (' + r.clan + '). ' + (r.when ? r.when + ' ' : '') + r.text + (m ? ' <b>' + m.short + '</b> ' + m.text : ''); };
// a rat with its thumb up, for a bet that came true
const thumb = () => { const K = '#191613', C = '#f2e8d3', q = (p, c) => poly(p, c); return '<svg class="thumb" viewBox="-100 -100 200 200" aria-hidden="true">' + q([[-88, -58], [-70, -84], [-42, -80], [-30, -52], [-46, -30], [-76, -34]], K) + q([[-74, -57], [-64, -70], [-48, -68], [-43, -54], [-53, -44], [-68, -46]], '#c96a5a') + q([[2, -66], [22, -88], [48, -80], [54, -52], [36, -34], [10, -40]], K) + q([[14, -63], [25, -74], [39, -69], [42, -54], [32, -45], [18, -50]], '#c96a5a') + q([[-66, -40], [-36, -60], [14, -60], [40, -36], [46, 8], [26, 44], [-10, 62], [-42, 48], [-68, 12]], K) + q([[-46, -26], [-30, -34], [-20, -20], [-28, -4], [-44, -8]], C) + q([[0, -34], [18, -30], [20, -12], [4, -4], [-8, -16]], C) + q([[-38, -20], [-29, -24], [-25, -14], [-34, -10]], K) + q([[4, -22], [13, -23], [13, -13], [5, -11]], K) + q([[-24, 8], [-8, 6], [-12, 20], [-20, 20]], '#c96a5a') + '<path d="M-40 26Q-14 46 14 22M-28 14-80 6M-28 20-78 26M-4 14 44 2" fill="none" stroke="' + C + '" stroke-width="6"/>' + q([[34, 92], [28, 40], [44, 30], [50, 4], [44, -30], [62, -38], [76, -20], [74, 14], [94, 18], [96, 78], [76, 94]], K) + q([[42, 84], [37, 46], [52, 36], [59, 6], [55, -20], [61, -24], [67, -14], [64, 24], [85, 27], [86, 73], [72, 85]], C) + '<path d="M64 42h20M64 56h21M63 70h20" stroke="' + K + '" stroke-width="5"/></svg>'; };
const betText = i => C2.bets[i].t, pays = i => 'pays ' + C2.bets[i].p;
const betCard = (i, act, on, tag) => '<' + (act ? 'button data-act="' + act + '" data-id="' + tag + '"' + (on ? ' aria-pressed="true"' : '') : 'div') + ' class="bcard' + (on ? ' on' : '') + '"><span>' + betText(i) + '</span><b>+' + C2.bets[i].p + wedge + '</b></' + (act ? 'button' : 'div') + '>';

const modePick = (m, act) => '<div class="modes" role="radiogroup" aria-label="Which game">' + [['clans', 'Clans and bets', 'New to test. 3 to 8 players: five clans, bet cards, most cheese wins.'], ['classic', 'Classic', '3 to 6 players: Mystery cards, first to 9 cheese.']].map(([k, n, t]) => '<button role="radio" aria-checked="' + (m === k) + '" data-act="' + act + '" data-id="' + k + '" class="' + (m === k ? 'on' : '') + '"><b>' + n + '</b><span>' + t + '</span></button>').join('') + '</div>';

// ---------- the screen: a line on top, one thing to look at, tabs at the bottom ----------
let tab = 'mine';                       // mine | rivals | fight. A wide screen always shows "mine" on the right.
const wideQ = matchMedia('(min-width:1000px) and (min-height:600px)'), wide = () => wideQ.matches; wideQ.addEventListener('change', () => render());
const inFight = s => s.fight && (s.fight.att === s.you || s.fight.def === s.you);
function pickTab(old, s) {               // open the tab where something needs this player
  if (!old || old.phase === 'over') tab = 'mine';
  const a = s.ask, fresh1 = a && (!old || !old.ask || old.ask.id !== a.id), wasTurn = old && old.ask && old.ask.type === 'turn';
  if (fresh1) { if (a.type !== 'turn') tab = s.fight ? 'fight' : 'mine'; else if (!wasTurn) tab = 'mine'; }
  else if (s.fight && !(old && old.fight && old.fight.n === s.fight.n)) tab = 'fight';
  else if (!s.fight && old && old.fight && tab === 'fight') tab = 'mine';
}
function cRowText(k) { const r = C2.rats[k], m = mech(r), w = r.when + (r.when && r.text ? ' ' : ''); return (r.when ? '<b>' + w + '</b>' : '') + r.text + (m ? ' <span class="pw"><b>' + m.short + '</b> ' + m.row + '</span>' : ''); }
function row(c, act, o) {                // one rat you can read without tapping. o: on, no, out, tag, add
  o = o || {}; const r = RAT[c.k];
  return '<div class="rr ' + cClass(r.clan) + (o.on ? ' on' : '') + (o.no ? ' no' : '') + (o.out ? ' out' : '') + '"><button class="rb"' + (act ? ' data-act="' + act + '" data-id="' + c.id + '" data-k="' + c.k + '"' : ' disabled') + (o.on ? ' aria-pressed="true"' : '') + '><span class="ri"><img src="' + art(c.k) + '" alt="">' + (o.on ? '<i>' + (o.on === true ? '✓' : o.on) + '</i>' : '') + '</span><span class="rt"><span class="rn"><b>' + c.k + '</b>' + clanIcon(r.clan) + (o.tag ? '<em>' + o.tag + '</em>' : '') + '<span class="rd" aria-label="attack ' + nd(r.atk) + ', defence ' + nd(r.def) + '">' + claw + nd(r.atk) + ' ' + shield + nd(r.def) + '</span></span><span class="ra">' + cRowText(c.k) + '</span></span></button>' + (o.add || '') + '</div>';
}
const rows = h => '<div class="rows">' + h + '</div>', cHead = (l, r) => '<div class="ch2"><h2>' + l + '</h2>' + (r || '') + '</div>';
function cTop() {
  const m = me(), w = st.waiting.filter(x => x !== st.you), f = st.fight, t = f ? (inFight(st) ? (f.att === st.you ? 'You attack ' + P(f.def).name : P(f.att).name + ' attacks you') : P(f.att).name + ' attacks ' + P(f.def).name) : myTurn() || st.turn === st.you ? 'Your turn' : st.turn ? P(st.turn).name + '’s turn' : st.ask ? 'Choose your rats' : w.length ? 'Waiting for ' + andList(w.map(x => P(x).name)) : 'One moment';
  return '<header class="ctop"><div><b' + (t.length > 17 ? ' class="long"' : '') + '>' + t + '</b><span>' + (st.round ? 'Round ' + st.round + ' of ' + st.rounds : 'Getting ready') + '</span></div><span class="secs"></span><span class="ch" aria-label="You have ' + cheese(m.cheese) + '">' + wedge + m.cheese + '</span>' + fsBtn() + '<button class="link" data-act="menu">Menu</button></header><div class="clock"><i></i></div>';
}
const cNews = () => '<div class="act wait news2"><p>' + (feed.length ? feed[feed.length - 1].text : '&nbsp;') + '</p>' + (st.change ? btn('change', st.fight ? 'Change my choice' : 'Change my rats', 'low') : '<button class="link" data-act="log">Log</button>') + '</div>';
const goTab = (t, text, b) => '<div class="act"><p>' + text + '</p><div class="btns">' + btn('tab', b, 'go', 'data-id="' + t + '"') + '</div></div>';
function cBar(here) {                    // what stands under "My rats" and "Rivals"
  const a = st.ask; if (myTurn()) return cActions(); if (a && st.fight) return wide() && tab === 'fight' ? cNews() : goTab('fight', 'The fight is waiting for you.', 'To the fight'); if (a && here !== 'mine') return goTab('mine', 'You have rats to choose.', 'Choose');
  if (st.fight && tab !== 'fight') return goTab('fight', 'There is a fight.', 'Watch the fight').replace('btn go', 'btn low'); return cNews();
}
function cMine() {
  const a = st.ask, m = me(), t = myTurn() && a.menu, can = t && t.play && !t.attacks && !t.full;
  if (a && a.type === 'place' && !st.fight) return cPlace(a);
  const add = c => (can ? '<button class="btn go radd" data-act="playhand" data-id="' + c.id + '" aria-label="Add ' + c.k + (t.price ? ' for 1 cheese' : ', free') + '">Add' + (t.price ? '<span>1' + wedge + '</span>' : '<span>free</span>') + '</button>' : '');
  const army = cHead('Your army', tags(m) + '<span class="dim">' + m.army.length + ' of 6</span>') + rows(m.army.map(c => row(c, 'read')).join('') || '<p class="dim">No rats yet.</p>');
  return { pane: cHead('Your hand', '<button class="link small" data-act="pile">' + st.pile.length + ' in your pile, ' + st.lost.length + ' beaten</button>') + rows(st.hand.map(c => row(c, 'hand', { tag: c.isNew ? 'New' : '', add: add(c) })).join('') || '<p class="dim">Empty.</p>') + army,
    foot: a && a.type !== 'turn' && !st.fight ? '<div class="fa">' + askUI(a) + '</div>' : cBar('mine') };
}
function cPlace(a) {
  const left = a.n - ui.sel.length, A = me().army;
  return { pane: cHead(a.title) + '<p class="dim">' + cPlaceNote(a) + '</p>' + rows(st.hand.map(c => { const on = ui.sel.includes(c.id); return row(c, 'sel', { on, no: !on && !left, tag: c.isNew ? 'New' : '' }); }).join('')) + (A.length ? cHead('Already in your army') + rows(A.map(c => row(c, 'read')).join('')) : ''),
    foot: '<div class="act"><div class="btns">' + btn('place', left ? 'Choose ' + left + ' more' : 'Ready', 'go', left ? 'disabled' : '') + '</div></div>' };
}
function cRivals() {
  const i = st.players.indexOf(me()), L = st.players.map((_, k) => st.players[(i + k) % st.players.length]).slice(1), atk = ui.mode === 'attack' && myTurn();
  const chips = '<div class="chips" data-keep="chips">' + L.map(p => '<button data-act="jump" data-id="' + p.id + '" class="' + (st.turn === p.id ? 'now' : '') + (atk && ui.target === p.id ? ' on' : '') + '"><b>' + p.name + '</b><span>' + wedge + p.cheese + '</span></button>').join('') + '</div>';
  return { top: chips, pane: L.map(p => { const no = atk && targetBlock(p), on = atk && ui.target === p.id; return '<section class="riv' + (on ? ' on' : '') + (no ? ' cant' : '') + '" id="riv-' + p.id + '">' + cHead(p.name, '<span class="ch">' + wedge + p.cheese + '</span><span class="dim small">' + (no || p.hand + ' in hand') + '</span>' + (p.online ? '' : '<button class="link small" data-act="botify" data-id="' + p.id + '">Offline: let the computer play</button>') + (atk && !no ? btn('target', on ? 'Chosen' : 'Choose', on ? 'go' : '', 'data-id="' + p.id + '" aria-pressed="' + on + '"') : '')) + rows(p.army.map(c => row(c, 'read')).join('') || '<p class="dim">No rats.</p>') + '</section>'; }).join(''), foot: wide() ? '' : cBar('rivals') };
}
function cScreen() {
  const W = wide(), T = W && tab === 'mine' ? 'rivals' : tab, a = st.ask, need = !a || ui.mode === 'attack' ? null : st.fight && a.type !== 'turn' ? 'fight' : 'mine', col = (c, k) => '<div class="col">' + (c.top || '') + '<div class="pane" data-keep="' + k + '">' + c.pane + '</div>' + c.foot + '</div>', one = k => col(k === 'fight' ? cFight() : k === 'rivals' ? cRivals() : cMine(), k);
  const L = W ? [['rivals', 'Rivals'], ['fight', 'Fight']] : [['mine', 'My rats'], ['rivals', 'Rivals'], ['fight', 'Fight']];
  put('app', '<div class="tt' + (W ? ' wide' : '') + '">' + cTop() + '<div class="cols">' + one(T) + (W ? one('mine') : '') + '</div><nav class="tabs" aria-label="What to look at">' + L.map(([k, n]) => { const dot = need === k && T !== k ? 'need' : k === 'fight' && st.fight && T !== k ? 'live' : ''; return '<button data-act="tab" data-id="' + k + '" class="' + dot + '"' + (T === k ? ' aria-current="page"' : '') + '>' + n + (dot === 'need' ? '<span class="sr"> (waiting for you)</span>' : '') + '</button>'; }).join('') + '</nav></div>');
}

function cActions() {
  const m = st.ask.menu, M = me();
  if (ui.mode === 'attack') return '<div class="act"><p>' + (ui.target ? 'You choose your rats after the bets.' : 'Tap a player to attack.') + '</p><div class="btns">' + btn('cancel', 'Back', 'low') + btn('attack2', ui.target ? 'Attack ' + P(ui.target).name : 'Attack', 'go', ui.target ? '' : 'disabled') + '</div></div>';
  if (m.attacks) return '<div class="act"><p>You may attack once more.</p><div class="btns">' + btn('stop', 'End turn', 'low') + btn('mode', 'Attack again', 'go', m.attack ? '' : 'disabled') + '</div></div>';
  const more = m.full ? 'Your army is full.' : !st.hand.length ? 'Your hand is empty.' : m.play ? (m.price ? 'Extra rats cost 1 cheese each.' : 'Your next rat is free.') : 'You have no cheese for more rats.';
  return '<div class="act"><p>Your turn. ' + more + (m.attack ? ' Then attack.' : ' You can’t attack anyone.') + '</p><div class="btns tight">' + (m.undo ? btn('undo', 'Undo', 'undo', 'aria-label="Undo ' + m.undo + '"') : '') + btn('buy', 'New rat 1' + wedge, 'low', m.buy ? 'aria-label="Buy a new rat for 1 cheese"' : 'disabled') + btn('stop', 'End', 'low', 'aria-label="End your turn"') + btn('mode', 'Attack', 'go', m.attack ? '' : 'disabled') + '</div></div>';
}
const cPlaceNote = a => (a.why === 'burrow' ? 'It joins you at once.' : a.why === 'refill' ? 'After every fight your army is filled up to three.' : (a.why === 'setup' ? 'Your other rats stay in your hand. ' : 'Your beaten rats are back in your pile. ') + 'Then each Scavenger in your army brings 1 cheese.');

// ---------- a fight ----------
const crew = id => { const p = P(id), open = ui.foe === id; return '<section class="crew"><button class="sh" data-act="foe" data-id="' + id + '" aria-expanded="' + open + '"><b>' + Nm(id) + '</b><span>' + (id === st.fight.att ? 'attacking' : 'defending') + ', ' + p.cheese + ' cheese</span><u>' + (open ? 'Hide' : 'Read them') + '</u></button>' + (open ? rows(p.army.map(c => row(c, 'read')).join('')) : '<div class="army">' + p.army.map(c => tile(c, 'read')).join('') + '</div>') + '</section>'; };
function betStrip(f) {
  const b = f.bets; if (!b || !b.open) return ''; const L = Object.entries(b.on); if (!L.length) return '<div class="bets"><p>Nobody bet.</p></div>';
  return '<div class="bets">' + b.cards.map((i, j) => { const who = L.filter(([, x]) => x === j).map(([id]) => Nm(id)), yes = b.done ? b.done[j] : b.hit && b.hit[j]; return who.length ? '<p class="' + (yes ? 'yes' : b.done ? 'no' : '') + '">' + (yes ? thumb() : '') + '<span class="bt"><b>' + andList(who) + '</b> ' + (yes ? 'won: ' : (who.length === 1 && who[0] !== 'You' ? 'bets' : 'bet') + ': ') + betText(i) + '</span> <span class="bp">' + (yes ? '+' + C2.bets[i].p + wedge : b.done ? (b.back ? 'Bet back' : 'Lost') : pays(i)) + '</span></p>' : ''; }).join('') + '</div>';
}
function cSend(f, a) {
  const n = ui.sel.length, z = a.side, few = a.max < 3;
  return { pane: crew(z ? f.att : f.def) + (f.team ? cSeen(f) : '') + betStrip(f) + cHead(z ? 'Who defends?' : 'Who attacks?') + '<p class="dim">' + (few ? (a.doorman ? 'Doorman: two rats a side at most. ' : 'Send up to ' + ['no', 'one rat', 'two rats'][a.max] + '. ') : 'Tap one to three rats, in the order they will fight. ') + '</p>' + rows(me().army.map(c => row(c, a.able.includes(c.id) ? 'sel' : null, { on: place(c.id), no: !a.able.includes(c.id) })).join('')),
    foot: '<div class="act"><p>' + (z ? 'Lose: they steal 3 to 5. Give up: they take ' + a.price + ', your rats are safe.' : 'Win: steal 2 cheese, and 1 for each rat still standing.') + '</p><div class="btns">' + (z ? btn('giveup', 'Give up ' + a.price + wedge, 'low', 'aria-label="Give up ' + a.price + ' cheese"') : '') + btn('defend', n ? (z ? 'Defend with ' : 'Attack with ') + n : 'Choose a rat', 'go', n ? '' : 'disabled') + '</div></div>' };
}
const cSeen = f => '<p class="seen">Lighthouse sees them coming: ' + f.team.map((c, i) => (i + 1) + ' ' + c.k).join(', ') + '.</p>';
function cBet(a) { return '<div class="fa"><h2>Bet 1 cheese?</h2><p class="small">Choose what will happen in this fight. If it does, you get your cheese back and win what the card pays.</p><div class="blist">' + a.cards.map((i, j) => betCard(i, 'betpick', ui.num === j, j)).join('') + '</div><div class="btns">' + btn('nobet', 'No bet', 'low') + btn('bet', 'Bet', 'go', ui.num == null ? 'disabled' : '') + '</div></div>'; }
function myBet(f) {                     // the fight's summary for somebody who bet
  const b = f.bets, j = b && b.on ? b.on[st.you] : null, n = b && b.got ? b.got[st.you] : null; if (j == null || n == null) return '';
  return '<span class="mybet' + (n > 0 ? ' yes' : '') + '">' + (n > 0 ? 'Your bet paid ' + n + ' cheese!' : n < 0 ? 'Your bet lost 1 cheese' : 'You got your bet back') + '</span>';
}
// A pop when a bet comes true: on the phones of those who bet on it, and on the shared screen for everyone.
let popT; const popBox = document.createElement('div'); popBox.id = 'pop'; popBox.hidden = true; popBox.setAttribute('role', 'status'); document.body.appendChild(popBox);
function betPop(old, s) {
  const f = s.fight, b = f && f.bets, o = old && old.fight && old.fight.n === f?.n && old.fight.bets; if (!b || !b.open) return;
  const is = (x, j) => !!(x && ((x.done && x.done[j]) || (x.hit && x.hit[j]))), J = b.cards.map((_, j) => j).filter(j => is(b, j) && !is(o, j) && (isScreen ? Object.values(b.on).includes(j) : b.on[s.you] === j)); if (!J.length) return;
  const j = J[0], i = b.cards[j], who = Object.entries(b.on).filter(x => x[1] === j).map(x => s.players.find(p => p.id === x[0]).name);
  const show = () => { popBox.innerHTML = '<div class="popin">' + thumb() + '<div><b>' + (isScreen ? andList(who) + (who.length > 1 ? ' win their bet!' : ' wins the bet!') : 'Your bet came true!') + '</b><span>' + betText(i) + '</span></div><strong>+' + C2.bets[i].p + wedge + '</strong></div>'; popBox.hidden = false; clearTimeout(popT); popT = setTimeout(() => { popBox.hidden = true; }, 2600); if (!isScreen && navigator.vibrate) try { navigator.vibrate([40, 40, 120]); } catch (e) { /* not allowed */ } };
  setTimeout(show, isScreen && !calm ? (f.result ? 700 : 1700) : 0);
}
function cMid(f) {                      // the words between the two sides
  const r = f.result, A = Nm(f.att), D = Nm(f.def), ys = f.att === st.you, yd = f.def === st.you;
  if (r) return '<span class="big' + (r.won || r.gave ? '' : ' n') + '">' + (r.gave ? (r.chose ? D + (yd ? ' give up. ' : ' gives up. ') : '') + A + (ys ? ' take ' : ' takes ') + cheese(r.n) : r.won ? A + (ys ? ' win and steal ' : ' wins and steals ') + cheese(r.n) : r.fled ? A + (ys ? ' go home' : ' goes home') : D + (yd ? ' hold!' : ' holds!')) + (r.back ? ', ' + D + (yd ? ' take ' : ' takes ') + cheese(r.back) : '') + '</span>' + (r.why && r.why.length ? '<span>' + r.why.join(', ') + '</span>' : '') + myBet(f);
  if (f.shown) { const w = f.sides[f.shown.win ? 0 : 1].front; return '<span class="big n">' + (f.shown.tie ? 'A tie! Both roll again' : (w ? w.k : '') + ' wins' + (f.shown.tieFor ? ' the tie' : '')) + '</span>'; }
  if (f.count && f.duel < 2 && f.stage === 'lines') return '<span class="big n">' + f.count[0] + ' against ' + f.count[1] + '</span>';
  return '';
}
function cFight() {
  const f = st.fight, a = st.ask; if (!f) return { pane: '<div class="look"><h2>No fight right now</h2></div><div class="log">' + feed.slice(-14).map(x => '<div class="' + (x.kind || '') + '">' + x.text + '</div>').join('') + '</div>', foot: cBar('fight') };
  if (a && a.type === 'send') return cSend(f, a); const early = !f.sides && !f.result; let body;
  if (early) body = [f.att, f.def].map(crew).join('') + (f.bets && !f.bets.open ? (a && a.type === 'bet' ? '' : '<div class="blist">' + f.bets.cards.map(i => betCard(i)).join('') + '</div>') : betStrip(f)) + (f.team ? cSeen(f) : '');
  else body = betStrip(f) + '<div class="ring">' + sideUI(f, 0) + '<div class="notes" aria-live="polite">' + cMid(f) + f.notes.slice(f.result ? -1 : -2).map(x => '<span>' + x + '</span>').join('') + '</div>' + sideUI(f, 1) + '</div>';
  return { pane: '<div class="fin">' + body + '</div>', foot: cFoot(f, a, early) };
}
function cFoot(f, a, early) {
  const w = st.waiting.filter(x => x !== st.you).map(x => P(x).name); let foot;
  if (a && a.type === 'bet') foot = cBet(a); else if (a && a.type === 'roll') foot = '<div class="fa"><div class="btns">' + btn('roll', 'Roll your dice', 'go rollbtn') + '</div></div>'; else if (a) foot = '<div class="fa">' + askUI(a) + '</div>';
  else if (!w.length && !st.change && !early) foot = '';
  else foot = '<div class="fa wait"><p>' + (early && f.stage === 'bets' ? 'Bets are open. ' : early ? 'Both sides choose in secret. ' : '') + (w.length ? 'Waiting for ' + andList(w) : '&nbsp;') + '</p>' + (st.change ? '<div class="btns" style="max-width:260px">' + btn('change', 'Change my choice', 'low') + '</div>' : '') + '</div>';
  return foot;
}
function cShow() { const s = st.show, any = s.rows.some(r => r.n); return '<h2>Round ' + s.round + ' of ' + st.rounds + '</h2><p class="ln">' + (s.first === st.you ? 'You start.' : P(s.first).name + ' starts.') + '</p>' + (any ? '<div class="income">' + s.rows.map(r => '<div><b>' + Nm(r.id) + '</b><span>' + (r.n ? '+' + r.n + ' ' + wedge : '–') + '</span></div>').join('') + '</div><p class="dim">Cheese from Scavengers</p>' : '<p class="dim">No Scavengers, no extra cheese.</p>'); }

// ---------- help, cards, the end ----------
const clansHelp = () => '<div class="chelp">' + Object.entries(C2.clans).map(([n, c]) => '<div class="' + cClass(n) + '">' + clanIcon(n) + '<p><b>' + n + ': ' + c.name + '.</b> ' + c.long + '</p></div>').join('') + '</div>';
function cDetail() {
  if (ui.menu) return '<h2>Table ' + st.code + '</h2><div class="btns col" style="width:100%">' + btn('clans', 'The five clans') + btn('betlist', 'All the bet cards') + btn('pile', 'My other cards') + btn('log', 'Game log') + btn('tut', 'How to play') + '<a class="btn" href="/log/' + st.code + '" download>Download the game so far</a>' + btn('leave', 'Leave the game', 'low') + btn('close', 'Back to the game', 'go') + '</div><p class="small">' + 'Shared deck: ' + st.deck + ' cards. ' + (shared() ? 'Shared screen connected.' : 'Shared screen: on a TV, tablet or laptop, open ' + location.host + '/tv and type ' + st.code + '.') + ' Version ' + st.version + '.</p>';
  if (ui.clans) return '<h2>The five clans</h2>' + clansHelp() + '<p class="small">Diplomat counts as a rat of every clan.</p><div class="btns">' + btn('close', 'Close') + '</div>';
  if (ui.betlist) return '<h2>The ' + C2.bets.length + ' bet cards</h2><p class="small">A bet costs 1 cheese. If it comes true you get it back, and win what the card pays. If the card names a rat or a duel that never comes, the bet is lost. If the defender gives up, bets that haven’t come true go back.</p><div class="blist all">' + C2.bets.map((_, i) => betCard(i)).join('') + '</div><div class="btns">' + btn('close', 'Close') + '</div>';
  if (ui.pile) { const L = (t, ks, e) => '<h2>' + t + '</h2><div class="opts many">' + (ks.length ? ks.map((k, i) => tile({ id: t + i, k }, 'read')).join('') : '<p>' + e + '</p>') + '</div>'; return L('Your pile', st.pile, 'Empty. Your beaten rats go in when you next need a card.') + L('Beaten rats', st.lost, 'None. They come back next round.') + '<div class="btns">' + btn('close', 'Close') + '</div>'; }
  const o = ui.open, k = o.k; let b = '', why = '';
  if (o.where === 'hand') { const c = st.hand.find(x => x.id === o.id); if (!c) return null; const m = myTurn() && st.ask.menu; if (!m) why = 'You can add this on your turn.'; else if (m.attacks) why = 'Add rats before you attack.'; else if (m.full) why = 'Your army is full: six rats at most.'; else if (!m.play) why = 'That costs a cheese, and you have none.'; else b = '<div class="btns">' + btn('playrat', m.price ? 'Add it for 1 cheese' : 'Add it, free', 'go') + '</div>'; }
  return bigCard(k) + (why ? '<p class="why">' + why + '</p>' : '') + b + '<button class="link" data-act="close">Close</button>';
}
function cEnd() {
  const W = st.winners || [st.winner], s = st.summary, L = st.players.slice().sort((a, b) => W.includes(b.id) - W.includes(a.id) || b.cheese - a.cheese);
  put('app', '<main class="end"><h1>' + (W.length > 1 ? andList(W.map(Nm)) + ' share the win!' : W[0] === st.you ? 'You win!' : P(W[0]).name + ' wins!') + '</h1><table>' + L.map(p => '<tr><td>' + p.name + (p.id === st.you ? ' (you)' : '') + '</td><td>' + p.cheese + ' ' + wedge + '</td></tr>').join('') + '</table><p>' + s.minutes + ' min and ' + s.fights + ' fights. Attackers won ' + s.won + '. Defenders gave up ' + (s.gave === 1 ? 'once' : s.gave + ' times') + '. ' + s.hits + ' of ' + s.bets + ' bets came true.' + (s.half ? ' ' + s.half + ' was ahead half-way.' : '') + '</p><div class="btns col">' + btn('again', 'Play again', 'go') + '<a class="btn" href="/log/' + st.code + '" download>Download the playtest notes</a>' + btn('leave', 'Leave', 'low') + '</div><p class="dim small">Download the notes before you leave: they are not kept.</p></main>');
}

// ---------- tutorial ----------
const TUT2 = [
  { h: 'Most cheese wins', v: () => '<div class="toks">' + wedge.repeat(12) + '</div>', t: '<p>You start with <b>12 cheese</b>. Send your rats to steal more.</p><p>With four players you play <b>5 rounds</b>. Each round, everyone has one turn.</p>' },
  { h: 'Read a rat', v: () => bigCard('Swooper') + '<div class="call"><div>' + claw + '<span><b>Claws:</b> the dice it rolls to attack</span></div><div>' + shield + '<span><b>Shield:</b> the dice it rolls to defend</span></div></div>', t: '<p>Most rats have their clan’s power and one ability of their own. Tap any card in the game to read it.</p>' },
  { h: 'Five clans', v: clansHelp, t: '' },
  { h: 'Every round', v: () => '<ol class="steps"><li><b>Shuffle</b>Your hand and your beaten rats go back into your own pile. Draw 6 of them. (In round 1 you hold all 9.)</li><li><b>Fill up to 3 rats, free</b>This also happens after every fight.</li><li><b>Scavengers pay</b>1 cheese for each one in your army.</li></ol>', t: '<p>Rats still standing stay in your army.</p>' },
  { h: 'Your turn', v: () => '<ol class="steps"><li><b>Add rats</b>1 cheese each, up to 6 in your army.</li><li><b>Buy a new rat</b>1 cheese for one from the shared deck. It is yours for the rest of the game.</li><li><b>Attack once</b>Or end your turn.</li></ol>', t: '' },
  { h: 'Bets first', v: () => '<div class="blist">' + [C2.bets.findIndex(b => b.t === 'A tie'), C2.bets.findIndex(b => b.t.startsWith('Whoever loses'))].map(i => betCard(i)).join('') + '</div>', t: '<p>Two bet cards are turned over. Everyone outside the fight may bet 1 cheese on one of them.</p><p>If it happens, you win what the card pays. The fighters can see your bet, so they may try to spoil it.</p>' },
  { h: 'Then the fight', v: () => '<div class="three" style="--t:96px">' + num('Swooper', 1) + num('Nip', 2) + num('Sniper', 3) + '</div>', t: '<p>Both sides secretly send <b>one to three</b> rats, in order. They needn’t send the same number.</p><p>One against one: the higher total wins and the loser leaves. <b>Ties are rolled again.</b> The winner stays for the next rat.</p>' },
  { h: 'Win, lose or give up', v: () => '<ol class="steps"><li><b>The attack wins</b>Steal 2 cheese, and 1 more for each rat still standing.</li><li><b>The defender gives up</b>At any time. It costs 5 cheese, but the rats still standing are safe.</li><li><b>The attacker goes home</b>At any time. Nothing is stolen.</li></ol>', t: '<p>All beaten rats leave your army. They are back in your pile next round.</p>' },
];
