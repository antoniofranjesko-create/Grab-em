// GRAB 'EM BY THE WHISKER: the table. Rules v0.9.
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
const up = (p, k) => p.army.some(c => c.up && c.k === k);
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
  if (g.asks.every(x => x.done)) advance(g, g.got);
  return null;
}
const pause = ms => ({ pause: ms });
const say = (g, text, kind) => { g.feed.push({ n: ++g.seq, text, kind: kind || '' }); };

// ---------- questions ----------
// Choose some of a list. opts: [{ id, ... }]. `why` tells the computer players what it is about.
function choose(who, why, title, opts, o) {
  o = Object.assign({ min: 1, max: 1, kind: 'card' }, o); const min = Math.min(o.min, opts.length), max = Math.min(o.max, opts.length);
  return Object.assign({ who: who.id, type: 'choose', why, title, opts, min, max, kind: o.kind, secs: o.secs || cfg.choiceSeconds, skip: o.skip || null, note: o.note || null, extra: o.extra || null },
    { check(a) { const ids = [...new Set([].concat(a == null ? [] : a))].filter(x => opts.some(q => q.id === x)); if (ids.length < min) throw 'Choose ' + (min === 1 ? 'one' : min) + ' first.'; if (ids.length > max) throw 'That is too many.'; return ids; } });
}
const number = (who, why, title, lo, hi, note) => ({ who: who.id, type: 'number', why, title, lo, hi, note, secs: cfg.choiceSeconds, check(a) { a = Math.round(+a); if (!(a >= lo && a <= hi)) throw 'Pick a number from ' + lo + ' to ' + hi + '.'; return a; } });
const yesNo = (who, why, title, yes, no, note) => ({ who: who.id, type: 'yesno', why, title, yes, no, note, secs: cfg.choiceSeconds, check: a => !!a });
const one = (r, p) => r[p.id][0];
const face = c => ({ id: c.id, k: c.k, up: c.up !== false });

function place(p, n, why, title) {     // put n rats from hand into the army (set-up, or when the army is empty)
  return { who: p.id, type: 'place', why, title, n, secs: why === 'setup' ? cfg.setupSeconds : cfg.choiceSeconds, check(a) {
    if (!Array.isArray(a) || a.length !== n || new Set(a.map(x => x && x.id)).size !== n) throw 'Choose ' + n + ' rats.';
    return a.map(x => { const c = p.hand.find(q => q.id === x.id); if (!c || !isRat(c)) throw 'Choose rats from your hand.'; return { id: c.id, up: !!x.up }; });
  } };
}
function putDown(p, picks) { for (const x of picks) { const c = p.hand.find(q => q.id === x.id); p.hand.splice(p.hand.indexOf(c), 1); c.up = x.up; c.fresh = false; p.army.push(c); } }

// ---------- cards moving about ----------
function top(g) { if (!g.deck.length) { g.deck = shuffle(g.discard); g.discard = []; if (g.deck.length) say(g, 'The deck ran out, so the discards were shuffled.'); } return g.deck.pop() || null; }
function toss(g, c) { delete c.up; delete c.isNew; g.discard.push(c); }
function leave(g, p, c) { const i = p.army.indexOf(c); if (i >= 0) p.army.splice(i, 1); }
function take(p, c) { delete c.up; c.isNew = true; p.hand.push(c); }
function win(g) {                       // the first to 9 wins at once; the player whose turn it is wins a tie
  const w = from(g, byId(g, g.turn) || g.players[0]).filter(p => p.cheese >= cfg.winCheese).sort((a, b) => b.cheese - a.cheese)[0];
  half(g); if (!w) return; g.winner = w.id; g.phase = 'over'; g.fight = g.show = null; g.ended = Date.now(); say(g, w.name + ' has ' + cheeses(w.cheese) + ' and wins!', 'win'); throw OVER;
}
function half(g) { if (g.rec.half) return; const m = most(g); if (m >= (cfg.startCheese + cfg.winCheese) / 2) g.rec.half = { player: g.players.find(p => p.cheese === m).name, turn: g.turns }; }

