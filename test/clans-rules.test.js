// "Clans and bets": checks single rules and abilities one at a time.
'use strict';
const assert = require('assert'), E = require('../game/clans/engine'), F = require('../game/clans/fight'), B = require('../game/clans/bots'), K = require('../game/clans/bets'), C = require('../game/clans/cards'), cfg = E.cfg, RAT = E.RAT, eq = assert.strictEqual;
let n = 0, id = 0; const test = (name, fn) => { try { fn(); n++; } catch (e) { console.error('FAILED: ' + name); throw e; } }, rat = k => ({ id: 't' + (++id), k }), line = L => L.map(rat);
function fight(a, d, o) { o = o || {}; const X = F.begin(F.side(line(a), Object.assign({ cheese: 9 }, o.a)), F.side(line(d), Object.assign({ cheese: 9 }, o.d)), true); F.tunnel(X); F.face(X); F.dice(X); return X; }
function put(X, a, d) { X.s[0].dice.forEach((x, i) => { x.v = a[i] || 0; }); X.s[1].dice.forEach((x, i) => { x.v = d[i] || 0; }); F.total(X); return X.s[0].total + '-' + X.s[1].total; }
const duel = (a, d, av, dv, o) => put(fight(a, d, o), av, dv), again = (X, av, dv) => { const ev = F.settle(X); F.face(X); F.dice(X); X.ev = ev; return put(X, av, dv); };

