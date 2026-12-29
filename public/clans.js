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
const betText = i => C2.bets[i].t, pays = i => 'pays ' + C2.bets[i].p;
const betCard = (i, act, on, tag) => '<' + (act ? 'button data-act="' + act + '" data-id="' + tag + '"' + (on ? ' aria-pressed="true"' : '') : 'div') + ' class="bcard' + (on ? ' on' : '') + '"><span>' + betText(i) + '</span><b>+' + C2.bets[i].p + wedge + '</b></' + (act ? 'button' : 'div') + '>';

const modePick = (m, act) => '<div class="modes" role="radiogroup" aria-label="Which game">' + [['clans', 'Clans and bets', 'New to test. 3 to 8 players: five clans, bet cards, most cheese wins.'], ['classic', 'Classic', '3 to 6 players: Mystery cards, first to 9 cheese.']].map(([k, n, t]) => '<button role="radio" aria-checked="' + (m === k) + '" data-act="' + act + '" data-id="' + k + '" class="' + (m === k ? 'on' : '') + '"><b>' + n + '</b><span>' + t + '</span></button>').join('') + '</div>';

// ---------- the table ----------
const cTop = () => '<b>' + (st.round ? 'Round ' + st.round + ' of ' + st.rounds : 'Getting ready') + '</b>' + (shared() ? viewLink() : '<span class="dim small">Shared deck ' + st.deck + '</span>');
function cActions() {
  const m = st.ask.menu, M = me();
  if (ui.mode === 'attack') return '<div class="act"><p>' + (ui.target ? 'You choose your rats after the bets.' : 'Tap a player to attack.') + '</p><div class="btns">' + btn('cancel', 'Back', 'low') + btn('attack2', ui.target ? 'Attack ' + P(ui.target).name : 'Attack', 'go', ui.target ? '' : 'disabled') + '</div></div>';
  if (m.attacks) return '<div class="act"><p>You may attack once more.</p><div class="btns">' + btn('stop', 'End turn', 'low') + btn('mode', 'Attack again', 'go', m.attack ? '' : 'disabled') + '</div></div>';
  const more = m.full ? 'Your army is full.' : !st.hand.length ? 'Your hand is empty.' : m.play ? (m.price ? 'Tap a rat in your hand to add it for 1 cheese.' : 'Tap a rat in your hand: this one is free.') : 'You have no cheese for more rats.';
  return '<div class="act"><p>Your turn. ' + more + (m.attack ? ' Then attack.' : ' You can’t attack anyone.') + '</p><div class="btns tight">' + (m.undo ? btn('undo', 'Undo', 'undo', 'aria-label="Undo ' + m.undo + '"') : '') + btn('buy', 'New rat 1' + wedge, 'low', m.buy ? 'aria-label="Buy a new rat for 1 cheese"' : 'disabled') + btn('stop', 'End', 'low', 'aria-label="End your turn"') + btn('mode', 'Attack', 'go', m.attack ? '' : 'disabled') + '</div></div>';
}
const cPlaceNote = a => (a.why === 'burrow' ? 'It joins you at once.' : a.why === 'refill' ? 'After every fight your army is filled up to three.' : (a.why === 'setup' ? 'Your other rats stay in your hand. ' : 'Your beaten rats are back in your pile. ') + 'Then each Scavenger in your army brings 1 cheese.');
function cArmyNow() { const A = me().army; return A.length ? '<p class="small">Already in your army: ' + A.map(c => c.k).join(', ') + '.</p>' : ''; }

