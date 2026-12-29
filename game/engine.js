// GRAB 'EM BY THE WHISKER: the table. Rules v0.12.
// The game is one long generator. It stops at every `yield`: either for questions ("asks") or for a short pause
// so people can see what happened. The server answers with answer() or resume().
'use strict';
const cfg = require('./config'), C = require('./cards'), F = require('./fight');
const RAT = C.rats, MYST = C.mystery, rnd = F.rnd, OVER = { over: true };
const isRat = c => !!RAT[c.k];
const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = rnd(i + 1) - 1; [a[i], a[j]] = [a[j], a[i]]; } return a; };
const byId = (g, id) => g.players.find(p => p.id === id);
const from = (g, p) => { const i = g.players.indexOf(p); return g.players.map((_, k) => g.players[(i + k) % g.players.length]); };   // p first, then round the table
const cheeses = n => n + ' cheese', list = a => a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1];
const most = g => Math.max(...g.players.map(p => p.cheese)), least = g => Math.min(...g.players.map(p => p.cheese));
const up = (p, k) => p.army.some(c => c.k === k);
const ratsIn = p => p.hand.filter(isRat);

function newGame(seats, o) {
  let n = 0; const deck = [], put = k => deck.push({ k });
  for (const k of Object.keys(RAT)) for (let i = 0; i < (k === 'Blind Mouse' ? 3 : 1); i++) put(k);
  for (const k of Object.keys(MYST)) put(k);
  shuffle(deck); for (const k of (o && o.force) || []) { const i = deck.findIndex(c => c.k === k); deck.push(deck.splice(i, 1)[0]); }      // tests can deal chosen cards to the first player
  for (const c of deck) c.id = 'c' + (++n);      // numbered after shuffling, so an id gives nothing away
  const g = {
    cfg, deck, discard: [], players: seats.map(s => ({ id: s.id, name: s.name, bot: !!s.bot, cheese: cfg.startCheese, hand: [], army: [], siesta: false, grudge: 0 })),
    turn: null, turns: 0, phase: 'setup', asks: [], got: {}, pause: null, fight: null, show: null, t: null, feed: [], winner: null, seq: 0, askSeq: 0, fightSeq: 0,
    started: Date.now(), rec: { turns: [], fights: [], cheese: [], half: null, played: {}, emptied: {}, mystery: [] },
  };
  shuffle(g.players); g.gen = run(g); advance(g); return g;
}
// ---------- the driver ----------
function advance(g, value) {
  g.asks = []; g.pause = null; g.got = {}; g.step = (g.step || 0) + 1;
  const r = g.gen.next(value);
  if (r.done) return; if (r.value.pause) { g.pause = r.value.pause; return; }
  g.asks = r.value; for (const a of g.asks) a.id = ++g.askSeq;
  if (!g.asks.length) advance(g, {});
}
const resume = g => { if (g.pause) advance(g); };
const askFor = (g, pid) => g.asks.find(a => a.who === pid && !a.done);
function answer(g, pid, ans, id) {
  const a = askFor(g, pid); if (!a || (id && id !== a.id)) return null;
  let v; try { v = a.check(ans); } catch (e) { if (typeof e === 'string') return e; throw e; }
  g.got[pid] = v; a.done = true; if (a.now) a.now(v);
  if (a.optional || g.asks.every(x => x.done || x.optional)) advance(g, g.got);
  return null;
}
// While others are still choosing, a player may change a secret pick.
const changeable = (g, pid) => g.asks.find(a => a.who === pid && a.done && (a.type === 'place' || a.type === 'bet' || a.type === 'send' || (a.type === 'choose' && a.kind === 'card')));
function reopen(g, pid) { const a = changeable(g, pid); if (!a) return false; a.done = false; a.prev = g.got[pid]; delete g.got[pid]; return true; }
const pause = ms => ({ pause: ms });
const say = (g, text, kind) => { g.feed.push({ n: ++g.seq, text, kind: kind || '' }); };

// ---------- questions ----------
// Choose some of a list. opts: [{ id, ... }]. `why` tells the computer players what it is about.
function choose(who, why, title, opts, o) {
  o = Object.assign({ min: 1, max: 1, kind: 'card' }, o); const min = Math.min(o.min, opts.length), max = Math.min(o.max, opts.length);
  return Object.assign({ who: who.id, type: 'choose', why, title, opts, min, max, kind: o.kind, secs: o.secs || cfg.choiceSeconds, skip: o.skip || null, note: o.note || null, extra: o.extra || null, extraName: o.extraName || 'On top of the deck' },
    { check(a) { const ids = [...new Set([].concat(a == null ? [] : a))].filter(x => opts.some(q => q.id === x)); if (ids.length < min) throw 'Choose ' + (min === 1 ? 'one' : min) + ' first.'; if (ids.length > max) throw 'That is too many.'; return ids; } });
}
const number = (who, why, title, lo, hi, note) => ({ who: who.id, type: 'number', why, title, lo, hi, note, secs: cfg.choiceSeconds, check(a) { a = Math.round(+a); if (!(a >= lo && a <= hi)) throw 'Pick a number from ' + lo + ' to ' + hi + '.'; return a; } });
const yesNo = (who, why, title, yes, no, note) => ({ who: who.id, type: 'yesno', why, title, yes, no, note, secs: cfg.choiceSeconds, check: a => !!a });
const one = (r, p) => r[p.id][0];
const face = c => ({ id: c.id, k: c.k });