test('the deck: 80 cards, 16 for each clan, 40 different bets, no traps', () => {
  const c = {}; let all = 0; for (const r of Object.values(RAT)) { c[r.clan] = (c[r.clan] || 0) + (r.copies || 1); all += r.copies || 1; assert(r.atk[1] === 6 || r.atk[1] === 8); assert(r.def[1] === 6 || r.def[1] === 8); assert(!r.trap); assert(!/[+−]\d/.test(r.text) || /total|dice|cheese/.test(r.text), r.text); assert(r.text && r.art && Number.isFinite(r.a) && Number.isFinite(r.d)); }
  eq(all, 80); eq(c.Water, 16); eq(c.Burrow, 16); eq(c.Grave, 16); eq(c.Scavengers, 16); eq(c.Tree + c['Every clan'], 16); eq(C.bets.length, 40); eq(new Set(C.bets.map(b => b.t)).size, C.bets.length); assert(C.bets.every(b => b.p >= 1 && b.p <= 5));
});
test('Chain: +3 for each Tree rat waiting behind', () => { eq(duel(['Swooper', 'Nip', 'Tuck'], ['Big Unit'], [1, 1], [1]), '8-1'); eq(duel(['Swooper', 'Canopy Crew'], ['Big Unit'], [1, 1], [1]), '8-1'); eq(duel(['Swooper', 'Diplomat'], ['Big Unit'], [1, 1], [1]), '5-1'); eq(duel(['Sniper', 'Nip'], ['Big Unit'], [4], [1]), '4-1'); });
test('Revenge: +3 for each Grave rat already beaten', () => {
  const X = fight(['Brawler', 'Zombie', 'Underdog'], ['Big Unit']); put(X, [1, 1], [8, 8]); eq(again(X, [1, 1], [8, 8]), '5-16'); eq(X.ev[0].how, 'dead'); eq(again(X, [1, 1], [8, 8]), '13-16'); eq(X.ev[0].how, 'home');
  const M = fight(['Martyr', 'Brawler'], ['Big Unit']); put(M, [1, 1], [8, 8]); eq(again(M, [1, 1], [1, 1]), '8-2');
});
test('Dig: one for each Burrow rat sent, for the whole fight, and a 1 makes the total 0', () => {
  const X = fight(['Digger', 'Sapper', 'Hoarder'], ['Big Unit']), left = L => F.digsLeft(fight(L, ['Big Unit']), 0); eq(F.digsLeft(X, 0), 3); eq(left(['Digger']), 1); eq(left(['Digger', 'Big Unit']), 1); eq(left(['Digger', 'Diplomat']), 2); eq(left(['Berserker', 'Digger']), 0); eq(F.digsLeft(X, 1), 0);
  put(X, [5, 5], [1, 1]); while (F.dig(X, 0) === 1) X.s[0].cave = 0; eq(F.digsLeft(X, 0), 3 - X.s[0].dug); const used = X.s[0].dug; put(X, [1, 1], [8, 8]); F.settle(X); F.face(X); F.dice(X); eq(F.digsLeft(X, 0), Math.max(0, 3 - used));
  let caves = 0; for (let i = 0; i < 600; i++) { const Y = fight(['Sapper'], ['Big Unit']); Y.s[0].dice.forEach(d => { d.v = 5; }); Y.s[1].dice.forEach(d => { d.v = 1; }); const v = F.dig(Y, 0); F.total(Y); eq(Y.s[0].total, v === 1 ? 0 : 10 + v); caves += v === 1; eq(F.digsLeft(Y, 0), 0); } assert(caves > 60 && caves < 150);
  for (let i = 0; i < 200; i++) { const Y = fight(['Sapper', 'Loaded Dice'], ['Big Unit']); assert(F.dig(Y, 0) !== 1); }
});
test('Backup: with two Water rats, once a fight, +3', () => {
  const X = fight(['Slippery', 'Drencher'], ['Big Unit'], { a: { home: ['General', 'Sapper'] } }), A = X.s[0]; eq(A.water, 2); assert(F.backupReady(A, ['Sapper'])); F.join(A, { id: 'z', k: 'Sapper' }); assert(!F.backupReady(A, ['General'])); assert(!A.home.includes('Sapper')); put(X, [1, 1], [8, 8]); again(X, [1, 1], [8, 8]); eq(again(X, [1, 1], [1, 1]), '5-2');
  eq(F.side(line(['Shoal Rat']), {}).water, 2); eq(F.side(line(['Slippery']), { home: ['General'] }).water, 1);
});
test('ties: rolled again unless one side wins ties', () => {
  const tie = (a, d, v, w) => { const X = fight([a], [d]); put(X, v, w); return X.tie ? 'again' : X.win; };
  eq(tie('Big Unit', 'Big Unit', [4, 4], [4, 4]), 'again'); eq(tie('Swooper', 'Big Unit', [4, 4], [4, 4]), true); eq(tie('Big Unit', 'Swooper', [8], [8]), 'again'); eq(tie('Big Unit', 'Bouncer', [4, 4], [4, 4]), false); eq(tie('Swooper', 'Bouncer', [4, 4], [4, 4]), 'again'); eq(tie('Loner', 'Big Unit', [4, 4], [4, 4]), true); eq(tie('Big Unit', 'Loner', [4, 4], [4, 4]), false);
});
test('stealing: two, and one for each rat still standing', () => {
  const s = (a, o) => { const X = fight(a, ['Big Unit']); put(X, [99, 99], [1]); F.settle(X); return F.steal(X, Object.assign({ cheese: 9 }, o)).n; };
  eq(s(['Brawler']), 3); eq(s(['Brawler', 'Sniper']), 4); eq(s(['Brawler', 'Sniper', 'Nip']), 5); eq(s(['Pickpocket']), 4); eq(s(['Brawler', 'Getaway Driver']), 5); eq(s(['Brawler', 'Sniper', 'Nip'], { vault: true }), 4); eq(s(['Brawler', 'Sniper', 'Nip'], { cheese: 2 }), 2);
});
test('other abilities', () => {
  eq(duel(['Big Unit', 'Sniper', 'Drencher'], ['Big Unit'], [4], [5]), '4-2'); eq(duel(['Big Unit'], ['Stone Wall'], [4], [1]), '4-5'); eq(duel(['Big Unit'], ['Bin Lid'], [8, 8], [1]), '10-1'); eq(duel(['Copycat', 'Small Fry'], ['Big Unit'], [1], [1]), '2-1'); eq(duel(['Big Unit', 'Small Fry'], ['Berserker'], [1], [1]), '1-2'); eq(duel(['Big Unit'], ['Slugger', 'Sniper'], [4], [1]), '4-1'); eq(duel(['Berserker'], ['Big Unit'], [4], [1]), '8-1');
  const G = fight(['Growth Spurt'], ['Big Unit', 'Big Unit']); put(G, [8], [1]); eq(again(G, [8], [1]), '12-1');
  const N = fight(['Nine Lives'], ['Big Unit']); put(N, [1], [8]); eq(F.settle(N)[0].how, 'back'); F.face(N); F.dice(N); put(N, [1], [8]); eq(F.settle(N)[0].how, 'dead');
  const R = fight(['Grave Robber'], ['Big Unit', 'Ghost']); put(R, [8, 8], [1]); eq(F.settle(R)[0].rob, true);
  eq(duel(['Big Unit'], ['Blackout'], [6, 3], [1, 1]), '8-2'); eq(duel(['Blackout'], ['Big Unit'], [4], [8, 3]), '4-8'); eq(duel(['Big Unit'], ['Undertow'], [4, 4], [3]), '6-3');
  const beaten = k => { const Z = fight(['Big Unit', 'Brawler'], [k, 'Slugger']); put(Z, [6, 6], [1, 1]); return Z; };
  for (const [v, low] of [[[2, 3], true], [[3, 3], false]]) { const Z = fight(['Big Unit', 'Brawler'], ['Landmine', 'Slugger']); put(Z, [6, 6], v); F.settle(Z); eq(Z.s[0].line.some(x => x.k === 'Big Unit'), !low); assert(!Z.s[1].line.some(x => x.k === 'Landmine')); }
  { const Z = fight(['Landmine', 'Slugger'], ['Big Unit', 'Brawler']); put(Z, [1], [6, 6]); F.settle(Z); assert(Z.s[1].line.some(x => x.k === 'Big Unit')); }
  { const Z = beaten('Landmine'), ev = F.settle(Z); assert(!Z.s[0].line.some(x => x.k === 'Big Unit') && !Z.s[1].line.some(x => x.k === 'Landmine')); eq(ev.length, 2); }
  { const Z = beaten('Snare'); eq(again(Z, [6, 6], [1, 1]), '10-5'); } { const Z = beaten('Ghost'); eq(again(Z, [6, 6], [1, 1]), '8-5'); }
  for (let i = 0; i < 200; i++) { const Z = fight(['Gambler'], ['Big Unit']), S = Z.s[0]; S.call = 5; F.roll(Z, 0); F.roll(Z, 1); F.total(Z); const v = S.dice[0].v, off = Math.abs(v - 5); eq(S.total, v * (!off ? 3 : off < 3 ? 2 : 1)); }
  assert(F.onlyD6('Copycat') && !F.onlyD6('Big Unit')); eq(F.income(['Miser', 'Doorman', 'Diplomat', 'Spy']), 4);
});
test('bets', () => {
  const r = Object.assign({ won: true, fled: false, gave: false, sent: [2, 2], lost: [1, 2], ties: 0, traps: 0, backup: 0, stole: 3, duels: [{ a: 5, b: 13, win: false, pa: 0, pb: 0, da: [5], db: [8, 5] }, { a: 9, b: 4, win: true, pa: 1, pb: 0, da: [9], db: [4] }, { a: 9, b: 1, win: true, pa: 1, pb: 1, da: [9], db: [1] }] }), w = t => K.CHECK[t](r);
  eq(w('Whoever loses the 1st duel wins the fight'), true); eq(w('A total of exactly 13'), true); eq(w('The attacker wins the 1st duel'), false); eq(w('The attacker wins the 2nd duel'), true); eq(w('The defender’s 3rd rat fights'), false); eq(w('Exactly 3 duels'), true); eq(w('A duel won by 8 or more'), true); eq(w('Both sides lose a rat'), true); eq(w('One rat wins 3 duels in a row'), false); eq(w('A total of 2 or less'), true);
});

