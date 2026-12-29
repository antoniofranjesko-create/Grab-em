// "Clans and bets": the table. Rules v0.16. Built like ../engine.js: one long generator that stops at every `yield`,
// either for questions ("asks") or for a short pause so people can see what happened.
'use strict';
const cfg = require('./config'), C = require('./cards'), F = require('./fight'), K = require('./bets'), E0 = require('../engine');
const { advance, pause, choose, number, yesNo, shuffle, cheeses, list, COUNT, say, byId, askFor, resume, answer, changeable, reopen } = E0;
const RAT = C.rats, BETS = C.bets, rnd = F.rnd;
const from = (g, p) => { const i = g.players.indexOf(p); return g.players.map((_, k) => g.players[(i + k) % g.players.length]); };
const most = g => Math.max(...g.players.map(p => p.cheese)), up = (p, k) => p.army.some(c => c.k === k), face = c => ({ id: c.id, k: c.k }), one = (r, p) => r[p.id][0];
const S = (n, one, many) => n + ' ' + (n === 1 ? one : many || one + 's');

function newGame(seats, o) {
  o = o || {}; let n = 0; const deck = [], N = seats.length;
  for (const k of Object.keys(RAT)) for (let i = 0; i < (RAT[k].copies || 1); i++) deck.push({ k });
  shuffle(deck); for (const c of deck) c.id = 'c' + (++n);
  const start = cfg.startCheese[N] || cfg.startUsual, deal = cfg.deal[N] || cfg.dealUsual, rounds = o.rounds || cfg.rounds[N];
  const g = {
    mode: 'clans', cfg, deck, betDeck: [], betPile: [], players: seats.map(s => ({ id: s.id, name: s.name, bot: !!s.bot, cheese: start, hand: [], army: [], pile: [], lost: [], free: false })),
    round: 0, rounds, turn: null, turns: 0, phase: 'setup', asks: [], got: {}, pause: null, fight: null, show: null, t: null, feed: [], winner: null, winners: [], seq: 0, askSeq: 0, fightSeq: 0,
    started: Date.now(), rec: { turns: [], fights: [], cheese: [], half: null, played: {}, income: {} },
  };
  shuffle(g.players); g.players[N - 1].cheese += cfg.lastExtra; for (const p of g.players) p.pile = deck.splice(0, deal);
  g.gen = run(g); advance(g); return g;
}

// ---------- cards moving about ----------
function own(p) { if (!p.pile.length && p.lost.length) { p.pile = shuffle(p.lost); p.lost = []; } return p.pile.pop() || null; }
function top(g) { if (g.t) g.t.seal = true; return g.deck.pop() || null; }
function take(p, c, quiet) { c.isNew = !quiet; p.hand.push(c); }
function leave(p, c) { const i = p.army.indexOf(c); if (i >= 0) p.army.splice(i, 1); }
function put(p, id) { const c = p.hand.find(q => q.id === id); p.hand.splice(p.hand.indexOf(c), 1); delete c.isNew; p.army.push(c); return c; }
const nextBet = g => { if (!g.betDeck.length) g.betDeck = shuffle(BETS.map((_, i) => i).filter(i => !(g.fight && g.fight.bets && g.fight.bets.cards.includes(i)))); return g.betDeck.pop(); };