function place(p, n, why, title) {     // put n rats from hand into the army (set-up, or when the army is empty)
  return { who: p.id, type: 'place', why, title, n, secs: why === 'setup' ? cfg.setupSeconds : cfg.choiceSeconds, check(a) {
    if (!Array.isArray(a) || a.length !== n || new Set(a).size !== n) throw 'Choose ' + n + ' rats.';
    for (const id of a) if (!ratsIn(p).some(c => c.id === id)) throw 'Choose rats from your hand.'; return a;
  } };
}
function putDown(p, picks) { for (const id of picks) { const c = p.hand.find(q => q.id === id); p.hand.splice(p.hand.indexOf(c), 1); delete c.isNew; p.army.push(c); } }

// ---------- cards moving about ----------
function top(g) { if (g.t) g.t.seal = true; if (!g.deck.length) { g.deck = shuffle(g.discard); g.discard = []; if (g.deck.length) say(g, 'The deck ran out, so the discards were shuffled.'); } return g.deck.pop() || null; }
function toss(g, c) { delete c.isNew; g.discard.push(c); }
function leave(g, p, c) { const i = p.army.indexOf(c); if (i >= 0) p.army.splice(i, 1); }
function take(p, c) { c.isNew = true; p.hand.push(c); }
function win(g) {                       // the first to 9 wins at once; the player whose turn it is wins a tie
  const w = from(g, byId(g, g.turn) || g.players[0]).filter(p => p.cheese >= cfg.winCheese).sort((a, b) => b.cheese - a.cheese)[0];
  half(g); if (!w) return; g.winner = w.id; g.phase = 'over'; g.fight = g.show = null; g.ended = Date.now(); say(g, w.name + ' has ' + cheeses(w.cheese) + ' and wins!', 'win'); throw OVER;
}
function half(g) { if (g.rec.half) return; const m = most(g); if (m >= (cfg.startCheese + cfg.winCheese) / 2) g.rec.half = { player: g.players.find(p => p.cheese === m).name, turn: g.turns }; }

const COMBO = { 'Drill Sergeant': 'Three Muscle rats', 'Canopy Crew': 'Three Tree rats', Nip: 'Nip and Tuck', Tuck: 'Nip and Tuck' };
const COUNT = ['no', 'one', 'two', 'three', 'four'];
function* refill(g, who) {              // an empty army gets new rats at once
  const E = who.filter(p => !p.army.length); if (!E.length) return; g.t.seal = true;
  for (const p of E) {
    g.rec.emptied[p.name] = (g.rec.emptied[p.name] || 0) + 1; say(g, p.name + '’s army is empty: ' + COUNT[cfg.refill] + ' new rats go in straight away.');
    for (let i = 0; i < 40 && ratsIn(p).length < cfg.refill; i++) { const c = top(g); if (!c) break; take(p, c); }
  }
  const r = yield E.filter(p => ratsIn(p).length).map(p => place(p, Math.min(cfg.refill, ratsIn(p).length), 'refill', 'Your army is empty! Put ' + cfg.refill + ' rats in now.'));
  for (const p of E) if (r[p.id]) putDown(p, r[p.id]);
}

// ---------- the game ----------
function* run(g) {
  try {
    for (const p of g.players) for (;;) { while (p.hand.length < cfg.openingHand) p.hand.push(top(g)); if (ratsIn(p).length >= cfg.openingArmy) break; g.deck.push(...p.hand.splice(0)); shuffle(g.deck); }
    say(g, 'Everyone has ' + cheeses(cfg.startCheese) + ' and ' + cfg.openingHand + ' cards. First to ' + cfg.winCheese + ' cheese wins.');
    const start = p => cfg.openingArmy + (p === g.players[g.players.length - 1] ? cfg.lastBonus : 0), r = yield g.players.map(p => place(p, Math.min(start(p), ratsIn(p).length), 'setup', 'Choose ' + start(p) + ' rats for your army'));
    for (const p of g.players) putDown(p, r[p.id]);
    g.phase = 'play';
    for (let i = 0; ; i = (i + 1) % g.players.length) yield* turn(g, g.players[i]);
  } catch (e) { if (e !== OVER) throw e; }
}

function need(g, p) { const t = g.t; const base = t.need == null ? (p.army.length < cfg.smallArmy ? cfg.playSmall : cfg.playRats) : t.need; return Math.max(0, Math.min(base + t.extra - t.placed, ratsIn(p).length)); }

