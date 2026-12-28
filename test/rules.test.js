// Checks single rules and abilities one at a time.
'use strict';
const assert = require('assert'), E = require('../game/engine'), F = require('../game/fight'), B = require('../game/bots'), cfg = E.cfg, RAT = E.RAT;
let n = 0, id = 0; const test = (name, fn) => { try { fn(); n++; } catch (e) { console.error('FAILED: ' + name); throw e; } }, eq = assert.strictEqual;
const rat = (k, o) => Object.assign({ id: 't' + (++id), k }, o);
const line = L => L.map(k => rat(k));
function fight(a, d, o) { o = o || {}; const X = F.begin(F.side(line(a), Object.assign({ cheese: 5 }, o.a)), F.side(line(d), Object.assign({ cheese: 5 }, o.d)), o.mods, true); F.tunnel(X); F.face(X); F.dice(X); return X; }
const dice = (X, z) => X.s[z].dice.map(d => d.f).sort((a, b) => a - b).join(',');
function put(X, a, d) { X.s[0].dice.forEach((x, i) => { x.v = a[i] || 0; }); X.s[1].dice.forEach((x, i) => { x.v = d[i] || 0; }); F.total(X); return X.s[0].total + '-' + X.s[1].total; }
const duel = (a, d, av, dv, o) => put(fight(a, d, o), av, dv);
const again = (X, av, dv) => { F.settle(X); F.face(X); F.dice(X); return put(X, av, dv); };       // settle this duel, then play the next