function* refill(g, who) {              // an empty army gets two rats at once
  const E = who.filter(p => !p.army.length); if (!E.length) return;
  for (const p of E) {
    g.rec.emptied[p.name] = (g.rec.emptied[p.name] || 0) + 1; say(g, p.name + '’s army is empty: two new rats go in straight away.');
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
    const r = yield g.players.map(p => place(p, cfg.openingArmy, 'setup', 'Choose 3 rats for your army'));
    for (const p of g.players) putDown(p, r[p.id]);
    g.phase = 'play';
    for (let i = 0; ; i = (i + 1) % g.players.length) yield* turn(g, g.players[i]);
  } catch (e) { if (e !== OVER) throw e; }
}

function need(g, p) { const t = g.t; const base = t.need == null ? (p.army.length < cfg.smallArmy ? 2 : 1) : t.need; return Math.max(0, Math.min(base + t.extra - t.placed, ratsIn(p).length)); }

function* turn(g, p) {
  g.turn = p.id; g.turns++; p.siesta = false; p.grudge = 0; for (const c of p.hand) c.isNew = false;
  const t = g.t = { need: null, extra: 0, placed: 0, special: false, attacks: 0, wins: 0, credit: 0, coffee: false, can: true, mods: {}, left: cfg.turnSeconds };
  const log = { turn: g.turns, player: p.name, bot: p.bot, at: Math.round((Date.now() - g.started) / 1000), played: [], attacks: 0 }; g.rec.turns.push(log); t.log = log;
  let n = 0; for (let i = 0; i < 40; i++) { const c = top(g); if (!c) break; take(p, c); n++; if (isRat(c)) break; }
  say(g, p.name + '’s turn: draws ' + (n === 1 ? 'a card' : n + ' cards') + '.', 'turn');
  for (;;) {
    const a = (yield [turnAsk(g, p)])[p.id];
    if (a.do === 'rat') yield* playRat(g, p, a);
    else if (a.do === 'toss') { const c = p.hand.find(q => q.id === a.id); p.hand.splice(p.hand.indexOf(c), 1); fix(g, p); t.placed++; toss(g, c); say(g, p.name + ' discards ' + c.k + ' instead of adding a rat.'); }
    else if (a.do === 'card') yield* playCard(g, p, p.hand.find(q => q.id === a.id));
    else if (a.do === 'attack') { yield* attack(g, p, byId(g, a.target), a.rats); if (!p.army.length || !canAttack(g, p)) break; }
    else if (a.do === 'draw') { for (let i = 0; i < cfg.drawInsteadOfAttack; i++) { const c = top(g); if (c) take(p, c); } log.drew = true; say(g, p.name + ' draws a card instead of attacking.'); break; }
    else break;
  }
  yield* refill(g, [p]);
  log.secs = Math.round((Date.now() - g.started) / 1000) - log.at; g.rec.cheese.push(g.players.map(q => q.cheese)); half(g);
}
const fix = (g, p) => { if (g.t.need == null) g.t.need = p.army.length < cfg.smallArmy ? 2 : 1; };   // one rat or two is settled when the first goes down