function* turn(g, p) {
  g.turn = p.id; g.turns++; p.siesta = false; p.grudge = 0; for (const c of p.hand) c.isNew = false;
  const t = g.t = { need: null, extra: 0, placed: 0, special: false, attacks: 0, wins: 0, credit: 0, coffee: false, can: true, mods: {}, left: cfg.turnSeconds, back: [], undos: 0, seal: false, got: {} };
  const log = { turn: g.turns, player: p.name, bot: p.bot, at: Math.round((Date.now() - g.started) / 1000), played: [], attacks: 0 }; g.rec.turns.push(log); t.log = log;
  let n = 0, got = 0; for (let i = 0; i < 40 && got < cfg.drawRats; i++) { const c = top(g); if (!c) break; take(p, c); n++; if (isRat(c)) got++; }
  say(g, p.name + '’s turn: draws ' + (n === 1 ? 'a card' : n + ' cards') + '.', 'turn');
  for (;;) {
    const a = (yield [turnAsk(g, p)])[p.id];
    if (a.do === 'undo') { const u = t.back.pop(); restore(g, u); t.undos++; say(g, p.name + ' takes back ' + u.what + '.', 'undo'); }
    else if (a.do === 'rat' || a.do === 'card') {
      const c = p.hand.find(q => q.id === a.id), u = snapshot(g, c.k); t.seal = false; yield* a.do === 'rat' ? playRat(g, p, c) : playCard(g, p, c);
      if (t.seal) t.back = []; else t.back.push(u);          // once a card is drawn or somebody else has chosen, there is no way back
    } else if (a.do === 'attack') { const u = snapshot(g); if ((yield* attack(g, p, byId(g, a.target), a.rats)) === 'back') { restore(g, u); t.undos++; g.rec.fights.pop(); g.fight = null; say(g, p.name + ' calls the attack off.', 'undo'); continue; } t.back = []; if (!p.army.length || !canAttack(g, p)) break; }
    else if (a.do === 'draw') { for (let i = 0; i < cfg.drawInsteadOfAttack; i++) { const c = top(g); if (c) take(p, c); } log.drew = true; say(g, p.name + ' draws a card instead of attacking.'); break; }
    else break;
  }
  yield* refill(g, [p]);
  log.secs = Math.round((Date.now() - g.started) / 1000) - log.at; g.rec.cheese.push(g.players.map(q => q.cheese)); half(g);
}
// Undo: everything a player can change on their turn, as it was before the last action.
function snapshot(g, what) { const { log, back, undos, seal, left, ...t } = g.t; return { what, players: g.players.map(p => ({ hand: p.hand.map(c => [c, !!c.isNew]), army: [...p.army], cheese: p.cheese, siesta: p.siesta })), deck: [...g.deck], discard: [...g.discard], t: { ...t, mods: { ...t.mods }, got: { ...t.got } }, attacks: log.attacks, played: [...log.played], counts: { ...g.rec.played }, mystery: [...g.rec.mystery] }; }
function restore(g, u) {
  g.players.forEach((p, i) => { const s = u.players[i]; p.hand = s.hand.map(([c, n]) => { c.isNew = n; return c; }); p.army = s.army; for (const c of p.army) delete c.isNew; p.cheese = s.cheese; p.siesta = s.siesta; });
  g.deck = u.deck; g.discard = u.discard; Object.assign(g.t, u.t); g.t.log.attacks = u.attacks; g.t.log.played = u.played; g.rec.played = u.counts; g.rec.mystery = u.mystery; g.show = null;
}
const fix = (g, p) => { if (g.t.need == null) g.t.need = p.army.length < cfg.smallArmy ? cfg.playSmall : cfg.playRats; };   // how many is settled when the first goes down

function targets(g, p) { return g.players.filter(q => q !== p && q.cheese > 0 && !q.siesta); }
const fighters = p => p.army.filter(c => RAT[c.k].atk[0] > 0);
function whyNot(g, p, q, team) {
  if (!q || q === p) return 'Choose who to attack.'; if (!q.cheese) return q.name + ' has no cheese.'; if (q.siesta) return q.name + ' is having a siesta.';
  if (!team.length) return 'Choose which rats attack.';
  if (team.length > cfg.fighters) return 'You can send three rats at most.';
  if (up(q, 'Doorman') && team.length > 2) return q.name + '’s Doorman lets only two rats attack.';
  if (team.some(c => c.k === 'Kingslayer') && q.cheese < most(g)) return 'Kingslayer can only attack the player with the most cheese.';
  return null;
}
// Every cheese that changes hands goes through here: nobody gains more than three in one turn, attacker or defender.
const gained = (g, p) => g.t.got[p.id] || 0;
function pay(g, from, to, n) { n = Math.max(0, Math.min(n, from.cheese, cfg.mostPerTurn - gained(g, to))); from.cheese -= n; to.cheese += n; g.t.got[to.id] = gained(g, to) + n; return n; }
function canAttack(g, p) { return gained(g, p) < cfg.mostPerTurn && (g.t.can || g.t.credit > 0) && targets(g, p).some(q => fighters(p).some(c => !whyNot(g, p, q, [c]))); }
function cantPlay(g, p, c) {
  const seen = q => q !== p && q.army.length;
  if (c.k === 'Back from the Dead' && !g.discard.some(isRat)) return 'No rats in the discard pile yet.';
  if ((c.k === 'Wanted' || c.k === 'Rat Swap') && !g.players.some(seen)) return 'No rival has a rat in play.';
  if (c.k === 'Rat Swap' && !p.army.length) return 'You have no rat to swap.';
  return null;
}
function menu(g, p) {                   // what the player may do right now
  const t = g.t, n = need(g, p), fresh = !t.attacks;
  return { rats: fresh ? n : 0, special: fresh && !t.special && p.hand.some(c => !isRat(c)), attack: canAttack(g, p), draw: fresh, stop: !fresh, attacks: t.attacks, undo: t.back.length && t.undos < cfg.undos ? t.back[t.back.length - 1].what : null,
    blocked: Object.fromEntries(p.hand.filter(c => !isRat(c)).map(c => [c.id, cantPlay(g, p, c)]).filter(x => x[1])) };
}
function turnAsk(g, p) {
  return { who: p.id, type: 'turn', secs: null, menu: menu(g, p), check(a) {
    a = a || {}; const m = menu(g, p), c = p.hand.find(q => q.id === a.id);
    switch (a.do) {
      case 'rat': {
        if (!m.rats) throw g.t.attacks ? 'Play rats before you attack.' : 'You have played all your rats for this turn.'; if (!c || !isRat(c)) throw 'Choose a rat from your hand.';
        return { do: 'rat', id: c.id };
      }
      case 'card': if (!c || isRat(c)) throw 'Choose a Mystery card.'; if (!m.special) throw g.t.special ? 'You can play one Mystery card a turn.' : 'Play Mystery cards before you attack.'; { const w = cantPlay(g, p, c); if (w) throw w; } return { do: 'card', id: c.id };
      case 'attack': { if (!m.attack) throw 'You can’t attack now.'; const q = byId(g, a.target), team = [...new Set([].concat(a.rats || []))].map(id => fighters(p).find(x => x.id === id)); if (team.includes(undefined)) throw 'That rat can’t attack.'; const w = whyNot(g, p, q, team); if (w) throw w; return { do: 'attack', target: q.id, rats: team.map(x => x.id) }; }
      case 'draw': if (!m.draw) throw 'You have already attacked, so you can’t draw.'; return { do: 'draw' };
      case 'undo': if (!m.undo) throw 'There is nothing to undo.'; return { do: 'undo' };
      case 'stop': if (!m.stop) throw 'Attack, or draw a card instead.'; return { do: 'stop' };
    }
    throw 'Choose what to do.';
  } };
}