// ---------- the table ----------
const setup = N => { const g = E.newGame(Array.from({ length: N || 4 }, (_, i) => ({ id: 's' + i, name: 'P' + i }))); return g; };
const step = (g, choose) => { if (g.pause) return E.resume(g); const a = g.asks.find(x => !x.done), p = E.byId(g, a.who); let v = choose && choose(a, p, g); if (v === undefined) v = B.answer(g, p, a); const e = E.answer(g, p.id, v, a.id); assert(!e, a.type + ': ' + e); };
const until = (g, f, choose) => { let i = 0; while (!f(g)) { step(g, choose); assert(++i < 5000, 'never happened'); } };
const mine = g => g.asks[0] && g.asks[0].type === 'turn' && !g.asks[0].done;
const give = (p, army, hand) => { p.free = false; p.army = army.map(rat); p.hand = (hand || []).map(rat); };

test('a bet can come true before the fight ends, and then stays true', () => {
  const i = x => C.bets.findIndex(b => b.t === x), d = { a: 9, b: 1, win: true, pa: 0, pb: 0, da: [9], db: [1] }, r = { lost: [0, 1], ties: 1, traps: 0, backup: 0, duels: [d, d, d] };
  assert(K.early(i('A tie'), r)); assert(!K.early(i('Exactly 3 duels'), r)); assert(!K.early(i('The attacker wins without losing a rat'), r)); for (const t of K.LATE) assert(K.CHECK[t], t);
  for (let k = 0; k < 40; k++) { const g = setup(4); let n = 0; while (g.phase !== 'over' && n < 6) { step(g); const f = g.fight, b = f && f.bets; if (f && f.result && b && b.done && !f.seenHit) { f.seenHit = 1; n++; (b.hit || []).forEach((h, j) => assert(!h || b.done[j], C.bets[b.cards[j]].t)); b.cards.forEach((c, j) => { if (b.done[j] && !K.LATE.has(C.bets[c].t)) assert(b.hit && b.hit[j], C.bets[c].t); }); } } }
});