function targets(g, p) { return g.players.filter(q => q !== p && q.cheese > 0 && !q.siesta); }
const fighters = p => p.army.filter(c => c.up && RAT[c.k].atk[0] > 0);
function whyNot(g, p, q, team) {
  if (!q || q === p) return 'Choose who to attack.'; if (!q.cheese) return q.name + ' has no cheese.'; if (q.siesta) return q.name + ' is having a siesta.';
  if (!team.length) return 'Choose which rats attack.';
  const three = team.some(c => c.k === 'General') || team.every(c => c.k === 'Blind Mouse');
  if (team.length > cfg.attackers && !(team.length === 3 && three)) return 'You can send two rats at most.';
  if (up(q, 'Doorman') && team.length > 1) return q.name + '’s Doorman lets only one rat attack.';
  if (team.some(c => c.k === 'Kingslayer') && q.cheese < most(g)) return 'Kingslayer can only attack the player with the most cheese.';
  return null;
}
function canAttack(g, p) { return (g.t.can || g.t.credit > 0) && targets(g, p).some(q => fighters(p).some(c => !whyNot(g, p, q, [c]))); }
function cantPlay(g, p, c) {
  const seen = q => q !== p && q.army.some(x => x.up);
  if (c.k === 'Back from the Dead' && !g.discard.some(isRat)) return 'No rats in the discard pile yet.';
  if ((c.k === 'Wanted' || c.k === 'Rat Swap') && !g.players.some(seen)) return 'No rival has a face-up rat.';
  if (c.k === 'Rat Swap' && !p.army.length) return 'You have no rat to swap.';
  if (c.k === 'Searchlight' && !g.players.some(q => q !== p && q.army.some(x => !x.up))) return 'No rival has a face-down rat.';
  return null;
}
function menu(g, p) {                   // what the player may do right now
  const t = g.t, n = need(g, p), fresh = !t.attacks;
  return { rats: fresh ? n : 0, special: fresh && !t.special && p.hand.some(c => !isRat(c)), attack: !(fresh && n) && canAttack(g, p), draw: fresh && !n, stop: !fresh, attacks: t.attacks,
    blocked: Object.fromEntries(p.hand.filter(c => !isRat(c)).map(c => [c.id, cantPlay(g, p, c)]).filter(x => x[1])) };
}
function turnAsk(g, p) {
  return { who: p.id, type: 'turn', secs: null, menu: menu(g, p), check(a) {
    a = a || {}; const m = menu(g, p), c = p.hand.find(q => q.id === a.id);
    switch (a.do) {
      case 'rat': case 'toss': {
        if (!m.rats) throw g.t.attacks ? 'You have already attacked this turn.' : 'You have already played your rat this turn.'; if (!c || !isRat(c)) throw 'Choose a rat from your hand.';
        if (a.do === 'toss') return { do: 'toss', id: c.id };
        return { do: 'rat', id: c.id, up: !!a.up };
      }
      case 'card': if (!c || isRat(c)) throw 'Choose a Mystery card.'; if (!m.special) throw g.t.special ? 'You can play one Mystery card a turn.' : 'Play Mystery cards before you attack.'; { const w = cantPlay(g, p, c); if (w) throw w; } return { do: 'card', id: c.id };
      case 'attack': { if (!m.attack) throw m.rats ? 'Play your rat first.' : 'You can’t attack now.'; const q = byId(g, a.target), team = [...new Set([].concat(a.rats || []))].map(id => fighters(p).find(x => x.id === id)); if (team.includes(undefined)) throw 'Only face-up rats with attack dice can attack.'; const w = whyNot(g, p, q, team); if (w) throw w; return { do: 'attack', target: q.id, rats: team.map(x => x.id) }; }
      case 'draw': if (!m.draw) throw m.rats ? 'Play your rat first.' : 'You have already attacked, so you can’t draw.'; return { do: 'draw' };
      case 'stop': if (!m.stop) throw 'Attack, or draw a card instead.'; return { do: 'stop' };
    }
    throw 'Choose what to do.';
  } };
}