function place(p, n, why, title, secs) {
  return { who: p.id, type: 'place', why, title, n, secs, check(a) { if (!Array.isArray(a) || a.length !== n || new Set(a).size !== n) throw 'Choose ' + (n === 1 ? 'a rat.' : n + ' rats.'); for (const id of a) if (!p.hand.some(c => c.id === id)) throw 'Choose rats from your hand.'; return a; } };
}
// Everyone with fewer than three rats is filled up to three, free.
function* fill(g, who, why) {
  const Q = []; for (const p of who) { const n = cfg.free - p.army.length; if (n <= 0) continue; for (let i = 0; p.hand.length < n && i < 40; i++) { const c = own(p); if (!c) break; take(p, c); } if (p.hand.length) Q.push([p, Math.min(n, p.hand.length)]); }
  if (!Q.length) return; if (g.t) g.t.seal = true;
  const ask = Q.filter(([p, n]) => p.hand.length > n), r = ask.length ? yield ask.map(([p, n]) => place(p, n, why, why === 'setup' ? 'Choose your first ' + COUNT[n] + ' rats' : 'Put ' + (n === 1 ? 'a rat' : COUNT[n] + ' rats') + ' in your army, free', why === 'setup' ? cfg.setupSeconds : cfg.roundSeconds)) : {};
  const In = Q.map(([p, n]) => [p, (r[p.id] || p.hand.slice(0, n).map(c => c.id)).map(id => put(p, id))]);        // everyone's rats go down together
  for (const [p, L] of In) { say(g, p.name + ' adds ' + list(L.map(c => c.k)) + '.'); for (const c of L) yield* arrive(g, p, c); }
}
// "When played": it works however a rat joins your army.
function* arrive(g, p, c) {
  const r = RAT[c.k]; g.rec.played[c.k] = (g.rec.played[c.k] || 0) + 1;
  if (r.plus && p.hand.length && p.army.length < cfg.cap) { const x = (yield [choose(p, 'plus', c.k + ': play another rat free', p.hand.map(face), { min: 0, skip: 'Not now' })])[p.id][0]; if (x) { const d = put(p, x); say(g, c.k + ' brings ' + d.k + ' along.'); yield* arrive(g, p, d); } return; }
  if (r.draw) { if (g.t) g.t.seal = true; let n = 0; for (let i = 0; i < r.draw; i++) { const x = own(p); if (x) { take(p, x); n++; } } if (n) say(g, p.name + '’s ' + c.k + ' draws ' + S(n, 'card') + '.'); return; }
  switch (c.k) {
    case 'Drill Sergeant': p.free = true; break;
    case 'Recruiter': { const x = top(g); if (x) { take(p, x); say(g, p.name + '’s Recruiter finds a new rat.'); } break; }
    case 'Lookout': { const T = []; for (let i = 0; i < 3; i++) { const x = top(g); if (x) T.push(x); } if (!T.length) break; const id = one(yield [choose(p, 'lookout', 'Lookout: take one rat', T.map(face), { note: 'It is yours to keep. The others go back on top.' })], p); for (const x of T.reverse()) if (x.id === id) take(p, x); else g.deck.push(x); say(g, p.name + '’s Lookout finds a new rat.'); break; }
    case 'Nip': case 'Tuck': { const o = c.k === 'Nip' ? 'Tuck' : 'Nip'; for (const L of [g.deck, p.pile, p.lost]) { const i = L.findIndex(q => q.k === o); if (i >= 0) { if (g.t) g.t.seal = true; take(p, L.splice(i, 1)[0]); shuffle(L); say(g, p.name + ' finds ' + o + '.'); break; } } break; }
    case 'Blind Mouse': { let n = 0; for (const x of p.hand.filter(q => q.k === 'Blind Mouse')) if (p.army.length < cfg.cap) { put(p, x.id); n++; } if (n) say(g, S(n, 'more Blind Mouse', 'more Blind Mice') + ' joins ' + p.name + '.'); break; }
    case 'Spy': { const T = from(g, p).slice(1).filter(q => q.hand.length); if (!T.length) break; const q = byId(g, one(yield [choose(p, 'spy', 'Spy: whose hand do you take a card from?', T.map(x => ({ id: x.id })), { kind: 'player', note: 'You get a random rat, yours to keep.' })], p)); if (!q.hand.length) break; if (g.t) g.t.seal = true; const [x] = q.hand.splice(rnd(q.hand.length) - 1, 1); take(p, x); say(g, p.name + '’s Spy takes a rat from ' + q.name + '’s hand.'); break; }
  }
}