// ---------- a fight ----------
const crew = id => { const p = P(id); return '<section class="crew"><div class="sh"><b>' + Nm(id) + '</b><span>' + (id === st.fight.att ? 'attacking' : 'defending') + ', ' + p.cheese + ' cheese</span></div><div class="army">' + p.army.map(c => tile(c, 'read')).join('') + '</div></section>'; };
function betStrip(f) {
  const b = f.bets; if (!b || !b.open) return ''; const L = Object.entries(b.on); if (!L.length) return '<div class="bets"><p>Nobody bet.</p></div>';
  return '<div class="bets">' + b.cards.map((i, j) => { const who = L.filter(([, x]) => x === j).map(([id]) => Nm(id)); return who.length ? '<p class="' + (b.done ? (b.done[j] ? 'yes' : 'no') : '') + '"><b>' + andList(who) + '</b> ' + (who.length === 1 && who[0] !== 'You' ? 'bets' : 'bet') + ': ' + betText(i) + ' <span>' + (b.done ? (b.done[j] ? 'Yes! +' + C2.bets[i].p : b.back ? 'Bet back' : 'No') : pays(i)) + '</span></p>' : ''; }).join('') + '</div>';
}
function cSend(a) {
  const n = ui.sel.length, z = a.side, trap = badTrap(ui.sel), few = a.max < 3;
  return '<div class="fa"><h2>' + (z ? 'Who defends?' : 'Who attacks?') + '</h2><p class="small">' + (few ? (a.doorman ? 'Doorman: two rats a side at most. ' : 'Send up to ' + ['no', 'one rat', 'two rats'][a.max] + '. ') : 'Send one to three rats, in the order they will fight. ') + (trap ? '<b>A trap does nothing in first place.</b>' : z ? 'If you lose, they steal 3 to 5 cheese. If you give up, they take ' + a.price + ', but your rats are safe.' : 'If you win, you steal 2 cheese and 1 more for each rat still standing.') + '</p><div class="opts" data-keep="o" style="--t:72px;gap:7px">' + me().army.map(c => tile(c, a.able.includes(c.id) ? 'sel' : null, { on: place(c.id), no: !a.able.includes(c.id) })).join('') + '</div>' + (ui.text ? '<div class="txt">' + words(ui.text) + '</div>' : '') + '<div class="btns">' + (z ? btn('giveup', 'Give up ' + a.price + ' cheese', 'low') : '') + btn('defend', n ? (z ? 'Defend with ' : 'Attack with ') + n : 'Choose a rat', 'go', n ? '' : 'disabled') + '</div></div>';
}
function cBet(a) { return '<div class="fa"><h2>Bet 1 cheese?</h2><p class="small">Choose what will happen in this fight. If it does, you get your cheese back and win what the card pays.</p><div class="blist">' + a.cards.map((i, j) => betCard(i, 'betpick', ui.num === j, j)).join('') + '</div><div class="btns">' + btn('nobet', 'No bet', 'low') + btn('bet', 'Bet', 'go', ui.num == null ? 'disabled' : '') + '</div></div>'; }
function cMid(f) {                      // the words between the two sides
  const r = f.result, A = Nm(f.att), D = Nm(f.def), ys = f.att === st.you, yd = f.def === st.you;
  if (r) return '<span class="big' + (r.won || r.gave ? '' : ' n') + '">' + (r.gave ? (r.chose ? D + (yd ? ' give up. ' : ' gives up. ') : '') + A + (ys ? ' take ' : ' takes ') + cheese(r.n) : r.won ? A + (ys ? ' win and steal ' : ' wins and steals ') + cheese(r.n) : r.fled ? A + (ys ? ' go home' : ' goes home') : D + (yd ? ' hold!' : ' holds!')) + (r.back ? ', ' + D + (yd ? ' take ' : ' takes ') + cheese(r.back) : '') + '</span>' + (r.why && r.why.length ? '<span>' + r.why.join(', ') + '</span>' : '');
  if (f.shown) { const w = f.sides[f.shown.win ? 0 : 1].front; return '<span class="big n">' + (f.shown.tie ? 'A tie! Both roll again' : (w ? w.k : '') + ' wins' + (f.shown.tieFor ? ' the tie' : '')) + '</span>'; }
  if (f.count && f.duel < 2 && f.stage === 'lines') return '<span class="big n">' + f.count[0] + ' against ' + f.count[1] + '</span>';
  return '';
}
function cFight() {
  if (mini()) return miniFight();
  const f = st.fight, a = st.ask, early = !f.sides && !f.result; let body;
  if (early) body = '<div class="crews">' + [f.att, f.def].filter(id => !(a && a.type === 'send' && id === st.you)).map(crew).join('') + '</div>' + (f.bets && !f.bets.open ? (a && a.type === 'bet' ? '' : '<div class="blist">' + f.bets.cards.map(i => betCard(i)).join('') + '</div>') : betStrip(f)) + (f.team ? '<p class="seen">Lighthouse sees them coming: ' + f.team.map((c, i) => (i + 1) + ' ' + c.k).join(', ') + '.</p>' : '');
  else body = '<div class="ring">' + sideUI(f, 0) + '<div class="notes" aria-live="polite">' + cMid(f) + f.notes.slice(f.result ? -1 : -2).map(x => '<span>' + x + '</span>').join('') + '</div>' + sideUI(f, 1) + '</div>' + betStrip(f);
  return '<div class="inn"><div class="clock"><i></i></div><h2>' + (f.att === st.you ? 'You attack ' + P(f.def).name : P(f.att).name + ' attacks ' + nm(f.def)) + '</h2>' + body + '</div>' + cFoot(f, a, early);
}
function cFoot(f, a, early) {
  const w = st.waiting.filter(x => x !== st.you).map(x => P(x).name); let foot;
  if (a && a.type === 'bet') foot = cBet(a); else if (a && a.type === 'send') foot = cSend(a); else if (a && a.type === 'roll') foot = '<div class="fa"><div class="btns">' + btn('roll', 'Roll your dice', 'go rollbtn') + '</div></div>'; else if (a) foot = '<div class="fa">' + askUI(a) + '</div>';
  else foot = '<div class="fa wait"><p>' + (early && f.stage === 'bets' ? 'Bets are open. ' : early ? 'Both sides choose in secret. ' : '') + (w.length ? 'Waiting for ' + andList(w) : '&nbsp;') + '</p>' + (st.change ? '<div class="btns" style="max-width:260px">' + btn('change', 'Change my choice', 'low') + '</div>' : '') + '</div>';
  return foot;
}
function cShow() { const s = st.show, any = s.rows.some(r => r.n); return '<h2>Round ' + s.round + ' of ' + st.rounds + '</h2><p class="ln">' + (s.first === st.you ? 'You start.' : P(s.first).name + ' starts.') + '</p>' + (any ? '<div class="income">' + s.rows.map(r => '<div><b>' + Nm(r.id) + '</b><span>' + (r.n ? '+' + r.n + ' ' + wedge : '–') + '</span></div>').join('') + '</div><p class="dim">Cheese from Scavengers</p>' : '<p class="dim">No Scavengers, no extra cheese.</p>'); }