function* playRat(g, p, c) {
  fix(g, p); g.t.placed++; p.hand.splice(p.hand.indexOf(c), 1);
  delete c.isNew; p.army.push(c); g.t.log.played.push(c.k); g.rec.played[c.k] = (g.rec.played[c.k] || 0) + 1;
  say(g, p.name + ' plays ' + c.k + '.');
  switch (c.k) {
    case 'Plus One': g.t.extra++; break;
    case 'Hoarder': for (let i = 0; i < 2; i++) { const x = top(g); if (x) take(p, x); } say(g, p.name + '’s Hoarder draws two cards.'); break;
    case 'Lookout': {
      const three = []; for (let i = 0; i < 3; i++) { const x = top(g); if (x) three.push(x); }
      const rats = three.filter(isRat); let got = null;
      const r = (yield [choose(p, 'lookout', 'Lookout: take one rat', rats.map(face), { extra: three.map(x => ({ id: x.id, k: x.k })), note: rats.length ? 'The other cards go back on top in the same order.' : 'No rats in the top three cards.', min: rats.length ? 1 : 0, skip: rats.length ? null : 'OK' })])[p.id];
      got = three.find(x => x.id === r[0]); for (const x of three.slice().reverse()) if (x !== got) g.deck.push(x); if (got) { take(p, got); say(g, p.name + '’s Lookout finds a rat.'); } break;
    }
    case 'Grave Robber': { const D = g.discard.filter(isRat); if (!D.length) break; const r = yield [choose(p, 'grave', 'Grave Robber: take a rat into your hand', D.map(face))]; const got = D.find(q => q.id === one(r, p)); g.discard.splice(g.discard.indexOf(got), 1); take(p, got); say(g, p.name + '’s Grave Robber takes ' + got.k + ' from the discard pile.'); break; }
    case 'Nip': case 'Tuck': { const other = c.k === 'Nip' ? 'Tuck' : 'Nip'; for (const pile of [g.deck, g.discard]) { const i = pile.findIndex(q => q.k === other); if (i >= 0) { const [x] = pile.splice(i, 1); take(p, x); shuffle(g.deck); say(g, p.name + ' finds ' + other + '.'); break; } } break; }
    case 'Blind Mouse': { const more = p.hand.filter(q => q.k === 'Blind Mouse'); if (!more.length) break; const r = yield [choose(p, 'mice', 'Play your other Blind Mice too?', more.map(face), { min: 0, max: more.length, skip: 'Keep them' })]; putDown(p, r[p.id]); if (r[p.id].length) say(g, p.name + ' plays ' + r[p.id].length + ' more Blind ' + (r[p.id].length > 1 ? 'Mice' : 'Mouse') + '.'); break; }
    case 'Spy': {
      const T = from(g, p).slice(1).filter(q => ratsIn(q).length); if (!T.length) break;
      const q = byId(g, one(yield [choose(p, 'spy', 'Spy: whose hand do you look at?', T.map(x => ({ id: x.id })), { kind: 'player', note: 'You take one rat from it.' })], p)); g.t.seal = true;
      const r = one(yield [choose(p, 'spytake', q.name + '’s hand: take one rat', ratsIn(q).map(face), { extra: q.hand.filter(x => !isRat(x)).map(face), extraName: 'Also in their hand' })], p), x = q.hand.find(y => y.id === r);
      q.hand.splice(q.hand.indexOf(x), 1); take(p, x); say(g, p.name + '’s Spy takes a rat from ' + q.name + '’s hand.'); break;
    }

  }
}