test('the start: 12 cheese, nine cards each, three rats free', () => {
  const g = setup(4), P = g.players; eq(P.map(p => p.cheese).join(), '12,12,12,12'); eq(g.deck.length, 80 - 36); eq(P[0].hand.length, 9); eq(P[0].pile.length, 0); eq(g.asks.length, 4); eq(g.asks[0].n, 3); eq(setup(3).players[0].cheese, 15); eq(setup(8).players[0].hand.length + setup(8).players[0].pile.length, 8); eq(setup(8).rounds, 2);
  until(g, mine, a => (a.why === 'plus' ? [] : undefined)); eq(g.phase, 'play'); for (const p of P) { assert(p.army.length >= 3); const c = 12 + F.income(p.army.map(x => x.k)); eq(p.cheese, c); }
});
test('extra rats and new cards cost 1 cheese, six rats at most, and both can be paid only before attacking', () => {
  const g = setup(4); until(g, mine); const p = E.byId(g, g.turn); give(p, ['Big Unit', 'Brawler', 'Sniper'], ['Drencher', 'Big Unit', 'Drill Sergeant', 'Bouncer']); p.cheese = 5; const id = k => p.hand.find(c => c.k === k).id, act = a => E.answer(g, p.id, a);
  eq(act({ do: 'rat', id: id('Drencher') }), null); eq(p.cheese, 4); eq(p.army.length, 4); eq(act({ do: 'undo' }), null); eq(p.cheese, 5); eq(p.army.length, 3); act({ do: 'rat', id: id('Drill Sergeant') }); eq(E.menu(g, p).price, 0); act({ do: 'rat', id: id('Bouncer') }); eq(p.cheese, 4); eq(E.menu(g, p).price, 1);
  const d = g.deck.length; eq(act({ do: 'buy' }), null); eq(p.cheese, 3); eq(g.deck.length, d - 1); eq(E.menu(g, p).undo, null); act({ do: 'rat', id: id('Drencher') }); assert(E.menu(g, p).full); assert(act({ do: 'rat', id: p.hand[0].id })); p.cheese = 0; eq(E.menu(g, p).buy, false);
});
test('giving up before the fight costs 5, keeps the rats and returns the bets', () => {
  const g = setup(4); until(g, mine); const p = E.byId(g, g.turn), q = g.players.find(x => x !== p), O = g.players.filter(x => x !== p && x !== q); give(p, ['Big Unit', 'Brawler', 'Sniper']); give(q, ['Big Unit', 'Brawler', 'Sniper']); for (const x of g.players) x.cheese = 10;
  E.answer(g, p.id, { do: 'attack', target: q.id }); eq(g.asks.length, 2); eq(g.asks[0].type, 'bet'); g.fight.bets.cards = [C.bets.findIndex(b => b.t === 'A tie'), C.bets.findIndex(b => b.t === 'The defender gives up')]; E.answer(g, O[0].id, 0); eq(O[0].cheese, 10); E.answer(g, O[1].id, 1);
  eq(O[0].cheese + O[1].cheese, 18); eq(g.asks.map(a => a.type).join(), 'send,send'); assert(E.answer(g, p.id, [])); E.answer(g, p.id, [p.army[0].id]); E.answer(g, q.id, []); eq(g.fight.result.gave, true); eq(p.cheese, 15); eq(q.cheese, 5); eq(q.army.length, 3); eq(O[0].cheese, 10); eq(O[1].cheese, 10 + C.bets.find(b => b.t === 'The defender gives up').p);
});
test('beaten rats go to the beaten pile, both sides fill up to three, and everything comes back next round', () => {
  let seen = 0; for (let i = 0; i < 12; i++) { const g = setup(4); until(g, mine); until(g, x => x.round === 2 || x.phase === 'over', (a, p, x) => { if (a.type === 'turn' && x.t.attacks === 0) for (const w of x.players) if (w !== p && w.hand.length + w.pile.length + w.lost.length) assert(w.army.length >= 3 || w.army.length + w.hand.length + w.pile.length + w.lost.length < 3, 'not filled up'); if (x.players.some(w => w.lost.length)) seen++; return undefined; }); if (g.phase === 'over') continue; for (const p of g.players) eq(p.lost.length, 0); } assert(seen);
});
test('the defender may give up, and the attacker may go home, after a duel', () => {
  let a1 = 0, b1 = 0; for (let i = 0; i < 60 && !(a1 && b1); i++) { const g = setup(4); until(g, mine); until(g, x => x.round > 1, a => (a.why === 'retreat' ? i % 2 === 0 : a.why === 'giveup' ? false : a.type === 'send' && a.side ? a.able.slice(0, a.max) : undefined)); for (const f of g.rec.fights) { if (f.fled) a1++; if (f.result === 'gave up' && f.duels) b1++; } } assert(a1 && b1);
});
test('Lighthouse lets the defender see the attackers first; Doorman allows two rats a side', () => {
  const g = setup(4); until(g, mine); const p = E.byId(g, g.turn), q = g.players.find(x => x !== p); give(p, ['Big Unit', 'Brawler', 'Sniper']); give(q, ['Lighthouse', 'Doorman', 'Sniper']); for (const x of g.players) x.cheese = x === p || x === q ? 10 : 0; E.answer(g, p.id, { do: 'attack', target: q.id }); eq(g.asks.length, 1); eq(g.asks[0].who, p.id); eq(g.asks[0].max, 2); E.answer(g, p.id, [p.army[1].id]); eq(g.asks[0].who, q.id); eq(g.asks[0].max, 2); eq(g.fight.team[0].k, 'Brawler');
});
console.log(n + ' "Clans and bets" rule checks passed');
