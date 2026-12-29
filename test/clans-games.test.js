// "Clans and bets": whole games with computer players only. Checks that nothing breaks or goes missing, and prints how the games go.
'use strict';
const E = require('../game/clans/engine'), B = require('../game/clans/bots'), assert = require('assert'), N = +process.argv[2] || 40, sizes = process.argv[3] ? process.argv[3].split(',').map(Number) : [3, 4, 5, 6, 7, 8];
function check(g) {
  const all = [...g.deck, ...g.players.flatMap(p => [...p.hand, ...p.army, ...p.pile, ...p.lost])], ids = new Set(all.map(c => c.id)); assert.strictEqual(ids.size, all.length, 'a card is in two places');
  for (const p of g.players) assert(p.cheese >= 0 && p.army.length <= 6, 'bad army or cheese'); return all.length;
}
for (const n of sizes) {
  const s = { fights: 0, won: 0, gave: 0, fled: 0, ties: 0, half: 0, halfN: 0, seat: Array(n).fill(0), cheese: 0, low: 0, pay: 0, buy: 0, inc: 0, bets: 0, bwon: 0, zero: 0, zn: 0, asks: 0, duels: 0 }, t0 = Date.now(), rat = {};
  for (let i = 0; i < N; i++) {
    const g = E.newGame(Array.from({ length: n }, (_, k) => ({ id: 's' + k, name: 'P' + k, bot: true }))); let steps = 0; g.onFight = R => { s.ties += R.ties > 0; s.duels += R.duels.length; };
    while (g.phase !== 'over') { if (g.pause) E.resume(g); else { s.asks++; const a = g.asks.find(x => !x.done && !x.optional), p = E.byId(g, a.who), e = E.answer(g, p.id, B.answer(g, p, a), a.id); assert(!e, a.type + '/' + a.why + ': ' + e); } const c = check(g); if (g.asks.length && g.asks[0].type === 'turn') assert.strictEqual(c, 80, 'cards missing: ' + c); assert(++steps < 20000, 'game never ends'); }
    assert.strictEqual(g.turns, n * g.rounds); for (const w of g.winners) s.seat[g.players.findIndex(p => p.id === w)] += 1 / g.winners.length; if (g.rec.half) { s.halfN++; s.half += g.rec.half.player === E.byId(g, g.winner).name; } s.cheese += E.byId(g, g.winner).cheese; s.low += Math.min(...g.players.map(p => p.cheese));
    for (const t of g.rec.turns) { s.pay += t.played.length; s.buy += t.bought; } s.inc += Object.values(g.rec.income).reduce((a, b) => a + b, 0); for (const c of g.rec.cheese) for (const x of c) { s.zero += !x; s.zn++; }
    for (const f of g.rec.fights) { s.fights++; s.gave += f.result === 'gave up'; s.won += f.won ? 1 : 0; s.fled += f.fled ? 1 : 0; for (const b of f.bets || []) { s.bets++; s.bwon += b.won; } }
  }
  const pr = N * n * E.cfg.rounds[n], P = x => Math.round(100 * x) + '%'; console.log(n + ' players, ' + E.cfg.rounds[n] + ' rounds: ' + (s.fights / N).toFixed(1) + ' fights, attackers win ' + P(s.won / (s.fights - s.gave)) + ' of those fought, gave up ' + P(s.gave / s.fights) + ', went home ' + P(s.fled / s.fights) + ', duels ' + (s.duels / s.fights).toFixed(1) + ' | winner ' + (s.cheese / N).toFixed(1) + ', lowest ' + (s.low / N).toFixed(1) + ', no cheese ' + P(s.zero / s.zn) + ', half-way leader wins ' + P(s.half / Math.max(1, s.halfN)) + ', seats ' + s.seat.map(x => Math.round(100 * x / N)).join('/') + ' | each player each round: paid rats ' + (s.pay / pr).toFixed(2) + ', new cards ' + (s.buy / pr).toFixed(2) + ', Scavengers ' + (s.inc / pr).toFixed(2) + ' | bets a fight ' + (s.bets / s.fights).toFixed(2) + ', won ' + P(s.bwon / Math.max(1, s.bets)) + ' | ' + Math.round((Date.now() - t0) / N) + ' ms a game, ' + Math.round(s.asks / N) + ' questions');
}