function* playRat(g, p, a) {
  const c = p.hand.find(q => q.id === a.id);
  fix(g, p); g.t.placed++; p.hand.splice(p.hand.indexOf(c), 1);
  c.up = a.up; delete c.isNew; p.army.push(c); g.t.log.played.push(c.k + (a.up ? '' : ' (face down)')); g.rec.played[c.k] = (g.rec.played[c.k] || 0) + 1;
  say(g, p.name + (a.up ? ' plays ' + c.k + '.' : ' plays a rat face down.')); if (!a.up) return;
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
    case 'Blind Mouse': { const more = p.hand.filter(q => q.k === 'Blind Mouse'); if (!more.length) break; const r = yield [choose(p, 'mice', 'Play your other Blind Mice too?', more.map(face), { min: 0, max: more.length, skip: 'Keep them' })]; putDown(p, r[p.id].map(id => ({ id, up: true }))); if (r[p.id].length) say(g, p.name + ' plays ' + r[p.id].length + ' more Blind ' + (r[p.id].length > 1 ? 'Mice' : 'Mouse') + '.'); break; }
    case 'Spy': {
      const T = g.players.filter(q => q !== p && q.army.some(x => !x.up)); if (!T.length) break;
      const q = T.length === 1 ? T[0] : byId(g, one(yield [choose(p, 'spy', 'Spy: whose face-down rats do you look at?', T.map(x => ({ id: x.id })), { kind: 'player' })], p));
      const H = q.army.filter(x => !x.up); say(g, p.name + '’s Spy looks at ' + q.name + '’s face-down rats.');
      const r = (yield [choose(p, 'spyflip', q.name + '’s face-down rats', H.map(face), { min: 0, skip: 'Leave them', note: 'You may turn one face up.' })])[p.id];
      const x = H.find(y => y.id === r[0]); if (x) { x.up = true; say(g, p.name + '’s Spy turns ' + q.name + '’s ' + x.k + ' face up.'); } break;
    }
  }
}