test('dice', () => {
  eq(dice(fight(['Big Unit'], ['Slugger']), 0), '8,8'); eq(dice(fight(['Diva', 'Digger'], ['Slugger']), 0), '6'); eq(dice(fight(['Diva'], ['Slugger']), 0), '6');
  const Y = fight(['Digger', 'Diva'], ['Slugger', 'Digger']); put(Y, [1], [6]); F.settle(Y); F.face(Y); F.dice(Y); eq(dice(Y, 0), '8,8,8');
  eq(dice(fight(['Copycat'], ['Bouncer']), 0), '8,8'); eq(dice(fight(['Big Unit'], ['Shrinker']), 0), '6'); eq(dice(fight(['Slugger', 'Digger'], ['Digger'], { mods: { giant: true } }), 0), '8,8'); eq(dice(fight(['Slugger'], ['Shrinker'], { mods: { giant: true } }), 0), '6');
  eq(dice(fight(['Slugger'], ['Slugger'], { d: { extra: 2 } }), 1), '6,6,6'); eq(dice(fight(['Slugger'], ['Spy'], { d: { home: ['Old Boiler'] } }), 1), '6,8'); eq(dice(fight(['Slugger'], ['Spy', 'Digger'], { d: { home: ['Old Boiler'] } }), 1), '8');
});
test('extra dice for lost rats help the first defender only', () => { const X = fight(['Slugger'], ['Slugger', 'Digger'], { d: { extra: 2 } }); eq(dice(X, 1), '6,6,6'); put(X, [8], [1, 1, 1]); F.settle(X); F.face(X); F.dice(X); eq(dice(X, 1), '6,6'); });
test('fighting', () => {
  eq(duel(['Slugger'], ['Digger'], [4], [4]), '7-4'); eq(duel(['Slugger', 'Digger'], ['Digger'], [4], [4]), '9-4'); eq(duel(['Twin Fangs'], ['Digger'], [3, 3], [1]), '10-1'); eq(duel(['Pickpocket'], ['Bouncer'], [3], [2, 3]), '3-8'); eq(duel(['Digger'], ['Bouncer'], [3], [2, 3]), '3-8'); eq(duel(['Slugger'], ['Bouncer'], [3], [2, 3]), '6-5');
  eq(duel(['Shoal Rat', 'Slugger', 'Miser'], ['Digger'], [1], [1]), '7-1'); eq(duel(['Swooper'], ['Slugger'], [2], [1]), '6-1'); eq(duel(['Berserker'], ['Digger'], [4], [1]), '8-1'); eq(duel(['Loner'], ['Digger'], [5], [1]), '9-1'); eq(duel(['Loner', 'Digger'], ['Digger'], [5], [1]), '5-1');
  eq(duel(['Underdog'], ['Digger', 'Digger'], [5], [1]), '10-1'); eq(duel(['Underdog'], ['Digger'], [5], [1]), '5-1'); eq(duel(['Digger'], ['Stone Wall'], [5], [1, 2]), '5-8'); eq(duel(['Digger'], ['Stone Wall', 'Digger'], [5], [1, 2]), '5-5'); eq(duel(['Drencher'], ['Digger'], [5], [5]), '9-5'); eq(duel(['Drencher'], ['Bouncer'], [5], [1, 6]), '5-10'); eq(duel(['Firecracker'], ['Swooper'], [5], [5]), '9-5'); eq(duel(['Sapper'], ['Medic'], [5], [2, 2]), '9-4'); eq(duel(['Digger'], ['Sapper'], [5], [5]), '5-5'); eq(duel(['Digger'], ['Digger', 'Stone Wall'], [5], [1]), '5-1');
  eq(duel(['Digger'], ['Miser'], [5], [1], { d: { cheese: 7 } }), '5-8'); eq(duel(['Nip', 'Tuck'], ['Digger'], [2], [1]), '9-1'); eq(duel(['Nip', 'Spy'], ['Digger'], [2], [1]), '5-1'); eq(duel(['Tuck', 'Digger'], ['Digger'], [2], [1]), '2-1'); eq(duel(['Blind Mouse', 'Blind Mouse', 'Blind Mouse'], ['Digger'], [2], [1]), '10-1');
  eq(duel(['Big Unit'], ['Bin Lid'], [8, 4], [1, 1]), '9-2');
  const X = fight(['Berserker'], ['Digger', 'Digger']); eq(put(X, [4], [1]), '8-1'); eq(again(X, [4], [1]), '12-1');
  const W = fight(['Digger'], ['Digger', 'Big Burrow']); put(W, [5], [1]); eq(again(W, [5], [1, 2]), '5-7'); eq(duel(['Digger'], ['Big Burrow'], [5], [1, 2]), '5-3');
  const Z = fight(['Firecracker'], ['Digger']), t = +put(Z, [8], [1]).split('-')[0]; assert(t >= 9 && t <= 16);
});
test('waiting rats help until they step up', () => {
  eq(duel(['Digger', 'Sniper'], ['Digger'], [5], [5]), '5-3'); eq(duel(['Digger'], ['Digger', 'Sniper'], [5], [5]), '3-5'); eq(duel(['Digger', 'Drencher'], ['Digger'], [5], [5]), '5-4');
  eq(duel(['Swooper', 'Canopy Crew'], ['Digger'], [2], [5]), '5-5'); eq(duel(['Digger', 'Canopy Crew'], ['Digger'], [2], [5]), '2-5'); eq(duel(['Big Unit', 'Drill Sergeant'], ['Digger'], [2, 1], [5]), '6-5'); eq(duel(['Digger', 'Diplomat'], ['Digger'], [2], [5]), '4-5'); eq(duel(['Swooper', 'Diplomat'], ['Digger'], [2], [5]), '2-5');
  const X = fight(['Digger', 'Sniper'], ['Digger']); eq(put(X, [1], [5]), '1-3'); eq(again(X, [3], [5]), '3-5');
  const Y = fight(['Digger', 'Loaded Dice'], ['Digger']); for (let i = 0; i < 100; i++) { F.roll(Y, 0); assert(Y.s[0].dice[0].v !== 1); }
});
test('helping from home', () => { eq(duel(['Digger', 'Digger'], ['Digger'], [2], [5], { a: { home: ['General'] } }), '5-5'); eq(duel(['Digger'], ['Digger'], [2], [5], { d: { home: ['Shield Captain'] } }), '2-8'); const X = fight(['Digger', 'Digger'], ['Digger'], { a: { home: ['General'] } }); eq(put(X, [1], [5]), '4-5'); eq(again(X, [1], [5]), '1-5'); });
test('rare combos', () => {
  eq(duel(['Big Unit', 'Slugger', 'Drill Sergeant'], ['Digger'], [2, 1], [5]), '10-5'); eq(duel(['Big Unit', 'Digger', 'Drill Sergeant'], ['Digger'], [2, 1], [5]), '6-5'); eq(duel(['Snare', 'Copycat', 'Canopy Crew'], ['Digger'], [2], [5]), '9-5');
  const second = home => { const X = fight(['Big Unit'], ['Digger', 'Bin Lid'], { d: { home } }); put(X, [8, 8], [1]); return again(X, [4], [2, 2]); };
  eq(second(['Shield Captain']), '4-4'); eq(second(['Shield Captain', 'Doorman']), '4-7'); eq(second(['Shield Captain', 'Spy']), '4-4');
});
test('changing dice', () => { const X = fight(['Acrobat'], ['Slugger']); X.s[0].dice[0].v = 1; F.flip(X, 0, X.s[0].dice[0].id); eq(X.s[0].dice[0].v, 8); });
test('traps go off when they step up from behind another rat, for one duel, and not against Sapper', () => {
  const second = (a, d, z) => { const X = fight(a, d); put(X, z ? [8, 8] : [1], z ? [1] : [9, 9]); F.settle(X); F.face(X); return X; };
  const go2 = (X, av, dv) => { F.dice(X); return put(X, av, dv); };
  eq(duel(['Big Unit'], ['Undertow', 'Digger'], [8, 4], [5]), '12-5'); eq(duel(['Big Unit'], ['Snare'], [8, 5], [5]), '13-5');
  let X = second(['Big Unit'], ['Digger', 'Undertow'], 1); eq(X.traps.join(), ',Undertow'); eq(go2(X, [8, 4], [5]), '4-5');
  X = second(['Digger', 'Digger'], ['Digger', 'Snare'], 1); eq(go2(X, [8], [3]), '4-3'); X = second(['Big Unit', 'Digger'], ['Digger', 'Snare'], 1); eq(go2(X, [2, 2], [5]), '2-5'); eq(again(X, [8], [5]), '8-5');
  X = second(['Big Unit', 'Sapper'], ['Digger', 'Snare'], 1); eq(X.traps.join(), ','); 
  X = second(['Digger', 'Undertow'], ['Bouncer'], 0); eq(X.traps.join(), 'Undertow,'); eq(go2(X, [5], [8, 2]), '5-5');     // attackers can hide a trap too
  X = second(['Big Unit'], ['Digger', 'Landmine'], 1); eq(X.traps[1], 'Landmine'); eq(F.settle(X, true).length, 2); eq(X.s[0].line.length + X.s[1].line.length, 0);
  X = fight(['Big Unit'], ['Digger', 'Snare'], { mods: { mute: true } }); put(X, [8, 8], [1]); F.settle(X); eq(F.face(X).join(), ',');
});
test('Gambler and Mind Reader', () => {
  let X = fight(['Gambler'], ['Digger']); X.s[0].call = 5; X.s[0].dice[0].v = 6; X.s[0].right = 1; eq(put(X, [6], [1]), '12-1'); X = fight(['Gambler'], ['Digger']); X.s[0].right = 2; eq(put(X, [6], [1]), '18-1'); let hit = 0; for (let i = 0; i < 300; i++) { X.s[0].call = 5; F.roll(X, 0); eq(X.s[0].right, [2, 1][Math.abs(X.s[0].dice[0].v - 5)] || 0); hit += X.s[0].right > 0; } assert(hit > 40 && hit < 120);
  X = fight(['Big Unit'], ['Mind Reader']); X.s[1].guess = 10; eq(put(X, [8, 3], [5]), '5-5'); X = fight(['Big Unit'], ['Mind Reader']); X.s[1].guess = 8; eq(put(X, [8, 3], [5]), '11-5');
});
test('who leaves the line', () => {
  const how = (a, d, av, dv) => { const X = fight(a, d); put(X, av, dv); return F.settle(X).map(e => e.z + e.r.k + ':' + e.how).join(' '); };
  eq(how(['Digger'], ['Miser'], [8], [1]), '1Miser:dead'); eq(how(['Digger'], ['Digger'], [5], [5]), '0Digger:dead'); eq(how(['Digger'], ['Slippery'], [8], [1, 1]), '1Slippery:hand'); eq(how(['Digger'], ['Martyr'], [8], [1]), '1Martyr:dead 0Digger:dead'); eq(how(['Kamikaze'], ['Digger'], [9, 9], [1]), '1Digger:dead 0Kamikaze:dead'); eq(how(['Kamikaze', 'Medic'], ['Digger'], [1, 1], [9]), '0Kamikaze:dead');
  const X = fight(['Digger', 'Medic'], ['Digger', 'Digger']); put(X, [1], [9]); eq(F.settle(X)[0].how, 'back'); eq(X.s[0].line.map(r => r.k).join(), 'Medic,Digger'); eq(X.s[0].lost, 0); F.face(X); F.dice(X); put(X, [1], [9]); eq(F.settle(X)[0].how, 'dead');
  const G = fight(['Digger'], ['Ghost', 'Digger']); put(G, [8], [1]); F.settle(G); F.face(G); F.dice(G); eq(put(G, [8], [5]), '4-5');
});
test('Tunneller', () => { const X = fight(['Tunneller'], ['Bouncer', 'Digger']); eq(X.s[1].line.length, 1); eq(X.s[1].line[0].k, 'Digger'); eq(fight(['Tunneller'], ['Bouncer']).s[1].line.length, 1); eq(fight(['Digger', 'Tunneller'], ['Bouncer', 'Digger']).s[1].line.length, 2); });
test('stealing: one for each attacker still standing, two at most', () => {
  const s = (a, o, more) => { const X = fight(a, ['Digger']); put(X, [9, 9], [1]); F.settle(X); Object.assign(X, more); return F.steal(X, cfg, Object.assign({ cheese: 5 }, o)).n; };
  eq(s(['Digger']), 1); eq(s(['Digger', 'Digger']), 2); eq(s(['Digger', 'Digger', 'Digger']), 2); eq(s(['Digger', 'Pickpocket']), 3); eq(s(['Digger', 'Getaway Driver']), 3); eq(s(['Getaway Driver']), 1); eq(s(['Pickpocket', 'Getaway Driver']), 3); eq(s(['Slippery', 'Getaway Driver']), 3); eq(s(['Digger', 'Pickpocket'], { double: true }), 3); eq(s(['Loner']), 2); eq(s(['Loner', 'Digger']), 2); eq(s(['Digger', 'Digger'], { vault: true }), 1); eq(s(['Digger', 'Digger'], { cheese: 1 }), 1); eq(s(['Digger'], { double: true }), 2);
  const X = fight(['Digger'], ['Miser']); put(X, [8], [1]); F.settle(X); eq(F.steal(X, cfg, { cheese: 5 }).n, 2);
});
test('Blackout switches every ability off', () => { eq(duel(['Slugger', 'Sniper'], ['Stone Wall'], [4], [1, 2], { mods: { mute: true }, a: { home: ['General'] } }), '4-3'); });