// ---------- help, cards, the end ----------
const clansHelp = () => '<div class="chelp">' + Object.entries(C2.clans).map(([n, c]) => '<div class="' + cClass(n) + '">' + clanIcon(n) + '<p><b>' + n + ': ' + c.name + '.</b> ' + c.long + '</p></div>').join('') + '</div>';
function cDetail() {
  if (ui.menu) return '<h2>Table ' + st.code + '</h2><div class="btns col" style="width:100%">' + btn('clans', 'The five clans') + btn('betlist', 'All the bet cards') + btn('pile', 'My other cards') + btn('tut', 'How to play') + '<a class="btn" href="/log/' + st.code + '" download>Download the game so far</a>' + btn('leave', 'Leave the game', 'low') + btn('close', 'Back to the game', 'go') + '</div><p class="small">' + (shared() ? 'Shared screen connected.' : 'Shared screen: on a TV, tablet or laptop, open ' + location.host + '/tv and type ' + st.code + '.') + ' Version ' + st.version + '.</p>';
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
  { h: 'Every round', v: () => '<ol class="steps"><li><b>Shuffle</b>Your hand and your beaten rats go back into your own pile. Draw 6.</li><li><b>Fill up to 3 rats, free</b>This also happens after every fight.</li><li><b>Scavengers pay</b>1 cheese for each one in your army.</li></ol>', t: '<p>Rats still standing stay in your army.</p>' },
  { h: 'Your turn', v: () => '<ol class="steps"><li><b>Add rats</b>1 cheese each, up to 6 in your army.</li><li><b>Buy a new rat</b>1 cheese for one from the shared deck. It is yours for the rest of the game.</li><li><b>Attack once</b>Or end your turn.</li></ol>', t: '' },
  { h: 'Bets first', v: () => '<div class="blist">' + [C2.bets.findIndex(b => b.t === 'A tie'), C2.bets.findIndex(b => b.t.startsWith('Whoever loses'))].map(i => betCard(i)).join('') + '</div>', t: '<p>Two bet cards are turned over. Everyone outside the fight may bet 1 cheese on one of them.</p><p>If it happens, you win what the card pays. The fighters can see your bet, so they may try to spoil it.</p>' },
  { h: 'Then the fight', v: () => '<div class="three" style="--t:96px">' + num('Swooper', 1) + num('Nip', 2) + num('Sniper', 3) + '</div>', t: '<p>Both sides secretly send <b>one to three</b> rats, in order. They needn’t send the same number.</p><p>One against one: the higher total wins and the loser leaves. <b>Ties are rolled again.</b> The winner stays for the next rat.</p>' },
  { h: 'Win, lose or give up', v: () => '<ol class="steps"><li><b>The attack wins</b>Steal 2 cheese, and 1 more for each rat still standing.</li><li><b>The defender gives up</b>At any time. It costs 5 cheese, but the rats still standing are safe.</li><li><b>The attacker goes home</b>At any time. Nothing is stolen.</li></ol>', t: '<p>All beaten rats leave your army. They are back in your pile next round.</p>' },
];