const rivalsUp = (g, p) => from(g, p).slice(1).flatMap(q => q.army.filter(c => c.up).map(c => ({ id: c.id, k: c.k, up: true, of: q.name })));
const holder = (g, id) => g.players.find(q => q.army.some(c => c.id === id));
function* playCard(g, p, c) {
  g.t.special = true; p.hand.splice(p.hand.indexOf(c), 1); toss(g, c); g.t.log.played.push(c.k); g.rec.mystery.push(c.k);
  say(g, p.name + ' plays ' + c.k + '.', 'mystery'); g.show = { n: ++g.seq, k: c.k, by: p.id, lines: [] }; const line = s => { g.show.lines.push(s); say(g, s); };
  yield pause(1900);
  const all = from(g, p), mods = g.t.mods;
  switch (c.k) {
    case 'Cat!': { const L = all.slice(1).filter(q => q.army.length), r = yield L.map(q => choose(q, 'cat', 'Cat! Discard one of your rats', q.army.map(face))); for (const q of L) { const x = q.army.find(y => y.id === one(r, q)); leave(g, q, x); toss(g, x); } line('Every rival loses one rat.'); break; }
    case 'Wanted': { const id = one(yield [choose(p, 'wanted', 'Wanted: which rat goes?', rivalsUp(g, p))], p), q = holder(g, id), x = q.army.find(y => y.id === id); leave(g, q, x); toss(g, x); line(q.name + ' loses ' + x.k + '.'); break; }
    case 'Rat Swap': {
      const mine = one(yield [choose(p, 'swapmine', 'Rat Swap: which of your rats goes?', p.army.map(face))], p), theirs = one(yield [choose(p, 'swaptheirs', 'Rat Swap: which rat do you take?', rivalsUp(g, p))], p);
      const q = holder(g, theirs), a = p.army.find(y => y.id === mine), b = q.army.find(y => y.id === theirs); leave(g, p, a); leave(g, q, b); p.army.push(b); q.army.push(a); line(p.name + ' takes ' + b.k + ' and gives ' + q.name + ' ' + (a.up ? a.k : 'a face-down rat') + '.'); break;
    }
    case 'Searchlight': { const H = all.slice(1).flatMap(q => q.army.filter(x => !x.up)); for (const x of H) x.up = true; line(H.length === 1 ? 'One rat is turned face up: ' + H[0].k + '.' : H.length + ' rats are turned face up: ' + list(H.map(x => x.k)) + '.'); break; }
    case 'Recruitment Day': { const back = []; let got = 0; for (let i = 0; i < 90 && got < 2; i++) { const x = top(g); if (!x) break; if (isRat(x)) { take(p, x); got++; } else back.push(x); } if (back.length) { g.deck.push(...back); shuffle(g.deck); } line(p.name + ' takes ' + (got === 1 ? 'one rat' : 'two rats') + ' into their hand.'); break; }
    case 'Back from the Dead': { const D = g.discard.filter(isRat); if (!D.length) break; const r = yield [choose(p, 'grave', 'Which rat comes back?', D.map(face))]; const x = D.find(q => q.id === one(r, p)); g.discard.splice(g.discard.indexOf(x), 1); x.up = true; p.army.push(x); line(x.k + ' joins ' + p.name + '’s army.'); break; }
    case 'Siesta': p.siesta = true; line('Nobody can attack ' + p.name + ' until their next turn.'); break;
    case 'Open Season': g.t.credit++; line(p.name + ' may attack once more this turn, even after winning.'); break;
    case 'Photo Finish': mods.ties = true; line(p.name + ' wins ties when attacking this turn.'); break;
    case 'Do-Over': mods.redo = true; line(p.name + ' may re-roll dice once this turn.'); break;
    case 'Growth Spurt': mods.giant = true; line(p.name + '’s attack dice are all D12s this turn.'); break;
    case 'Night Raid': mods.raid = true; line('Anyone ' + p.name + ' attacks this turn can send only one rat.'); break;
    case 'Blackout': mods.mute = true; line('No fighters’ abilities in ' + p.name + '’s attacks this turn.'); break;
    case 'High Stakes': mods.stakes = true; line('Whoever loses a fight with ' + p.name + ' this turn discards two fighters.'); break;
    case 'Free-for-All': {
      const L = all.filter(q => q.army.length), r = yield L.map(q => choose(q, 'ffa', 'Free-for-All: pick one rat to roll its attack dice', q.army.map(face)));
      const rows = g.show.rows = L.map(q => { const x = q.army.find(y => y.id === one(r, q)); x.up = true; return { id: q.id, k: x.k, dice: [] }; }); const throwAll = R => { for (const w of R) { const [n, f] = RAT[w.k].atk; w.dice = Array.from({ length: n }, () => ({ f, v: rnd(f) })); w.total = w.dice.reduce((a, d) => a + d.v, 0); w.roll = (w.roll || 0) + 1; } };
      yield pause(1200); throwAll(rows); yield pause(2300);
      const settle = function* (pick) { let R = rows; for (let i = 0; i < 12; i++) { const m = pick(...R.map(w => w.total)); R = R.filter(w => w.total === m); if (R.length === 1 || R.every(w => !RAT[w.k].atk[0])) break; throwAll(R); yield pause(1800); } return byId(g, R[0].id); };
      const a = yield* settle(Math.max), rest = rows.filter(w => w.id !== a.id); if (!rest.length) break; const save = rows.splice(0, rows.length, ...rest), b = yield* settle(Math.min); rows.splice(0, rows.length, ...save);
      { const x = b.army.find(y => y.k === rows.find(w => w.id === b.id).k); leave(g, b, x); take(a, x); line(a.name + ' rolls highest and takes ' + b.name + '’s ' + x.k + ' into their hand.'); } break;
    }
  }
  yield pause(2100); g.show = null; yield* refill(g, all);
}

// ---------- a fight ----------
const least1 = (g, p) => p.cheese === least(g);
function sideFor(g, p, z) { return { cheese: p.cheese, least: least1(g, p), army: p.army.length, extra: z === 1 ? p.grudge : 0 }; }
const trees = g => g.discard.filter(c => RAT[c.k] && RAT[c.k].clan === 'Tree').length;