// ---------- the table ----------
function table(k) {                        // a game past set-up, with the first player about to act and everything else emptied
  const g = E.newGame(Array.from({ length: k || 3 }, (_, i) => ({ id: 's' + i, name: 'P' + i }))); while (g.phase === 'setup') { const a = g.asks.find(x => !x.done); E.answer(g, a.who, B.answer(g, E.byId(g, a.who), a), a.id); }
  const P = g.players; const give = (p, army, hand) => { p.army = army.map(x => rat(x)); p.hand = (hand || []).map(x => rat(x)); }; for (const p of P) give(p, ['Slugger', 'Digger', 'Medic']); g.discard = []; return { g, P, give };
}
const go = g => { while (g.pause) E.resume(g); }, act = (g, a) => { const e = E.answer(g, g.turn, a); go(g); return e; }, reply = (g, p, a) => { const e = E.answer(g, p.id, a); go(g); return e; }, ask = (g, p) => E.askFor(g, p.id);
function finish(g, choose) { let i = 0; const f = g.fight; while (g.fight === f && f && i++ < 90) { if (g.pause) { E.resume(g); continue; } const a = g.asks.find(x => !x.done), c = choose && choose(a); E.answer(g, a.who, c == null ? B.answer(g, E.byId(g, a.who), a) : c, a.id); } }
const stay = a => (a.why === 'retreat' ? true : null), hit = (g, p, q, k) => act(g, { do: 'attack', target: q.id, rats: p.army.slice(0, k || 1).map(c => c.id) });