const rivalsRats = (g, p) => from(g, p).slice(1).flatMap(q => q.army.map(c => ({ id: c.id, k: c.k, of: q.name })));
const holder = (g, id) => g.players.find(q => q.army.some(c => c.id === id));
function* playCard(g, p, c) {
  g.t.special = true; p.hand.splice(p.hand.indexOf(c), 1); toss(g, c); g.t.log.played.push(c.k); g.rec.mystery.push(c.k);
  say(g, p.name + ' plays ' + c.k + '.', 'mystery'); g.show = { n: ++g.seq, k: c.k, by: p.id, lines: [] }; const line = s => { g.show.lines.push(s); say(g, s); };
  yield pause(1900);
  const all = from(g, p), mods = g.t.mods;
  switch (c.k) {
    case 'Cat!': { g.t.seal = true; const L = all.slice(1).filter(q => q.army.length), r = yield L.map(q => choose(q, 'cat', 'Cat! Discard one of your rats', q.army.map(face))); for (const q of L) { const x = q.army.find(y => y.id === one(r, q)); leave(g, q, x); toss(g, x); } line('Every rival loses one rat.'); break; }
    case 'Wanted': { const id = one(yield [choose(p, 'wanted', 'Wanted: which rat goes?', rivalsRats(g, p))], p), q = holder(g, id), x = q.army.find(y => y.id === id); leave(g, q, x); toss(g, x); line(q.name + ' loses ' + x.k + '.'); break; }
    case 'Rat Swap': {
      const mine = one(yield [choose(p, 'swapmine', 'Rat Swap: which of your rats goes?', p.army.map(face))], p), theirs = one(yield [choose(p, 'swaptheirs', 'Rat Swap: which rat do you take?', rivalsRats(g, p))], p);
      const q = holder(g, theirs), a = p.army.find(y => y.id === mine), b = q.army.find(y => y.id === theirs); leave(g, p, a); leave(g, q, b); p.army.push(b); q.army.push(a); line(p.name + ' takes ' + b.k + ' and gives ' + q.name + ' ' + a.k + '.'); break;
    }
    case 'Searchlight': mods.light = true; line('Anyone ' + p.name + ' attacks this turn must show their line first.'); break;
    case 'Recruitment Day': { const back = []; let got = 0; for (let i = 0; i < 90 && got < 2; i++) { const x = top(g); if (!x) break; if (isRat(x)) { take(p, x); got++; } else back.push(x); } if (back.length) { g.deck.push(...back); shuffle(g.deck); } line(p.name + ' takes ' + (got === 1 ? 'one rat' : 'two rats') + ' into their hand.'); break; }
    case 'Back from the Dead': { const D = g.discard.filter(isRat); if (!D.length) break; const r = yield [choose(p, 'grave', 'Which rat comes back?', D.map(face))]; const x = D.find(q => q.id === one(r, p)); g.discard.splice(g.discard.indexOf(x), 1); p.army.push(x); line(x.k + ' joins ' + p.name + '’s army.'); break; }
    case 'Siesta': p.siesta = true; line('Nobody can attack ' + p.name + ' until their next turn.'); break;
    case 'Open Season': g.t.credit++; line(p.name + ' may attack twice this turn.'); break;
    case 'Photo Finish': mods.plus = cfg.photoFinish; line(p.name + ' adds ' + cfg.photoFinish + ' to every attack total this turn.'); break;
    case 'Do-Over': mods.redo = true; line(p.name + ' may re-roll dice once this turn.'); break;
    case 'Growth Spurt': mods.giant = true; line(p.name + '’s first attacker rolls an extra D8 this turn.'); break;
    case 'Night Raid': mods.raid = true; line('Anyone ' + p.name + ' attacks this turn can defend with only one rat.'); break;
    case 'Blackout': mods.mute = true; line('No rat’s abilities work in ' + p.name + '’s attacks this turn.'); break;
    case 'High Stakes': mods.stakes = true; line('If ' + p.name + ' beats a player this turn, ' + p.name + ' takes one of their rats. Losing costs ' + p.name + ' a rat.'); break;
    case 'Free-for-All': {
      g.t.seal = true;
      const L = all.filter(q => q.army.length), r = yield L.map(q => choose(q, 'ffa', 'Free-for-All: pick one rat to roll its attack dice', q.army.map(face)));
      const rows = g.show.rows = L.map(q => { const x = q.army.find(y => y.id === one(r, q)); return { id: q.id, k: x.k, dice: [] }; }); const throwAll = R => { for (const w of R) { const [n, f] = RAT[w.k].atk; w.dice = Array.from({ length: n }, () => ({ f, v: rnd(f) })); w.total = w.dice.reduce((a, d) => a + d.v, 0); w.roll = (w.roll || 0) + 1; } };
      yield pause(1200); throwAll(rows); yield pause(2300);
      const settle = function* (pick) { let R = rows; for (let i = 0; i < 12; i++) { const m = pick(...R.map(w => w.total)); R = R.filter(w => w.total === m); if (R.length === 1 || R.every(w => !RAT[w.k].atk[0])) break; throwAll(R); yield pause(1800); } return byId(g, R[0].id); };
      const a = yield* settle(Math.max), rest = rows.filter(w => w.id !== a.id); if (!rest.length) break; const save = rows.splice(0, rows.length, ...rest), b = yield* settle(Math.min); rows.splice(0, rows.length, ...save);
      { const x = b.army.find(y => y.k === rows.find(w => w.id === b.id).k); leave(g, b, x); take(a, x); line(a.name + ' rolls highest and takes ' + b.name + '’s ' + x.k + ' into their hand.'); } break;
    }
  }
  yield pause(2100); g.show = null; yield* refill(g, all);
}