// ---------- the game ----------
function* run(g) {
  const n = g.players.length; say(g, 'Everyone has ' + cheeses(g.players[0].cheese) + '. ' + (cfg.lastExtra ? g.players[n - 1].name + ' plays last and has ' + cfg.lastExtra + ' more. ' : '') + 'After ' + g.rounds + ' rounds, the most cheese wins.');
  for (g.round = 1; g.round <= g.rounds; g.round++) {
    g.phase = 'setup'; g.t = null; g.turn = null; const order = from(g, g.players[(g.round - 1) % n]); g.first = order[0].id;
    say(g, 'Round ' + g.round + ' of ' + g.rounds + '.', 'turn');
    for (const p of g.players) { p.pile = shuffle([...p.pile, ...p.hand, ...p.lost]); p.hand = []; p.lost = []; p.free = false; for (let i = 0; i < (g.round > 1 ? cfg.hand : cfg.handFirst); i++) { const c = p.pile.pop(); if (c) take(p, c, true); } }
    if (g.round > 1) say(g, 'Everyone shuffles their beaten rats and hand back into their own pile and draws ' + cfg.hand + ' of their own cards.');
    yield* fill(g, order, g.round === 1 ? 'setup' : 'round');
    const rows = order.map(p => { const k = F.income(p.army.map(c => c.k)); p.cheese += k; g.rec.income[p.name] = (g.rec.income[p.name] || 0) + k; return { id: p.id, n: k }; });
    for (const w of rows) if (w.n) say(g, byId(g, w.id).name + '’s Scavengers bring ' + cheeses(w.n) + '.');
    g.show = { n: ++g.seq, round: g.round, first: order[0].id, rows, lines: [] }; yield pause(rows.some(w => w.n) ? 2600 : 1700); g.show = null;
    g.phase = 'play'; for (const p of order) yield* turn(g, p);
    if (g.round === Math.floor(g.rounds / 2)) { const m = most(g), L = g.players.filter(p => p.cheese === m); if (L.length === 1) g.rec.half = { player: L[0].name, round: g.round }; }
  }
  g.round = g.rounds; const m = most(g); let L = g.players.filter(p => p.cheese === m); const a = Math.max(...L.map(p => p.army.length)), tie = L.length > 1; L = L.filter(p => p.army.length === a);
  g.winners = L.map(p => p.id); g.winner = g.winners[0]; g.phase = 'over'; g.turn = null; g.fight = g.show = null; g.ended = Date.now();
  say(g, list(L.map(p => p.name)) + (L.length > 1 ? ' share the win' : ' wins') + ' with ' + cheeses(m) + (tie && L.length === 1 ? ' and the most rats' : '') + '!', 'win');
}

const fightersFor = (g, p, q) => p.army.filter(c => RAT[c.k].atk[0] > 0 && (c.k !== 'Kingslayer' || q.cheese >= most(g))), canDefend = q => q.army.filter(c => RAT[c.k].def[0] > 0);
const whyNot = (g, p, q) => (!q || q === p ? 'Choose who to attack.' : !q.cheese ? 'No cheese to steal' : !fightersFor(g, p, q).length ? 'You have no rat that can attack them' : null);
const targets = (g, p) => g.players.filter(q => q !== p && !whyNot(g, p, q));
const canAttack = (g, p) => (g.t.can || g.t.credit > 0) && targets(g, p).length > 0;
const cost = p => (p.free ? 0 : cfg.ratPrice);
function menu(g, p) {
  const t = g.t, early = !t.attacks, room = p.army.length < cfg.cap;
  return { play: early && room && p.hand.length > 0 && p.cheese >= cost(p), price: cost(p), full: !room, buy: early && p.cheese >= cfg.cardPrice && g.deck.length > 0, attack: canAttack(g, p), attacks: t.attacks, stop: true, undo: t.back.length && t.undos < cfg.undos ? t.back[t.back.length - 1].what : null };
}
function turnAsk(g, p) {
  return { who: p.id, type: 'turn', secs: null, menu: menu(g, p), check(a) {
    a = a || {}; const m = menu(g, p), c = p.hand.find(q => q.id === a.id);
    switch (a.do) {
      case 'rat': if (g.t.attacks) throw 'Add rats before you attack.'; if (m.full) throw 'Your army is full: six rats at most.'; if (!c) throw 'Choose a rat from your hand.'; if (!m.play) throw 'That costs a cheese, and you have none.'; return { do: 'rat', id: c.id };
      case 'buy': if (!m.buy) throw g.t.attacks ? 'Buy cards before you attack.' : !g.deck.length ? 'The shared deck is empty.' : 'That costs a cheese, and you have none.'; return { do: 'buy' };
      case 'attack': { if (!m.attack) throw 'You can’t attack now.'; const q = byId(g, a.target), w = whyNot(g, p, q); if (w) throw w; return { do: 'attack', target: q.id }; }
      case 'undo': if (!m.undo) throw 'There is nothing to undo.'; return { do: 'undo' };
      case 'stop': return { do: 'stop' };
    }
    throw 'Choose what to do.';
  } };
}
function snapshot(g, what) { const { log, back, undos, seal, left, ...t } = g.t; return { what, players: g.players.map(p => ({ hand: p.hand.map(c => [c, !!c.isNew]), army: [...p.army], pile: [...p.pile], lost: [...p.lost], cheese: p.cheese, free: p.free })), deck: [...g.deck], t: { ...t }, bought: log.bought, played: [...log.played], counts: { ...g.rec.played } }; }
function restore(g, u) { g.players.forEach((p, i) => { const s = u.players[i]; p.hand = s.hand.map(([c, n]) => { c.isNew = n; return c; }); p.army = s.army; for (const c of p.army) delete c.isNew; p.pile = s.pile; p.lost = s.lost; p.cheese = s.cheese; p.free = s.free; }); g.deck = u.deck; Object.assign(g.t, u.t); g.t.log.played = u.played; g.t.log.bought = u.bought; g.rec.played = u.counts; }