test('one rat a turn, two with a small army, none after attacking', () => {
  const { g, P, give } = table(); give(P[0], ['Slugger', 'Medic'], ['Digger', 'Loner', 'Miser']); eq(E.menu(g, P[0]).rats, 2); act(g, { do: 'rat', id: P[0].hand[0].id }); eq(E.menu(g, P[0]).rats, 1); eq(E.menu(g, P[0]).attack, true); act(g, { do: 'rat', id: P[0].hand[0].id }); eq(E.menu(g, P[0]).rats, 0); assert(act(g, { do: 'rat', id: P[0].hand[0].id })); eq(E.menu(g, P[0]).draw, true);
  give(P[0], ['Slugger', 'Medic', 'Digger'], ['Loner', 'Miser', 'Open Season']); g.t.need = null; g.t.placed = 0; act(g, { do: 'card', id: P[0].hand[2].id }); hit(g, P[0], P[1]); reply(g, P[1], []); eq(g.turn, P[0].id); eq(E.menu(g, P[0]).rats, 0); eq(E.menu(g, P[0]).attack, true); hit(g, P[0], P[1]); reply(g, P[1], []); eq(g.turn, P[1].id);
});
test('who can attack whom', () => {
  const { g, P, give } = table(); const w = (t, q) => E.whyNot(g, P[0], P[q || 1], t.map(k => P[0].army.find(c => c.k === k)));
  give(P[0], ['Kingslayer', 'General', 'Slugger', 'Digger', 'Old Boiler']); eq(w(['Slugger', 'Kingslayer', 'General']), null); assert(w(['Slugger', 'Kingslayer', 'General', 'Digger'])); P[2].cheese = 6; assert(w(['Kingslayer'])); eq(w(['Kingslayer'], 2), null);
  give(P[1], ['Doorman']); assert(w(['Slugger', 'General', 'Digger'])); eq(w(['Slugger', 'General']), null); P[1].siesta = true; assert(w(['Slugger'])); P[1].siesta = false; P[1].cheese = 0; assert(w(['Slugger'])); assert(!E.fighters(P[0]).some(c => c.k === 'Old Boiler'));
});
test('giving up a cheese', () => { const { g, P } = table(); hit(g, P[0], P[1]); eq(ask(g, P[1]).type, 'defend'); eq(ask(g, P[1]).max, 3); assert(!g.feed.some(x => x.text.includes('Slugger') && x.kind === 'fight'), 'the log names the attackers too early'); reply(g, P[1], []); eq(P[0].cheese, 6); eq(P[1].cheese, 4); eq(P[1].army.length, 3); eq(P[1].grudge, 0); eq(g.turn, P[1].id); });
test('nobody who can defend', () => { const { g, P, give } = table(); give(P[1], ['Hit and Run']); hit(g, P[0], P[1]); eq(P[1].cheese, 4); eq(P[1].army.length, 1); });
test('one attacker can meet three defenders, in the chosen order', () => { const { g, P } = table(); hit(g, P[0], P[1]); const D = [P[1].army[2], P[1].army[0], P[1].army[1]].map(c => c.id); E.answer(g, P[1].id, D); while (g.pause) E.resume(g); eq(g.fight.count.join(), '1,3'); eq(g.fight.X.s[1].line.map(r => r.id).join(), D.join()); });
test('going home keeps the rats and steals nothing', () => {
  let ok = 0; for (let i = 0; i < 200 && !ok; i++) { const { g, P, give } = table(); give(P[0], ['Digger', 'Digger', 'Digger']); give(P[1], ['Digger', 'Digger', 'Digger']); hit(g, P[0], P[1], 3); reply(g, P[1], P[1].army.map(c => c.id)); const f = g.fight; finish(g, a => (a.why === 'retreat' ? false : null)); if (!f.result || !f.result.fled) continue; ok++; eq(P[0].cheese, 5); eq(P[1].cheese, 5); eq(f.duel, 1); eq(P[0].army.length + P[1].army.length, 5); eq(g.turn, P[1].id); } assert(ok);
});
test('an empty army gets three rats at once', () => {
  for (let i = 0; i < 300; i++) { const { g, P, give } = table(); give(P[0], ['Big Unit', 'Hit and Run', 'Slugger'], []); give(P[1], ['Slugger'], ['Digger', 'Loner', 'Hoarder']); hit(g, P[0], P[1], 3); reply(g, P[1], [P[1].army[0].id]); finish(g, stay); if (P[1].army.length) continue; const c = P[1].cheese; eq(ask(g, P[1]).why, 'refill'); eq(ask(g, P[1]).n, 3); reply(g, P[1], P[1].hand.map(x => x.id)); eq(P[1].cheese, c); eq(P[1].army.length, 3); return; } assert(false, 'never emptied');
});
test('an extra D6 for each rat lost defending, gone when your turn starts', () => {
  for (let i = 0; i < 400; i++) { const { g, P, give } = table(4); for (const p of P) give(p, ['Big Unit', 'Hit and Run', 'Digger', 'Bouncer', 'Digger'], []); hit(g, P[0], P[3], 2); reply(g, P[3], P[3].army.slice(2, 5).map(c => c.id)); finish(g, stay); const lost = P[3].grudge; if (g.turn !== P[1].id || lost < 2) continue; eq(P[3].army.length, 5 - lost); hit(g, P[1], P[3], 2); reply(g, P[3], [P[3].army[0].id]); eq(g.fight.X.s[1].dice.filter(d => d.why === 'lost rats').length, lost); finish(g, stay); if (g.turn !== P[2].id) continue; act(g, { do: 'draw' }); eq(g.turn, P[3].id); eq(P[3].grudge, 0); return; } assert(false, 'never happened');
});
test('nine cheese wins at once', () => { const { g, P } = table(); P[0].cheese = 8; hit(g, P[0], P[1]); reply(g, P[1], []); eq(g.phase, 'over'); eq(g.winner, P[0].id); });
test('three cheese is the most in one turn', () => { const { g, P, give } = table(); give(P[0], ['Slugger', 'Digger', 'Digger'], ['Open Season']); act(g, { do: 'card', id: P[0].hand[0].id }); g.t.got[P[0].id] = 2; hit(g, P[0], P[1]); reply(g, P[1], []); eq(P[0].cheese, 6); eq(g.turn, P[1].id); });      // no second attack, Open Season or not
test('Night Raid, High Stakes and Big Burrow', () => {
  let { g, P, give } = table(); give(P[0], ['Slugger', 'Digger', 'Medic'], ['Night Raid']); act(g, { do: 'card', id: P[0].hand[0].id }); hit(g, P[0], P[1], 2); eq(ask(g, P[1]).max, 1); assert(E.answer(g, P[1].id, P[1].army.slice(0, 2).map(c => c.id)));
  let won = 0, lost = 0, dug = 0; for (let i = 0; i < 400 && !(won && lost && dug); i++) { ({ g, P, give } = table()); give(P[0], ['Big Unit', 'Slugger', 'Digger', 'Digger'], ['High Stakes']); give(P[1], ['Big Burrow', 'Digger', 'Digger', 'Digger', 'Digger'], ['Miser', 'Spy']); act(g, { do: 'card', id: P[0].hand[0].id }); hit(g, P[0], P[1], 2); reply(g, P[1], P[1].army.slice(0, 2).map(c => c.id)); const f = g.fight; finish(g, stay); const A = f.X.s[0].lost, D = f.X.s[1].lost;
    if (f.result.won) { won++; eq(P[1].army.length, 5 - D - 1); eq(P[0].army.length, 4 - A + 1); if (ask(g, P[1]) && ask(g, P[1]).why === 'burrow') { dug++; reply(g, P[1], [P[1].hand[0].id]); eq(P[1].army.length, 5 - D); } } else { lost++; eq(P[0].army.length, 4 - A - 1); } } assert(won && lost && dug);
});
test('Cheese Trap pays before the duel; Coffee Rat goes again; Double Down pays two', () => {
  let { g, P, give } = table(); give(P[0], ['Kamikaze', 'Digger', 'Digger']); give(P[1], ['Tunneller', 'Cheese Trap', 'Digger']); let paid = 0; for (let i = 0; i < 60 && !paid; i++) { ({ g, P, give } = table()); give(P[0], ['Big Unit', 'Digger', 'Digger']); give(P[1], ['Tunneller', 'Cheese Trap', 'Digger']); hit(g, P[0], P[1], 3); reply(g, P[1], P[1].army.slice(0, 2).map(c => c.id)); const f = g.fight; finish(g, stay); if (f.duel > 1 && f.gone[1].some(x => x.k === 'Tunneller')) { paid++; assert(g.feed.some(x => x.text.includes(' gives ') && x.text.includes('1 cheese'))); } } assert(paid);
  let c = 0, d = 0; for (let i = 0; i < 300 && !(c && d); i++) { ({ g, P, give } = table()); give(P[0], ['Coffee Rat', 'Digger', 'Digger']); give(P[1], ['Double Down', 'Digger', 'Digger']); hit(g, P[0], P[1]); reply(g, P[1], [P[1].army[0].id]); eq(ask(g, P[1]).why, 'double'); reply(g, P[1], true); const f = g.fight; finish(g, stay); if (f.result.won) { c++; eq(P[0].cheese, 7); eq(g.turn, P[0].id); eq(E.menu(g, P[0]).attack, true); } else { d++; eq(P[0].cheese, 3); eq(P[1].cheese, 7); } } assert(c && d);
});
test('Undo takes back a rat or a Mystery card, step by step', () => {
  const { g, P, give } = table(); give(P[0], ['Slugger', 'Digger'], ['Plus One', 'Loner', 'Miser', 'Photo Finish']); const H = P[0].hand.map(c => c.id).join(), deck = g.deck.map(c => c.id).join(); eq(E.menu(g, P[0]).undo, null); assert(act(g, { do: 'undo' }));
  act(g, { do: 'rat', id: P[0].hand[0].id }); eq(E.menu(g, P[0]).undo, 'Plus One'); eq(E.menu(g, P[0]).rats, 2); act(g, { do: 'rat', id: P[0].hand[0].id }); act(g, { do: 'card', id: P[0].hand[1].id }); eq(g.t.mods.plus, 2); eq(E.menu(g, P[0]).undo, 'Photo Finish');
  eq(act(g, { do: 'undo' }), null); eq(g.t.mods.plus, undefined); eq(E.menu(g, P[0]).special, true); act(g, { do: 'undo' }); act(g, { do: 'undo' }); eq(P[0].hand.map(c => c.id).join(), H); eq(P[0].army.length, 2); eq(E.menu(g, P[0]).rats, 2); eq(g.discard.length, 0); eq(g.deck.map(c => c.id).join(), deck); eq(E.menu(g, P[0]).undo, null); eq(g.t.log.played.length, 0); eq(g.rec.mystery.length, 0);
  for (let i = 0; i < 2; i++) { act(g, { do: 'rat', id: P[0].hand[0].id }); eq(act(g, { do: 'undo' }), null); } act(g, { do: 'rat', id: P[0].hand[0].id }); eq(E.menu(g, P[0]).undo, null);      // five a turn
});
test('no Undo after drawing, looking at a hand, or somebody else choosing', () => {
  const { g, P, give } = table(); give(P[0], ['Slugger'], ['Loner', 'Hoarder', 'Cat!']); act(g, { do: 'rat', id: P[0].hand[0].id }); eq(E.menu(g, P[0]).undo, 'Loner'); act(g, { do: 'rat', id: P[0].hand[0].id }); eq(E.menu(g, P[0]).undo, null);
  const t = table(); t.give(t.P[0], ['Slugger'], ['Cat!']); act(t.g, { do: 'card', id: t.P[0].hand[0].id }); for (const q of t.P.slice(1)) reply(t.g, q, [q.army[0].id]); eq(E.menu(t.g, t.P[0]).undo, null);
  const w = table(); w.give(w.P[0], ['Slugger'], ['Wanted']); act(w.g, { do: 'card', id: w.P[0].hand[0].id }); reply(w.g, w.P[0], [w.P[1].army[0].id]); eq(w.P[1].army.length, 2); act(w.g, { do: 'undo' }); eq(w.P[1].army.length, 3); eq(w.P[0].hand.length, 1);
});
test('an attack can be called off until the defender chooses', () => {
  const { g, P, give } = table(); give(P[0], ['Slugger', 'Digger'], ['Loner', 'Digger']); act(g, { do: 'rat', id: P[0].hand[0].id }); hit(g, P[0], P[1]); eq(ask(g, P[0]).type, 'takeback'); eq(reply(g, P[0], true), null); eq(g.fight, null); eq(g.rec.fights.length, 0); eq(g.turn, P[0].id); eq(E.menu(g, P[0]).attack, true); eq(E.menu(g, P[0]).undo, 'Loner'); act(g, { do: 'undo' }); eq(P[0].army.length, 2);
  hit(g, P[0], P[1]); reply(g, P[1], []); eq(P[0].cheese, 6); eq(g.turn, P[1].id);
});
test('a secret pick can be changed while others are still choosing', () => {
  const g = E.newGame([1, 2, 3].map(i => ({ id: 's' + i, name: 'P' + i }))), [a, b] = g.players, pick = p => p.hand.filter(E.isRat).slice(0, 3).map(c => c.id); eq(E.reopen(g, a.id), false); E.answer(g, a.id, pick(a)); eq(ask(g, a), undefined); eq(E.reopen(g, a.id), true); eq(ask(g, a).prev.join(), pick(a).join()); const other = a.hand.filter(E.isRat).slice(-3).map(c => c.id); E.answer(g, a.id, other); E.answer(g, b.id, pick(b)); const c = g.players[2]; E.answer(g, c.id, c.hand.filter(E.isRat).slice(0, 4).map(x => x.id)); eq(g.phase, 'play'); eq(a.army.map(x => x.id).join(), other.join()); eq(E.reopen(g, a.id), false);
});
test('Spy takes a rat from a hand', () => { const { g, P, give } = table(); give(P[0], ['Slugger'], ['Spy']); give(P[1], ['Slugger'], ['Loner', 'Cat!']); give(P[2], ['Slugger'], ['Cat!']); act(g, { do: 'rat', id: P[0].hand[0].id }); eq(ask(g, P[0]).opts.length, 1); reply(g, P[0], [P[1].id]); eq(ask(g, P[0]).opts.map(o => o.k).join(), 'Loner'); reply(g, P[0], [P[1].hand[0].id]); eq(P[0].hand.map(c => c.k).join(), 'Loner'); eq(P[1].hand.length, 1); eq(E.menu(g, P[0]).undo, null); });
test('Searchlight shows the defenders before the attacker settles', () => {
  const { g, P, give } = table(); give(P[0], ['Slugger', 'Digger', 'Loner'], ['Searchlight']); act(g, { do: 'card', id: P[0].hand[0].id }); hit(g, P[0], P[1]); reply(g, P[1], P[1].army.slice(0, 2).map(c => c.id)); const a = ask(g, P[0]); eq(a.type, 'lineup'); eq(a.guard.map(c => c.k).join(), 'Slugger,Digger'); assert(E.answer(g, P[0].id, [])); eq(E.answer(g, P[0].id, [P[0].army[2].id, P[0].army[1].id]), null); while (g.pause) E.resume(g); eq(g.fight.X.s[0].line.map(r => r.k).join(), 'Loner,Digger');
});
test('only D6 and D8', () => { for (const [k, r] of Object.entries(RAT)) for (const x of [r.atk, r.def]) assert(x[1] === 6 || x[1] === 8, k); });
test('every card can be read', () => { for (const [k, r] of Object.entries(RAT)) assert(r.text && r.clan && r.job && r.art && r.atk.length === 2 && r.def.length === 2, k); eq(Object.keys(RAT).length, 58); eq(Object.keys(E.MYST).length, 15); });
console.log(n + ' rule checks passed');