// ---------- a fight ----------
// Both sides secretly choose one to three rats and their order. Then the front rats fight, one against one, until a line runs out or the attacker goes home.
const homeRats = (p, line) => p.army.filter(c => !line.includes(c)).map(c => c.k);
const sideFor = (p, line, z) => ({ home: homeRats(p, line), extra: z ? p.grudge : 0, cheese: p.cheese });
const canDefend = q => q.army.filter(c => RAT[c.k].def[0] > 0);

function* attack(g, p, q, ids) {
  const t = g.t; let team = ids.map(id => p.army.find(c => c.id === id)); t.attacks++; t.log.attacks++; if (t.can) t.can = false; else t.credit--;
  const f = g.fight = { n: ++g.fightSeq, att: p.id, def: q.id, stage: 'defend', team: team.map(face), lines: null, count: null, duel: 0, X: null, notes: [], roll: [false, false], past: [], result: null, scout: up(q, 'Lookout') };
  const rec = { turn: g.turns, attacker: p.name, defender: q.name, send: team.map(c => c.k), duels: 0, lostA: 0, lostD: 0 }; g.rec.fights.push(rec);
  const note = s => { f.notes.push(s); say(g, s); }; say(g, p.name + ' attacks ' + q.name + '.', 'fight');
  let D = [], changed = false; const able = canDefend(q), limit = t.mods.raid ? 1 : cfg.fighters;
  if (able.length) {
    const takeBack = !p.bot && t.undos < cfg.undos ? [{ who: p.id, type: 'takeback', optional: true, secs: cfg.defendSeconds, check: a => !!a }] : [];
    const got = yield [{ who: q.id, type: 'defend', secs: cfg.defendSeconds, max: Math.min(limit, able.length), raid: !!t.mods.raid, light: !!t.mods.light, able: able.map(c => c.id), check(a) { const L = [...new Set([].concat(a || []))]; if (L.some(id => !able.some(c => c.id === id))) throw 'That rat can’t defend.'; if (L.length > limit) throw 'You can send ' + COUNT[limit] + ' at most.'; return L; } }, ...takeBack]; if (got[p.id]) return 'back';
    D = got[q.id].map(id => q.army.find(c => c.id === id));
  }
  if (!D.length) {                      // no fight: one cheese changes hands
    pay(g, q, p, 1); f.stage = 'end'; f.result = { gave: true, n: 1, chose: able.length > 0 }; rec.result = able.length ? 'gave up a cheese' : 'nobody could defend';
    say(g, q.name + (able.length ? ' gives up 1 cheese instead of defending.' : ' has nobody to defend and loses 1 cheese.')); yield pause(2300); g.fight = null; win(g); return;
  }
  if (t.mods.light) {                   // Searchlight: the attacker sees the line and may change their own
    const can = fighters(p).filter(c => !whyNot(g, p, q, [c])); f.stage = 'light';
    const L = (yield [{ who: p.id, type: 'lineup', secs: cfg.defendSeconds, max: up(q, 'Doorman') ? 2 : cfg.fighters, able: can.map(c => c.id), guard: D.map(face), prev: team.map(c => c.id), check(a) { const x = [...new Set([].concat(a || []))].map(id => can.find(c => c.id === id)); if (x.includes(undefined)) throw 'That rat can’t attack.'; const w = whyNot(g, p, q, x); if (w) throw w; return x; } }])[p.id];
    f.lit = true; changed = L.map(c => c.id).join() !== team.map(c => c.id).join(); team = L; f.team = team.map(face); rec.send = team.map(c => c.k);
  }
  const X = f.X = F.begin(F.side(team, sideFor(p, team, 0)), F.side(D, sideFor(q, D, 1)), t.mods, true), [A, B] = X.s, card = {}; for (const c of [...team, ...D]) card[c.id] = c;
  rec.defend = D.map(c => c.k); f.stage = 'lines'; f.count = [A.sent, B.sent]; f.gone = [[], []]; f.met = {}; say(g, p.name + ' sends ' + COUNT[A.sent] + ', ' + q.name + ' sends ' + COUNT[B.sent] + '.');
  if (t.mods.light) note('Searchlight: ' + p.name + (changed ? ' changes the attack.' : ' keeps the same line.'));
  if (t.mods.mute) note('Blackout: no abilities in this fight.');
  if (B.extra) note(q.name + '’s first defender rolls ' + B.extra + ' extra D6 for lost rats.');
  let double = false; if (!t.mods.mute && D.some(c => c.k === 'Double Down')) { double = (yield [yesNo(q, 'double', 'Double Down?', 'Double down', 'Not this time', 'Win and you take 2 cheese from ' + p.name + '. Lose and they steal 1 extra.')])[q.id]; if (double) note(q.name + ' doubles down!'); }
  yield pause(1500);
  const dug = F.tunnel(X); if (dug) { f.met[dug.id] = true; f.gone[1].push({ id: dug.id, k: dug.k, how: 'home' }); note('Tunneller digs past ' + dug.k + '.'); yield pause(1200); }

  // cards leave the line
  let fled = false; const burrow = []; const out = ev => {
    for (const { z, r, how, why } of ev) {
      const w = z ? q : p, c = card[r.id]; if (how === 'back') { note('Medic saves ' + r.k + ': it goes to the back of the line.'); continue; } f.gone[z].push({ id: r.id, k: r.k, how });
      leave(g, w, c); if (z) { q.grudge += cfg.lossDice; rec.lostD++; } else rec.lostA++;
      if (how === 'hand') { take(w, c); note('Slippery goes back to ' + w.name + '’s hand.'); continue; } toss(g, c);
      say(g, w.name + '’s ' + r.k + ' dies' + (why === 'Kamikaze' ? ' after its duel' : '') + '.'); if (why === 'Ghost') note('Ghost haunts the winner: −4 for the rest of this fight.'); if (why === 'Martyr') note('Martyr takes ' + r.k + ' along.');
      if (r.k === 'Big Burrow' && !t.mods.mute) burrow.push(w);
    }
  };
  while (A.line.length && B.line.length) {
    f.duel++; rec.duels++; f.roll = [false, false]; f.shown = null; if (f.duel > 1) f.notes = []; const a = A.line[0], b = B.line[0]; f.met[a.id] = f.met[b.id] = true; f.pair = [a, b]; for (const S of X.s) S.dice = S.total = S.parts = null; f.stage = 'face';
    const traps = F.face(X), boom = traps.includes('Landmine'); let hot = false;
    for (const [z, r, w, o] of [[0, a, p, q], [1, b, q, p]]) {
      const k = traps[z]; if (!k) { if (RAT[r.k].trap && r.pos > 0 && !r.wins && !t.mods.mute && f.duel > 1 && F.inLine(X.s[1 - z], 'Sapper') && !f.stopped) { f.stopped = true; note('Sapper stops the trap.'); hot = true; } continue; }
      hot = true; note(k + '! ' + { Undertow: o.name + '’s highest die will count as 0.', Snare: o.name + '’s total will be halved.', 'Cheese Trap': o.name + ' pays 1 cheese.', Landmine: 'Both rats blow up.' }[k]);
    }
    if (f.duel > 1) yield pause(hot ? 1500 : 500);
    for (const [z, w, o] of [[0, p, q], [1, q, p]]) if (traps[z] === 'Cheese Trap' && pay(g, o, w, 1)) { say(g, o.name + ' gives ' + w.name + ' 1 cheese.'); yield pause(700); win(g); }
    if (boom) { out(F.settle(X, true)); f.past.push({ a: a.k, b: b.k, blast: true }); yield pause(1500); continue; }
    F.dice(X);

    // calls made before the dice are thrown
    const asks = [], later = [], mute = t.mods.mute; f.stage = 'calls';
    for (const [w, S] of [[p, A], [q, B]]) if (!mute && S.line[0].k === 'Gambler' && S.dice.length) { asks.push(number(w, 'gambler', 'Gambler: call its number', 1, S.dice[0].f, 'If its D' + S.dice[0].f + ' lands within 1 of this, its total doubles. Exactly right, it triples.')); later.push(r => { S.call = r[w.id]; note('Gambler calls ' + S.call + '.'); }); }
    if (asks.length) { const r = yield asks; for (const fn of later) fn(r); }
    if (!mute && b.k === 'Mind Reader') { const hi = A.dice.reduce((x, d) => x + d.f, 0) + 8; B.guess = (yield [number(q, 'mind', 'Mind Reader: guess the enemy’s total', 0, hi, 'If you are within 2, it is halved. Count bonuses too.')])[q.id]; note('Mind Reader guesses ' + B.guess + '.'); }

    f.stage = 'roll'; const throwDice = (z, w) => ({ who: w.id, type: 'roll', side: z, secs: cfg.rollSeconds, check: () => true, now() { F.roll(X, z); f.roll[z] = true; } });
    yield [throwDice(0, p), throwDice(1, q)]; yield pause(900);

    // players change their own dice
    f.stage = 'change'; const opts = L => L.map(d => ({ id: d.id, f: d.f, v: d.v }));
    if (t.mods.redo && A.dice.length) {
      const L = (yield [choose(p, 'redo', 'Do-Over: re-roll any of your dice', opts(A.dice), { min: 0, max: A.dice.length, kind: 'die', skip: 'Keep it for later', note: 'You can use this once this turn.' })])[p.id];
      if (L.length) { t.mods.redo = false; for (const id of L) F.reroll(X, 0, id, 'Do-Over'); note('Do-Over: ' + p.name + ' re-rolls ' + (L.length === 1 ? 'one die' : L.length + ' dice') + '.'); yield pause(900); }
    }
    for (const [k, title, fn] of [['Digger', 'Digger: re-roll a die?', F.reroll], ['Acrobat', 'Acrobat: turn a die over?', F.flip]]) {
      const L = [[p, A, 0], [q, B, 1]].filter(([, S]) => !mute && S.line[0].k === k && F.own(S).length); if (!L.length) continue;
      const r = yield L.map(([w, S]) => choose(w, k.toLowerCase(), title, opts(F.own(S)), { min: 0, kind: 'die', skip: 'Leave it', note: k === 'Acrobat' ? 'A die becomes its opposite side: 1 becomes the highest number.' : null }));
      let any = false; for (const [w, S, z] of L) { const id = r[w.id][0]; if (id) { fn(X, z, id); any = true; note(k + (k === 'Digger' ? ' re-rolls: now ' : ' turns it over: now ') + S.dice.find(d => d.id === id).v + '.'); } }
      if (any) yield pause(800);
    }
    F.total(X); f.stage = 'duel'; f.shown = { win: X.win, a: A.total, b: B.total }; if (A.right || B.right) note('Gambler ' + (Math.max(A.right, B.right) > 1 ? 'is exactly right: the total triples!' : 'called it: the total doubles!'));
    for (const S of X.s) for (const c of S.parts) if (c.n === 7 && COMBO[c.t]) note('Combo! ' + COMBO[c.t] + ': +7.');
    f.past.push({ a: a.k, b: b.k, at: A.total, bt: B.total, win: X.win });
    say(g, (X.win ? p.name + '’s ' + a.k + ' beats ' + b.k : q.name + '’s ' + b.k + ' beats ' + a.k) + ', ' + Math.max(A.total, B.total) + ' to ' + Math.min(A.total, B.total) + '.', 'duel');
    yield pause(1500); out(F.settle(X)); yield pause(700);
    if (cfg.retreat && A.line.length && B.line.length) { f.stage = 'rest'; f.pair = f.shown = null; for (const S of X.s) S.dice = null; const go = (yield [yesNo(p, 'retreat', 'Fight on?', 'Fight on', 'Go home', 'You have ' + COUNT[A.line.length] + ' left against ' + COUNT[B.line.length] + '. If you go home, your rats are safe but you steal nothing.')])[p.id]; if (!go) { fled = true; say(g, p.name + '’s rats go home.'); break; } }
  }

  const won = A.line.length > 0 && !fled; f.stage = 'end'; const res = f.result = { won, fled, n: 0, why: [] };
  if (won) {
    const s = F.steal(X, cfg, { double, vault: B.home.includes('Vault Keeper'), cheese: q.cheese, took: gained(g, p) }); pay(g, q, p, s.n); res.n = s.n; res.why = s.why; t.wins++;
    say(g, p.name + ' wins the fight and steals ' + cheeses(s.n) + (s.why.length ? ' (' + s.why.join(', ') + ')' : '') + '.', 'steal');
    if (X.grab && q.hand.length) { const [x] = q.hand.splice(Math.floor(Math.random() * q.hand.length), 1); take(p, x); note('Combo! Getaway Driver and another Thief: ' + p.name + ' also takes a card from ' + q.name + '’s hand.'); }
    if (!t.mods.mute && F.inLine(A, 'Coffee Rat') && !t.coffee) { t.coffee = true; t.credit++; note('Coffee Rat: ' + p.name + ' may attack once more.'); }
  } else {
    say(g, q.name + ' holds.', 'hold'); if (cfg.attackAgain) t.can = true;
    if (double) { const n = pay(g, p, q, 2); res.back = n; if (n) note('Double Down pays off: ' + q.name + ' takes ' + cheeses(n) + '.'); }
  }
  rec.seen = [team, D].map(L => L.map(c => (f.met[c.id] ? c.k : 'a rat'))); rec.won = won; rec.fled = fled; rec.stole = res.n; yield pause(2300); win(g);
  if (t.mods.stakes) {                 // the winner takes a rat, or the attacker pays one
    const H = (won ? q : p).army.filter(c => !(won ? B : A).line.some(r => r.id === c.id));
    if (H.length) {
      const id = one(yield [choose(p, won ? 'stakes' : 'lose', won ? 'High Stakes: take one of ' + q.name + '’s rats' : 'High Stakes: discard a rat from home', H.map(face))], p), x = H.find(c => c.id === id);
      if (won) { q.army.splice(q.army.indexOf(x), 1); p.army.push(x); say(g, 'High Stakes: ' + x.k + ' joins ' + p.name + '’s army.'); } else { leave(g, p, x); toss(g, x); say(g, 'High Stakes: ' + p.name + ' also loses ' + x.k + '.'); }
    }
  }
  g.fight = null;
  for (const w of burrow) if (w.army.length && ratsIn(w).length) { const r = yield [place(w, 1, 'burrow', 'Big Burrow: put a rat into your army')]; putDown(w, r[w.id]); say(g, 'Big Burrow: another rat joins ' + w.name + '’s army.'); }
  yield* refill(g, g.players.filter(x => x !== p));
}

module.exports = { advance, pause, choose, number, yesNo, shuffle, cheeses, list, COUNT, reopen, changeable, cfg, RAT, MYST, isRat, newGame, answer, resume, askFor, byId, menu, need, targets, fighters, canDefend, whyNot, sideFor, most, least, ratsIn, up, say };