function* turn(g, p) {
  g.turn = p.id; g.turns++; for (const c of p.hand) c.isNew = false;
  const log = { turn: g.turns, round: g.round, player: p.name, bot: p.bot, at: Math.round((Date.now() - g.started) / 1000), played: [], bought: 0, attacks: 0 }, t = g.t = { attacks: 0, credit: 0, coffee: false, can: true, left: cfg.turnSeconds, back: [], undos: 0, seal: false, log }; g.rec.turns.push(log);
  say(g, p.name + '’s turn.', 'turn');
  for (;;) {
    const a = (yield [turnAsk(g, p)])[p.id];
    if (a.do === 'undo') { const u = t.back.pop(); restore(g, u); t.undos++; say(g, p.name + ' takes back ' + u.what + '.', 'undo'); }
    else if (a.do === 'rat') { const u = snapshot(g, p.hand.find(q => q.id === a.id).k), n = cost(p); t.seal = false; p.cheese -= n; p.free = false; const c = put(p, a.id); log.played.push(c.k); say(g, p.name + (n ? ' pays 1 cheese and adds ' : ' adds ') + c.k + (n ? '.' : ', free.')); yield* arrive(g, p, c); if (t.seal) t.back = []; else t.back.push(u); }
    else if (a.do === 'buy') { p.cheese -= cfg.cardPrice; const c = top(g); take(p, c); log.bought++; t.back = []; say(g, p.name + ' pays 1 cheese for a new rat.'); }
    else if (a.do === 'attack') { t.back = []; yield* attack(g, p, byId(g, a.target)); if (!canAttack(g, p)) break; }
    else break;
  }
  log.secs = Math.round((Date.now() - g.started) / 1000) - log.at; g.rec.cheese.push(g.players.map(q => q.cheese));
}

