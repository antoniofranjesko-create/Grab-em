// How good is every "Clans and bets" rat? Plays whole games with computer players and prints, for each rat, how often the player who was DEALT it won
// (the deal is random, so this is a fair test) and how often a player who had it in their army won. node tools/clans-balance.js 500 4 > out.json
'use strict';
const E = require('../game/clans/engine'), B = require('../game/clans/bots'), K = require('../game/clans/bets'), [N, P] = [+process.argv[2] || 200, +process.argv[3] || 4];
const rat = {}, bet = {}, clan = {}, sum = { games: 0, fights: 0, won: 0, gave: 0, cheese: 0, half: 0, halfWon: 0, zero: 0, seat: Array(P).fill(0), place: Array(P).fill(0) }, get = k => rat[k] || (rat[k] = { dealt: 0, dealtWon: 0, had: 0, hadWon: 0, sentA: 0, wonA: 0, sentD: 0, heldD: 0 });
for (let i = 0; i < N; i++) {
  const g = E.newGame(Array.from({ length: P }, (_, k) => ({ id: 's' + k, name: 'P' + k, bot: true }))), had = new Map(), dealt = g.players.map(p => [p.id, [...p.pile, ...p.hand, ...p.army].map(c => c.k)]);
  g.onFight = (R, f) => { sum.fights++; sum.gave += R.gave; sum.won += R.won || R.gave; for (const t of K.names) { const b = bet[t] || (bet[t] = [0, 0, 0]), w = K.CHECK[t](R); b[0]++; b[1] += w; b[2] += !w && R.gave; } };
  while (g.phase !== 'over') { if (g.pause) E.resume(g); else { const a = g.asks.find(x => !x.done && !x.optional), p = E.byId(g, a.who); E.answer(g, p.id, B.answer(g, p, a), a.id); } for (const p of g.players) for (const c of p.army) { if (!had.has(c.k)) had.set(c.k, new Set()); had.get(c.k).add(p.id); } }
  const w = id => (g.winners.includes(id) ? 1 / g.winners.length : 0); sum.games++; sum.cheese += E.byId(g, g.winner).cheese; g.players.forEach((p, k) => { sum.seat[k] += w(p.id); sum.zero += !p.cheese; }); g.players.map(p => p.cheese).sort((a, b) => b - a).forEach((c, k) => { sum.place[k] += c; });
  if (g.rec.half) { sum.half++; sum.halfWon += w(g.players.find(p => p.name === g.rec.half.player).id); }
  for (const [id, L] of dealt) for (const k of new Set(L)) { const r = get(k); r.dealt++; r.dealtWon += w(id); } for (const [k, S] of had) for (const id of S) { const r = get(k); r.had++; r.hadWon += w(id); }
  for (const f of g.rec.fights) { const A = f.result ? 1 : f.won ? 1 : 0; for (const k of f.send || []) { const r = get(k); r.sentA++; r.wonA += A; } for (const k of f.defend || []) { const r = get(k); r.sentD++; r.heldD += 1 - A; } }
}
console.log(JSON.stringify({ P, sum, rat, bet }));