function* attack(g, p, q, ids) {
  const t = g.t; let team = ids.map(id => p.army.find(c => c.id === id)); t.attacks++; t.log.attacks++; if (t.can) t.can = false; else t.credit--;
  const f = g.fight = { n: ++g.fightSeq, att: p.id, def: q.id, team: team.map(c => ({ id: c.id, k: c.k })), guards: [], stage: 'defend', notes: [], ctx: null, roll: [false, false], result: null };
  const rec = { turn: g.turns, attacker: p.name, defender: q.name, send: team.map(c => c.k) }; g.rec.fights.push(rec);
  const note = s => { f.notes.push(s); say(g, s); }; say(g, p.name + ' attacks ' + q.name + ' with ' + list(team.map(c => c.k)) + '.', 'fight');
  let D = [];
  const able = q.army.filter(c => c.k !== 'Hit and Run');
  const limit = t.mods.raid ? 1 : team.length;
  if (able.length) {
    const r = (yield [{ who: q.id, type: 'defend', secs: cfg.defendSeconds, max: Math.min(limit, able.length), raid: !!t.mods.raid, able: able.map(c => c.id), check(a) { const L = [...new Set([].concat(a || []))]; if (L.some(id => !able.some(c => c.id === id))) throw 'That rat can’t defend.'; if (L.length > limit) throw 'You can send ' + limit + ' at most.'; return L; } }])[q.id];
    D = r.map(id => q.army.find(c => c.id === id));
  }
  if (!D.length) {                      // no fight: one cheese changes hands
    q.cheese--; p.cheese++; f.stage = 'result'; f.result = { gave: true, n: 1, chose: able.length > 0 }; rec.result = able.length ? 'gave up a cheese' : 'nobody could defend';
    say(g, q.name + (able.length ? ' gives up 1 cheese instead of defending.' : ' has nobody to defend and loses 1 cheese.')); yield pause(2300); g.fight = null; win(g); return;
  }
  for (const c of D) { c.fresh = !c.up; c.up = true; }
  f.guards = D.map(c => ({ id: c.id, k: c.k, fresh: c.fresh })); rec.defend = D.map(c => c.k + (c.fresh ? ' (was face down)' : ''));
  const ctx = f.ctx = { trees: trees(g), mods: t.mods, s: [{ rats: team.map(c => ({ id: c.id, k: c.k })) }, { rats: D.map(c => ({ id: c.id, k: c.k, fresh: c.fresh })) }] }, [A, B] = ctx.s;
  for (const c of D) delete c.fresh; if (t.mods.mute) { A.mute = B.mute = true; note('Blackout: no abilities in this fight.'); }
  say(g, q.name + ' defends with ' + list(D.map(c => c.k)) + '.'); f.stage = 'traps'; ctx.traps = F.traps(ctx);
  const sprung = B.rats.filter(r => r.fresh && RAT[r.k].trap).length; if (sprung && !ctx.traps.length && !A.mute) note('Sapper stops the trap.');
  yield pause(D.length && B.rats.some(r => r.fresh) ? 1700 : 1000);
  if (ctx.traps.includes('Undertow')) note('Undertow! The attackers’ highest die will count as 0.');
  if (ctx.traps.includes('Snare')) note('Snare! The attackers’ total will be halved.');
  if (ctx.traps.includes('Cheese Trap')) { if (p.cheese) { p.cheese--; q.cheese++; note('Cheese Trap! ' + p.name + ' gives ' + q.name + ' 1 cheese.'); yield pause(1300); win(g); } }
  if (ctx.traps.includes('Landmine') && team.length > 1) {
    note('Landmine! ' + p.name + ' must discard a fighter.');
    const id = one(yield [choose(p, 'landmine', 'Landmine! Discard one of your fighters', team.map(face))], p), x = team.find(c => c.id === id);
    leave(g, p, x); toss(g, x); team = team.filter(c => c !== x); A.rats = A.rats.filter(c => c.id !== id); f.team.find(c => c.id === id).out = true; note(x.k + ' is gone.');
  }
  const sat = F.tunnel(ctx); if (sat) { note('Tunneller: ' + sat.k + ' sits this fight out.'); f.guards.find(c => c.id === sat.id).out = true; }
  Object.assign(A, sideFor(g, p, 0)); Object.assign(B, sideFor(g, q, 1)); F.makeDice(ctx);
  if (B.extra) note(q.name + ' rolls ' + B.extra + ' extra D6 for lost rats.');
  if (F.has(B, 'Bouncer') && F.count(A, x => x.job === 'Thief')) note('Bouncer: Thieves don’t roll.');
  if (F.has(B, 'Shrinker') && A.dice.some(d => d.k && RAT[d.k].atk[1] > 6)) note('Shrinker: attackers’ big dice become D6s.');

  // calls made before the dice are thrown
  f.stage = 'calls'; let asks = []; const later = [];
  for (const [w, S] of [[p, A], [q, B]]) { const d = !S.mute && S.dice.find(x => x.k === 'Gambler'); if (d) { asks.push(number(w, 'gambler', 'Gambler: call its number', 1, d.f, 'If its D' + d.f + ' lands on this, your side’s total doubles.')); later.push(r => { S.call = r[w.id]; note('Gambler calls ' + S.call + '.'); }); } }
  if (asks.length) { const r = yield asks; for (const fn of later) fn(r); }
  if (F.has(B, 'Mind Reader')) { const hi = A.dice.reduce((a, d) => a + d.f, 0) + 12; B.guess = (yield [number(q, 'mind', 'Mind Reader: guess the attackers’ total', 0, Math.max(12, hi), 'If you are within 1, their total is halved. Count bonuses too.')])[q.id]; note('Mind Reader guesses ' + B.guess + '.'); }
  let double = false; if (F.has(B, 'Double Down')) { double = (yield [yesNo(q, 'double', 'Double Down?', 'Double down', 'Not this time', 'Win and you take 2 cheese from ' + p.name + '. Lose and they steal 1 extra.')])[q.id]; if (double) note(q.name + ' doubles down!'); }

  // each side throws its own dice
  f.stage = 'roll'; const throwDice = (z, w) => ({ who: w.id, type: 'roll', side: z, secs: cfg.rollSeconds, check: () => true, now() { F.roll(ctx.s[z]); f.roll[z] = true; } });
  yield [throwDice(0, p), throwDice(1, q)]; yield pause(1300);
  if (A.right) note('Gambler is right! The attackers’ total doubles.'); if (B.right) note('Gambler is right! The defenders’ total doubles.');

  // players change their own dice
  f.stage = 'change';
  const dieOpts = S => S.dice.map(d => ({ id: d.id, f: d.f, v: d.v }));
  if (t.mods.redo && A.dice.length) {
    const ids = (yield [choose(p, 'redo', 'Do-Over: re-roll any of your dice', dieOpts(A), { min: 0, max: A.dice.length, kind: 'die', skip: 'Keep them all' })])[p.id];
    if (ids.length) { t.mods.redo = false; for (const id of ids) F.reroll(A, id, 'Do-Over'); note('Do-Over: ' + p.name + ' re-rolls ' + (ids.length === 1 ? 'one die' : ids.length + ' dice') + '.'); yield pause(1200); }
  }
  for (const [k, title, fn] of [['Digger', 'Digger: re-roll one of your dice?', F.reroll], ['Acrobat', 'Acrobat: turn one of your dice over?', F.flip]]) {
    const L = [[p, A], [q, B]].filter(([, S]) => F.has(S, k) && S.dice.length); if (!L.length) continue;
    const r = yield L.map(([w, S]) => choose(w, k.toLowerCase(), title, dieOpts(S), { min: 0, kind: 'die', skip: 'Leave them', note: k === 'Acrobat' ? 'A die becomes its opposite side: 1 becomes the highest number.' : null }));
    let any = false; for (const [w, S] of L) { const id = r[w.id][0]; if (id) { fn(S, id); any = true; const d = S.dice.find(x => x.id === id); note(k + (k === 'Digger' ? ' re-rolls: now ' : ' turns a die over: now ') + d.v + '.'); } }
    if (any) yield pause(1200);
  }
  F.effects(ctx); F.totals(ctx); f.stage = 'result'; const won = ctx.win;
  Object.assign(rec, { attackTotal: A.total, defendTotal: B.total, won, dice: ctx.s.map(S => S.dice.map(d => 'D' + d.f + ':' + d.v)) });
  const res = f.result = { won, n: 0, why: [], lost: null }, L = won ? q : p, losers = won ? D.filter(c => !(sat && c.id === sat.id)) : team, LS = won ? B : A;
  if (won) {
    const s = F.steal(ctx, cfg, { double, vault: !A.mute && up(q, 'Vault Keeper'), cheese: q.cheese }); q.cheese -= s.n; p.cheese += s.n; res.n = s.n; res.why = s.why; t.wins++; if (ctx.tied) note('Photo Finish: the tie goes to ' + p.name + '.');
    say(g, p.name + ' wins ' + A.total + ' to ' + B.total + ' and steals ' + cheeses(s.n) + (s.why.length ? ' (' + s.why.join(', ') + ')' : '') + '.', 'steal');
    if (F.has(A, 'Coffee Rat') && !t.coffee) { t.coffee = true; t.credit++; note('Coffee Rat: ' + p.name + ' may attack once more.'); }
  } else {
    say(g, q.name + ' holds, ' + B.total + ' to ' + A.total + '.', 'hold'); t.can = true;
    if (double) { const n = Math.min(2, p.cheese); p.cheese -= n; q.cheese += n; res.back = n; if (n) note('Double Down pays off: ' + q.name + ' takes ' + cheeses(n) + '.'); }
  }
  rec.stole = res.n; yield pause(2600); win(g);

  // the loser discards a fighter: two with High Stakes
  const lose = function* (who, S, pool0, title) {
    let pool = pool0.filter(c => who.army.includes(c)); if (!pool.length) return null;
    const must = S.mute ? [] : pool.filter(c => c.k === 'Slippery' || c.k === 'Martyr'); if (must.length) pool = must;
    const id = pool.length === 1 ? pool[0].id : one(yield [choose(who, 'lose', title, pool.map(face))], who), x = pool.find(c => c.id === id);
    leave(g, who, x); if (who === q) q.grudge += cfg.lossDice;
    if (x.k === 'Slippery' && !S.mute) { take(who, x); note('Slippery goes back to ' + who.name + '’s hand.'); } else { toss(g, x); say(g, who.name + ' loses ' + x.k + '.'); }
    res.lost = res.lost ? res.lost + ' and ' + x.k : x.k; return x;
  };
  if (F.has(LS, 'Medic')) note('Medic: no rat is lost.');
  else {
    const gone = []; for (let i = 0; i < (t.mods.stakes ? 2 : 1); i++) { const x = yield* lose(L, LS, losers, 'You lost the fight. Discard ' + (i ? 'another fighter' : 'one fighter')); if (x) gone.push(x); }
    rec.lost = gone.map(x => x.k).join(', ') || undefined;
    if (!LS.mute && gone.some(x => x.k === 'Martyr')) { const W = won ? p : q, WS = won ? A : B, mine = res.lost; note('Martyr takes one of the winners along.'); res.lost = null; const x = yield* lose(W, Object.assign({}, WS, { mute: true }), won ? team : D, 'Martyr! Discard one of your fighters'); res.lost = mine; if (x) rec.martyr = x.k; }
  }
  for (const [w, T] of [[p, team], [q, D]]) for (const c of T) if (c.k === 'Kamikaze' && !A.mute && w.army.includes(c)) { leave(g, w, c); toss(g, c); if (w === q) q.grudge += cfg.lossDice; note('Kamikaze is discarded after its first fight.'); }
  const burrow = F.has(LS, 'Big Burrow'); yield pause(1500); g.fight = null; win(g);
  if (burrow && L.army.length && ratsIn(L).length) { const r = yield [place(L, 1, 'burrow', 'Big Burrow: put a rat into your army')]; putDown(L, r[L.id]); say(g, 'Big Burrow: another rat joins ' + L.name + '’s army.'); }
  yield* refill(g, g.players.filter(x => x !== p));
}

module.exports = { cfg, RAT, MYST, isRat, newGame, answer, resume, askFor, byId, menu, need, targets, fighters, whyNot, sideFor, trees, most, least, ratsIn, up, say };