// ---------- a fight ----------
const sideFor = (p, line) => ({ home: p.army.filter(c => !line.includes(c)).map(c => c.k), cheese: p.cheese });
function sendAsk(g, w, z, able, max, extra) {
  return Object.assign({ who: w.id, type: 'send', side: z, able: able.map(c => c.id), max: Math.min(max, able.length), secs: cfg.defendSeconds, check(a) { const L = [...new Set([].concat(a || []))]; if (L.some(id => !able.some(c => c.id === id))) throw z ? 'That rat can’t defend.' : 'That rat can’t attack.'; if (L.length > max) throw 'You can send ' + COUNT[max] + ' at most.'; if (!z && !L.length) throw 'Choose which rats attack.'; return L; } }, extra);
}
function* attack(g, p, q) {
  const t = g.t; t.attacks++; t.log.attacks++; if (t.can) t.can = false; else t.credit--;
  const f = g.fight = { n: ++g.fightSeq, att: p.id, def: q.id, stage: 'bets', team: null, bets: null, lines: null, count: null, duel: 0, X: null, notes: [], roll: [false, false], result: null, scout: up(q, 'Lighthouse'), met: {}, gone: [[], []] };
  const rec = { turn: g.turns, round: g.round, attacker: p.name, defender: q.name, duels: 0, lostA: 0, lostD: 0 }; g.rec.fights.push(rec); const note = s => { f.notes.push(s); say(g, s); }; say(g, p.name + ' attacks ' + q.name + '.', 'fight');
  const team0 = fightersFor(g, p, q), max = up(q, 'Doorman') ? 2 : cfg.fighters, able = canDefend(q), vault = up(q, 'Vault Keeper');
  const R = { won: false, fled: false, gave: false, sent: [0, 0], lost: [0, 0], ties: 0, traps: 0, backup: 0, stole: 0, duels: [] };

  // two bet cards, before anyone knows who will fight
  const crowd = from(g, p).filter(w => w !== p && w !== q && w.cheese >= cfg.bet);
  if (crowd.length) {
    f.bets = { cards: [], on: {}, open: false, done: null }; for (let i = 0; i < cfg.betCards; i++) f.bets.cards.push(nextBet(g));
    const r = yield crowd.map(w => ({ who: w.id, type: 'bet', cards: f.bets.cards, secs: cfg.betSeconds, check(a) { if (a == null || a === -1) return -1; if (!Number.isInteger(a) || a < 0 || a >= f.bets.cards.length) throw 'Choose a bet, or no bet.'; return a; } }));
    for (const w of crowd) { const i = r[w.id]; if (i >= 0) { w.cheese -= cfg.bet; f.bets.on[w.id] = i; say(g, w.name + ' bets: ' + BETS[f.bets.cards[i]].t + '.', 'bet'); } }
    f.bets.open = true; rec.bets = Object.entries(f.bets.on).map(([id, i]) => ({ player: byId(g, id).name, on: BETS[f.bets.cards[i]].t })); rec.offered = f.bets.cards.map(i => BETS[i].t);
  }

  // both sides choose in secret, at the same time (Lighthouse: the defender sees the attackers first)
  f.stage = 'send'; const askA = sendAsk(g, p, 0, team0, max, { doorman: max < cfg.fighters }), askD = sendAsk(g, q, 1, able, max, { doorman: max < cfg.fighters, price: Math.min(q.cheese, cfg.giveUp - (vault ? 1 : 0)) });
  let got = {}; if (f.scout && able.length) { got = yield [askA]; f.team = got[p.id].map(id => face(p.army.find(c => c.id === id))); Object.assign(got, yield [askD]); } else got = yield able.length ? [askA, askD] : [askA];
  const team = got[p.id].map(id => p.army.find(c => c.id === id)), D = (got[q.id] || []).map(id => q.army.find(c => c.id === id)); f.team = team.map(face); rec.send = team.map(c => c.k); rec.defend = D.map(c => c.k); R.sent = [team.length, D.length];
  const pay = (a, b, n) => { n = Math.max(0, Math.min(n, a.cheese)); a.cheese -= n; b.cheese += n; return n; };
  const giveUp = () => { R.gave = true; R.stole = cfg.giveUp; const n = pay(q, p, cfg.giveUp - (up(q, 'Vault Keeper') ? 1 : 0)); f.result = { gave: true, chose: able.length > 0, n, why: up(q, 'Vault Keeper') ? ['Vault Keeper saves 1'] : [] }; rec.result = able.length ? 'gave up' : 'nobody could defend'; rec.stole = n; say(g, able.length ? q.name + ' gives up and loses ' + cheeses(n) + '.' : q.name + ' has nobody to defend and loses ' + cheeses(n) + '.', 'steal'); };
  const burrow = []; let more = false;

  if (!D.length) { f.stage = 'end'; giveUp(); } else {
    const X = f.X = F.begin(F.side(team, sideFor(p, team)), F.side(D, sideFor(q, D)), true), [A, B] = X.s, card = {}; for (const c of [...team, ...D]) card[c.id] = c;
    const seeBets = () => { if (f.bets) f.bets.hit = f.bets.cards.map((i, j) => !!(f.bets.hit && f.bets.hit[j]) || K.early(i, { ...R, lost: [A.lost, B.lost] })); };      // a bet that has already come true
    f.stage = 'lines'; f.count = [A.sent, B.sent]; say(g, p.name + ' sends ' + COUNT[A.sent] + ', ' + q.name + ' sends ' + COUNT[B.sent] + '.');
    let double = false; if (D.some(c => c.k === 'Double Down')) { double = (yield [yesNo(q, 'double', 'Double Down?', 'Double down', 'Not this time', 'Win and you take 2 cheese from ' + p.name + '. Lose and they steal 1 extra.')])[q.id]; if (double) note(q.name + ' doubles down!'); }
    yield pause(1500);
    const dug = F.tunnel(X); if (dug) { f.met[dug.id] = true; f.gone[1].push({ id: dug.id, k: dug.k, how: 'home' }); note('Tunneller digs past ' + dug.k + '.'); yield pause(1200); }

    const out = function* (ev) {
      for (const { z, r, how, why, rob, curse } of ev) {
        const w = z ? q : p, c = card[r.id]; if (how === 'back') { note((why === 'Medic' ? 'Medic saves ' + r.k : 'Nine Lives has another go') + ': it goes to the back of the line.'); continue; } f.gone[z].push({ id: r.id, k: r.k, how }); if (z) rec.lostD++; else rec.lostA++;
        if (how === 'home') { note(r.k + ' goes back to ' + w.name + '’s army.'); if (curse) note(r.k + '’s revenge: −' + curse + ' to the winner’s total for the rest of this fight.'); continue; }
        leave(w, c); const to = rob ? (z ? p : q) : w; to.lost.push(c); say(g, w.name + '’s ' + r.k + ' is beaten' + (why === 'Kamikaze' ? ' after its duel' : why === 'Landmine' ? ' by the Landmine' : '') + '.'); if (rob) note('Grave Robber keeps ' + r.k + ' for ' + to.name + '.'); if (curse) note(r.k + '’s revenge: −' + curse + ' to the winner’s total for the rest of this fight.');
        if (RAT[r.k].pay) { const o = z ? p : q, n = pay(o, w, RAT[r.k].pay); if (n) note(r.k + ': ' + o.name + ' pays ' + w.name + ' ' + cheeses(n) + '.'); }
        if (r.k === 'Big Burrow') burrow.push(w);
      }
      const asks = []; for (const z of new Set(ev.filter(e => e.how !== 'back').map(e => e.z))) {        // Backup
        const w = z ? q : p, S0 = X.s[z], home = w.army.filter(c => !card[c.id] && (z ? RAT[c.k].def : RAT[c.k].atk)[0] > 0 && (z || c.k !== 'Kingslayer' || team0.includes(c)));
        if (F.backupReady(S0, home)) asks.push(choose(w, 'backup', 'Backup: send another rat?', home.map(face), { min: 0, skip: 'Not now', note: 'It joins at the back of your line, with +' + cfg.bonus + ' to its total. Once a fight.' }));
      }
      if (asks.length) { const r = yield asks; for (const a of asks) { const id = r[a.who][0]; if (!id) continue; const w = byId(g, a.who), z = w === q ? 1 : 0, c = w.army.find(x => x.id === id); card[id] = c; F.join(X.s[z], c); R.backup++; note('Backup! ' + c.k + ' joins ' + w.name + '’s line.'); yield pause(900); } }
    };
    while (A.line.length && B.line.length) {
      f.duel++; rec.duels++; f.tries = 0; f.roll = [false, false]; f.shown = null; if (f.duel > 1) f.notes = []; const a = A.line[0], b = B.line[0]; f.met[a.id] = f.met[b.id] = true; f.pair = [a, b]; for (const Z of X.s) Z.dice = Z.total = Z.parts = null; f.stage = 'face';
      const traps = F.face(X), boom = F.trapIs(X, 0, 'boom') || F.trapIs(X, 1, 'boom'); let hot = false;
      for (const [z, w, o] of [[0, p, q], [1, q, p]]) { const k = traps[z]; if (!k) continue; R.traps++; hot = true; note(k + '! ' + { zero: o.name + '’s highest die will count as 0.', half: o.name + '’s total will be halved.', pay: o.name + ' pays 1 cheese.', boom: 'Both rats are beaten.' }[RAT[k].trap]); if (RAT[k].trap === 'pay') pay(o, w, 1); }
      if (f.duel > 1) yield pause(hot ? 1500 : 500);
      if (boom) { R.duels.push({ blast: true, pa: a.pos, pb: b.pos }); yield* out(F.settle(X, true)); yield pause(1500); continue; }
      F.dice(X); f.stage = 'calls';
      const asks = [], later = []; for (const [w, Z] of [[p, A], [q, B]]) if (Z.line[0].k === 'Gambler' && Z.dice.length) { asks.push(number(w, 'gambler', 'Gambler: call its number', 1, Z.dice[0].f, 'If its D' + Z.dice[0].f + ' lands within 2 of this, its total doubles. Exactly right, it triples.')); later.push(r => { Z.call = r[w.id]; note('Gambler calls ' + Z.call + '.'); }); }
      if (asks.length) { const r = yield asks; for (const fn of later) fn(r); }
      if (b.k === 'Mind Reader') { const hi = A.dice.reduce((x, d) => x + d.f, 0) + 8; B.guess = (yield [number(q, 'mind', 'Mind Reader: guess the enemy’s total', 0, hi, 'If you are within 1, it is halved. Count bonuses too.')])[q.id]; note('Mind Reader guesses ' + B.guess + '.'); }

      for (let tries = 0; ; tries++) {
        f.stage = 'roll'; const who = [p, q], toss = z => ({ who: who[z].id, type: 'roll', side: z, secs: cfg.rollSeconds, check: () => true, now() { F.roll(X, z); f.roll[z] = true; } });
        const d0 = F.digsLeft(X, 0), d1 = F.digsLeft(X, 1);
        const digging = function* (z) { while (F.digsLeft(X, z)) { const sum = X.s[z].dice.reduce((x, d) => x + d.v, 0), n = F.digsLeft(X, z); f.stage = 'dig'; const go = (yield [yesNo(who[z], 'dig', 'Dig deeper?', 'Dig', 'Stop at ' + sum, 'Your dice show ' + sum + '. You may add another D6, but a 1 makes your total 0. ' + (n > 1 ? 'You have ' + n + ' digs left for this fight.' : 'It is your last dig in this fight.'))])[who[z].id]; if (!go) break; const v = F.dig(X, z); note(X.s[z].cave ? 'Dug up a 1! ' + X.s[z].line[0].k + '’s total is 0.' : X.s[z].line[0].k + ' digs up ' + v + '.'); yield pause(1100); } };
        if (d0 || d1) { const L = d0 ? [0, 1] : [1, 0]; for (const z of L) { f.stage = 'roll'; yield [toss(z)]; yield pause(800); yield* digging(z); } } else { yield [toss(0), toss(1)]; yield pause(900); }
        f.stage = 'change'; const L = [[p, A, 0], [q, B, 1]].filter(([, Z]) => RAT[Z.line[0].k].flip && F.own(Z).length);
        if (L.length) { const r = yield L.map(([w, Z]) => choose(w, 'flip', Z.line[0].k + ': turn a die over?', F.own(Z).map(d => ({ id: d.id, f: d.f, v: d.v })), { min: 0, kind: 'die', skip: 'Leave it', note: 'A die becomes its opposite side: 1 becomes the highest number.' })); let any = false; for (const [w, Z, z] of L) { const id = r[w.id][0]; if (id) { F.flip(X, z, id); any = true; note(Z.line[0].k + ' turns it over: now ' + Z.dice.find(d => d.id === id).v + '.'); } } if (any) yield pause(800); }
        F.total(X); f.stage = 'duel'; f.shown = { win: X.win, a: A.total, b: B.total, tie: X.tie, tieFor: X.tieFor }; if (A.total === B.total) R.ties++;
        if (!X.tie || tries > 20) break; seeBets(); say(g, 'A tie, ' + A.total + ' all. Both roll again.', 'duel'); yield pause(1700); f.shown = null; f.roll = [false, false]; f.tries++; F.dice(X, true);
      }
      if (X.tieFor) note(X.tieFor + ' wins ties.'); if (A.right || B.right) note('Gambler ' + (Math.max(A.right, B.right) > 1 ? 'is exactly right: the total triples!' : 'called it: the total doubles!'));
      F.note(R, X); seeBets(); say(g, (X.win ? p.name + '’s ' + a.k + ' beats ' + b.k : q.name + '’s ' + b.k + ' beats ' + a.k) + ', ' + Math.max(A.total, B.total) + ' to ' + Math.min(A.total, B.total) + '.', 'duel');
      yield pause(1500); yield* out(F.settle(X)); seeBets(); yield pause(600);
      if (A.line.length && B.line.length) {        // either side may stop here
        f.stage = 'rest'; f.pair = f.shown = null; for (const Z of X.s) Z.dice = null; const n = Math.min(q.cheese, cfg.giveUp - (B.home.includes('Vault Keeper') ? 1 : 0));
        const r = yield [yesNo(p, 'retreat', 'Fight on?', 'Fight on', 'Go home', 'You have ' + COUNT[A.line.length] + ' left against ' + COUNT[B.line.length] + '. If you go home, your rats are safe but you steal nothing.'), yesNo(q, 'giveup', 'Fight on?', 'Fight on', 'Give up ' + n + ' cheese', 'You have ' + COUNT[B.line.length] + ' left against ' + COUNT[A.line.length] + '. If you give up, your rats are safe.')];
        if (!r[p.id]) { R.fled = true; say(g, p.name + '’s rats go home.'); break; } if (!r[q.id]) { R.gave = true; break; }
      }
    }
    R.lost = [A.lost, B.lost]; f.stage = 'end';
    if (R.gave) giveUp(); else {
      const won = R.won = A.line.length > 0 && !R.fled, res = f.result = { won, fled: R.fled, n: 0, why: [] };
      if (won) { const s = F.steal(X, { double, vault: B.home.includes('Vault Keeper'), cheese: q.cheese }); R.stole = s.full; pay(q, p, s.n); res.n = s.n; res.why = s.why; say(g, p.name + ' wins the fight and steals ' + cheeses(s.n) + ' (' + s.why.join(', ') + ').', 'steal'); if (F.inLine(A, 'Coffee Rat') && !t.coffee) { t.coffee = true; more = true; } }
      else { say(g, q.name + ' holds.', 'hold'); if (double) { const n = pay(p, q, 2); res.back = n; if (n) note('Double Down pays off: ' + q.name + ' takes ' + cheeses(n) + '.'); } }
      rec.won = won; rec.fled = R.fled; rec.stole = res.n;
    }
  }
  if (f.bets) {                          // a bet that came true pays; if the defender gave up, the others go back
    f.bets.done = f.bets.cards.map(i => K.won(i, R)); f.bets.back = R.gave; f.bets.got = {};
    for (const [id, i] of Object.entries(f.bets.on)) { const w = byId(g, id), b = BETS[f.bets.cards[i]], n = f.bets.done[i] ? b.p + cfg.bet : R.gave ? cfg.bet : 0; w.cheese += n; f.bets.got[id] = n - cfg.bet; say(g, w.name + (f.bets.done[i] ? ' wins ' + cheeses(b.p) + ' on the bet.' : R.gave ? ' gets the bet back.' : ' loses the bet.'), 'bet'); }
    rec.came = f.bets.cards.filter((_, i) => f.bets.done[i]).map(i => BETS[i].t); rec.bets.forEach(b => { b.won = rec.came.includes(b.on); });
  }
  rec.seen = [team, D].map(L => L.map(c => (f.met[c.id] ? c.k : 'a rat'))); g.onFight && g.onFight(R, f); yield pause(f.bets && Object.keys(f.bets.on).length ? 3600 : 2600);
  g.fight = null; if (more) { t.credit++; say(g, 'Coffee Rat: ' + p.name + ' may attack once more.'); }
  for (const w of burrow) if (w.hand.length && w.army.length < cfg.cap) { const r = yield [place(w, 1, 'burrow', 'Big Burrow: put a rat into your army', cfg.choiceSeconds)]; const c = put(w, r[w.id][0]); say(g, 'Big Burrow: ' + c.k + ' joins ' + w.name + '’s army.'); yield* arrive(g, w, c); }
  yield* fill(g, [p, q], 'refill');
}

module.exports = { mode: 'clans', reopen, changeable, cfg, RAT, BETS, isRat: () => true, newGame, answer, resume, askFor, byId, menu, targets, fightersFor, canDefend, whyNot, sideFor, most, up, say, cost, from };
