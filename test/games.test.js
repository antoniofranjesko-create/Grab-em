// Plays whole games with computer players only and checks that nothing breaks or goes missing.
'use strict';
const E = require('../game/engine'), B = require('../game/bots'), assert = require('assert');
const N = +process.argv[2] || 150;
let big = 0;
function check(g) {
  const all = [...g.deck, ...g.discard, ...g.players.flatMap(p => [...p.hand, ...p.army])], ids = new Set(all.map(c => c.id));
  assert.strictEqual(ids.size, all.length, 'a card is in two places');
  for (const p of g.players) assert(p.cheese >= 0 && p.army.every(E.isRat), 'bad army or cheese');
  assert.strictEqual(g.players.reduce((a, p) => a + p.cheese, 0), 5 * g.players.length, 'cheese appeared or vanished'); big = Math.max(big, ...g.players.map(p => p.army.length)); return all.length;
}
for (const n of [3, 4, 5, 6]) {
  const s = { turns: 0, fights: 0, won: 0, gave: 0, draw: 0, half: 0, take: [0, 0, 0, 0, 0, 0], empty: 0, early: 0, army: 0, k: 0 }; big = 0; let t0 = Date.now();
  for (let i = 0; i < N; i++) {
    const g = E.newGame(Array.from({ length: n }, (_, k) => ({ id: 's' + k, name: 'P' + k, bot: true }))); let steps = 0;
    while (g.phase !== 'over') {
      if (g.pause) E.resume(g); else { const a = g.asks.find(x => !x.done && !x.optional), p = E.byId(g, a.who), e = E.answer(g, p.id, B.answer(g, p, a), a.id); assert(!e, a.type + '/' + a.why + ': ' + e); }
      const c = check(g); if (g.asks.length && g.asks[0].type === 'turn') assert(c === 60 + Object.keys(E.MYST).length, 'cards missing: ' + c); assert(++steps < 9000, 'game never ends');
    }
    s.turns += g.turns; s.early += g.turns < 2 * n; for (const p of g.players) { s.army += p.army.length; s.k++; } for (const f of g.rec.fights) { if (f.result) { s.gave++; continue; } if (!('won' in f)) continue; s.fights++; s.won += f.won; if (f.won) s.take[Math.min(5, f.stole)]++; }
    s.draw += g.rec.turns.filter(t => t.drew).length; s.half += g.rec.half.player === E.byId(g, g.winner).name; s.empty += Object.values(g.rec.emptied).reduce((a, b) => a + b, 0);
  }
  console.log(n + ' players: ' + N + ' games, ' + (s.turns / N).toFixed(1) + ' turns, ' + (s.fights / N).toFixed(1) + ' fights, attackers win ' + Math.round(100 * s.won / s.fights) + '%, gave up ' + (s.gave / N).toFixed(1) + ', drew instead ' + Math.round(100 * s.draw / s.turns) + '% of turns, half-way leader wins ' + Math.round(100 * s.half / N) + '%, empty armies ' + (s.empty / N).toFixed(2) + ', stole 1/2/3/4+ ' + s.take.slice(1, 4).concat(s.take[4] + s.take[5]).join('/') + ', over before two turns each ' + Math.round(100 * s.early / N) + '%, army at the end ' + (s.army / s.k).toFixed(1) + ' (largest ' + big + '), ' + ((Date.now() - t0) / N).toFixed(0) + ' ms a game');
}
