// Checks single rules and abilities one at a time.
'use strict';
const assert = require('assert'), E = require('../game/engine'), F = require('../game/fight'), B = require('../game/bots'), cfg = E.cfg, RAT = E.RAT;
let n = 0, id = 0; const test = (name, fn) => { fn(); n++; }, eq = assert.strictEqual;
const rat = (k, o) => Object.assign({ id: 't' + (++id), k }, o);
function ctx(a, d, oa, od, trees) { const c = { trees: trees || 0, s: [Object.assign({ rats: a.map(k => rat(k)), army: 5, cheese: 5 }, oa), Object.assign({ rats: d.map(k => rat(k.replace('*', ''), { fresh: k.endsWith('*') })), army: 5, cheese: 5 }, od)] }; c.traps = F.traps(c); F.tunnel(c); F.makeDice(c); return c; }
const dice = S => S.dice.map(d => d.f).sort((a, b) => a - b).join(',');
function fix(c, a, d) { c.s[0].dice.forEach((x, i) => { x.v = a[i]; }); c.s[1].dice.forEach((x, i) => { x.v = d[i]; }); F.effects(c); F.totals(c); return [c.s[0].total, c.s[1].total]; }
const total = (a, d, av, dv, oa, od, trees) => fix(ctx(a, d, oa, od, trees), av, dv).join('-');

test('dice', () => {
  eq(dice(ctx(['Big Unit'], ['Old Boiler']).s[1]), '6,6,6'); eq(dice(ctx(['Nip', 'Tuck'], ['Slugger']).s[0]), '8,8,8,8'); eq(dice(ctx(['Diva'], ['Slugger'], { army: 3 }).s[0]), '6'); eq(dice(ctx(['Diva'], ['Slugger'], { army: 4 }).s[0]), '12,12');
  eq(dice(ctx(['Copycat', 'Kamikaze'], ['Slugger']).s[0]), '12,12,12,12'); eq(dice(ctx(['Pickpocket', 'Big Unit'], ['Bouncer', 'Slugger']).s[0]), '8,8'); eq(dice(ctx(['Kamikaze'], ['Shrinker']).s[0]), '6,6');
  eq(dice(ctx(['Slugger'], ['Slugger'], {}, { extra: 2 }).s[1]), '6,6,6'); eq(dice(ctx(['Tunneller', 'Slugger'], ['Slugger', 'Bouncer']).s[1]), '8,8');
});
test('bonuses', () => {
  eq(total(['Slugger'], ['Slugger'], [4], [4]), '7-4'); eq(total(['Twin Fangs'], ['Slugger'], [3, 3], [1]), '10-1'); eq(total(['Shoal Rat', 'Slugger'], ['Slugger'], [1, 1], [1]), '8-1');
  eq(total(['Canopy Crew', 'Long Shot'], ['Slugger'], [2, 5], [1]), '12-1'); eq(total(['Swooper'], ['Slugger'], [2], [1]), '7-1'); eq(total(['Swooper'], ['Sniper'], [2], [1]), '2-1'); eq(total(['Slugger'], ['Stone Wall', 'Digger'], [1], [2, 2, 3]), '4-11');
  eq(total(['Berserker'], ['Slugger'], [4], [1]), '8-1'); eq(total(['Berserker', 'Digger'], ['Slugger'], [4, 1], [1]), '13-1'); eq(total(['Underdog'], ['Slugger'], [5], [1], { least: true }), '10-1'); eq(total(['Loner'], ['Slugger'], [5], [1]), '8-1');
  eq(total(['Ghost'], ['Slugger'], [2], [1], {}, {}, 9), '8-1'); eq(total(['Slugger'], ['Miser'], [2], [1], {}, { cheese: 8 }), '5-7'); eq(total(['Drill Sergeant', 'Big Unit'], ['Slugger'], [1, 2, 3], [1]), '10-1');
  eq(total(['Slugger'], ['Shield Captain', 'Bin Lid'], [2], [1, 1, 1, 2]), '5-9'); eq(total(['Diplomat', 'Slugger'], ['Slugger'], [1, 2], [1]), '10-1'); eq(total(['Diplomat', 'Blind Mouse'], ['Slugger'], [1, 2], [1]), '3-1');
  eq(total(['Blind Mouse', 'Blind Mouse'], ['Slugger'], [1, 2], [1]), '11-1'); eq(total(['Blind Mouse', 'Blind Mouse', 'Blind Mouse'], ['Slugger'], [1, 2, 3], [1]), '22-1');
});
test('changing dice', () => {
  eq(total(['Drencher'], ['Bouncer'], [5], [1, 6]), '5-6'); eq(total(['Sniper'], ['Bouncer'], [5], [3, 7]), '5-6'); eq(total(['Big Unit'], ['Bin Lid'], [8, 4], [1, 1]), '9-2');
  const c = ctx(['Loaded Dice'], ['Slugger']); for (let i = 0; i < 200; i++) { F.roll(c.s[0]); assert(c.s[0].dice[0].v !== 1); c.s[0].dice[0].was = []; }
  const a = ctx(['Acrobat'], ['Slugger']); a.s[0].dice[0].v = 1; F.flip(a.s[0], a.s[0].dice[0].id); eq(a.s[0].dice[0].v, 8);
  const x = ctx(['Firecracker'], ['Slugger']); const [t] = fix(x, [8], [1]); assert(t >= 9 && t <= 16); eq(x.s[0].match, 1);
});
test('traps need a fresh rat and no Sapper', () => {
  eq(total(['Big Unit'], ['Undertow*'], [8, 4], [5]), '4-5'); eq(total(['Big Unit'], ['Undertow'], [8, 4], [5]), '12-5'); eq(total(['Big Unit'], ['Snare*'], [8, 5], [5]), '6-5'); eq(total(['Sapper', 'Big Unit'], ['Snare*', 'Slugger'], [1, 8, 5], [5, 1]), '14-6');
});
test('Gambler and Mind Reader', () => {
  let c = ctx(['Gambler'], ['Slugger']); c.s[0].call = 5; c.s[0].right = true; eq(fix(c, [5], [1])[0], 10);
  c = ctx(['Big Unit'], ['Mind Reader']); c.s[1].guess = 10; eq(fix(c, [8, 3], [5])[0], 5); c = ctx(['Big Unit'], ['Mind Reader']); c.s[1].guess = 9; eq(fix(c, [8, 3], [5])[0], 11);
});
test('stealing', () => {
  const s = (a, v, o, d) => { const c = ctx(a, d || ['Slugger']); fix(c, v, (d || [1]).map(() => 1)); return F.steal(c, cfg, Object.assign({ cheese: 5 }, o)).n; };
  eq(s(['Big Unit'], [5, 6]), 1); eq(s(['Big Unit'], [5, 5]), 2); eq(s(['Big Unit', 'Slugger'], [5, 5, 5]), 3); eq(s(['Big Unit'], [5, 5], { vault: true }), 1); eq(s(['Big Unit'], [5, 5], { cheese: 1 }), 1);
  eq(s(['Pickpocket'], [8]), 2); eq(s(['Getaway Driver', 'Pickpocket'], [8, 7]), 3); eq(s(['Slugger'], [8], { double: true }), 2);
  const c = ctx(['Loner', 'Slugger'], ['Slugger']); fix(c, [5, 5], [1]); eq(F.steal(c, cfg, { cheese: 5 }).n, 2);     // a D12 and a D8 can match
});

// ---------- the table ----------
function table(k) {                        // a game past set-up, with the first player about to act and everything else emptied
  const g = E.newGame(Array.from({ length: k || 3 }, (_, i) => ({ id: 's' + i, name: 'P' + i }))); while (g.phase === 'setup') { const a = g.asks.find(x => !x.done); E.answer(g, a.who, B.answer(g, E.byId(g, a.who), a), a.id); }
  const P = g.players; const give = (p, army, hand) => { p.army = army.map(x => rat(x.replace('*', ''), { up: !x.endsWith('*') })); p.hand = (hand || []).map(x => rat(x)); }; for (const p of P) give(p, ['Slugger', 'Digger', 'Medic']); g.discard = []; return { g, P, give };
}
const go = g => { while (g.pause) E.resume(g); }, act = (g, a) => { const e = E.answer(g, g.turn, a); go(g); return e; }, reply = (g, p, a) => { const e = E.answer(g, p.id, a); go(g); return e; }, ask = (g, p) => E.askFor(g, p.id);
const same = (g) => { E.askFor(g, g.turn).menu = E.menu(g, E.byId(g, g.turn)); };
function finish(g) { let i = 0; const f = g.fight; while (g.fight === f && f && i++ < 50) { if (g.pause) { E.resume(g); continue; } const a = g.asks.find(x => !x.done); E.answer(g, a.who, B.answer(g, E.byId(g, a.who), a), a.id); } }

test('small army plays two, otherwise one', () => { const { g, P, give } = table(); give(P[0], ['Slugger', 'Medic'], ['Digger', 'Loner', 'Miser']); eq(E.menu(g, P[0]).rats, 2); act(g, { do: 'rat', id: P[0].hand[0].id, up: true }); eq(E.menu(g, P[0]).rats, 1); assert(act(g, { do: 'draw' })); act(g, { do: 'rat', id: P[0].hand[0].id, up: true }); eq(E.menu(g, P[0]).rats, 0); eq(E.menu(g, P[0]).draw, true); });
test('no limit on the army', () => { const { g, P, give } = table(); give(P[0], ['Slugger', 'Medic', 'Digger', 'Loner', 'Miser', 'Nip', 'Tuck', 'Ghost'], ['Slugger']); eq(act(g, { do: 'rat', id: P[0].hand[0].id, up: true }), null); eq(P[0].army.length, 9); });
test('who can attack whom', () => {
  const { g, P, give } = table(); const w = (t, q) => E.whyNot(g, P[0], P[q || 1], t.map(k => P[0].army.find(c => c.k === k)));
  give(P[0], ['Kingslayer', 'General', 'Slugger', 'Blind Mouse', 'Blind Mouse', 'Blind Mouse', 'Old Boiler']); eq(w(['Slugger', 'Kingslayer']), null); P[2].cheese = 6; assert(w(['Kingslayer'])); eq(w(['Kingslayer'], 2), null); eq(w(['General', 'Slugger', 'Blind Mouse']), null); assert(w(['Kingslayer', 'Slugger', 'Blind Mouse'], 2)); eq(E.whyNot(g, P[0], P[1], P[0].army.filter(c => c.k === 'Blind Mouse')), null);
  give(P[1], ['Doorman']); assert(w(['Slugger', 'General'])); eq(w(['Slugger']), null); P[1].siesta = true; assert(w(['Slugger'])); P[1].siesta = false; P[1].cheese = 0; assert(w(['Slugger'])); assert(!E.fighters(P[0]).some(c => c.k === 'Old Boiler'));
});
test('giving up a cheese', () => { const { g, P, give } = table(); act(g, { do: 'rat', id: P[0].hand.find(E.isRat)?.id, up: false }); give(P[0], ['Slugger', 'Digger', 'Medic'], []); act(g, { do: 'attack', target: P[1].id, rats: [P[0].army[0].id] }); eq(ask(g, P[1]).type, 'defend'); reply(g, P[1], []); eq(P[0].cheese, 6); eq(P[1].cheese, 4); eq(P[1].army.length, 3); eq(P[1].grudge, 0); eq(g.turn, P[1].id); });
test('nobody who can defend', () => { const { g, P, give } = table(); give(P[0], ['Slugger', 'Digger', 'Medic'], []); give(P[1], ['Hit and Run']); act(g, { do: 'attack', target: P[1].id, rats: [P[0].army[0].id] }); eq(P[1].cheese, 4); eq(P[1].army.length, 1); });
test('empty army refills at once and off-turn', () => {
  for (let i = 0; i < 300; i++) { const { g, P, give } = table(); give(P[0], ['Kamikaze', 'Big Unit', 'General', 'Slugger'], []); give(P[1], ['Slugger'], ['Digger', 'Loner', 'Hoarder']); act(g, { do: 'attack', target: P[1].id, rats: P[0].army.slice(0, 2).map(c => c.id) }); reply(g, P[1], [P[1].army[0].id]); finish(g); if (P[1].army.length) continue; const c = P[1].cheese; eq(ask(g, P[1]).why, 'refill'); reply(g, P[1], [{ id: P[1].hand[0].id, up: true }, { id: P[1].hand[2].id, up: false }]); eq(P[1].cheese, c); eq(P[1].army.length >= 2, true); return; } assert(false, 'never emptied');
});
test('losing attackers may go again, winners may not', () => {
  let won = 0, lost = 0; for (let i = 0; i < 200 && !(won && lost); i++) { const { g, P, give } = table(); give(P[0], ['Slugger', 'Loner', 'Big Unit'], []); act(g, { do: 'attack', target: P[1].id, rats: [P[0].army[1].id] }); reply(g, P[1], [P[1].army[0].id]); const f = g.fight; finish(g); if (f.result.won) { won++; eq(g.turn, P[1].id); eq(P[1].army.length, 2); } else { lost++; eq(g.turn, P[0].id); eq(P[0].army.length, 2); eq(E.menu(g, P[0]).attack, true); eq(E.menu(g, P[0]).draw, false); } } assert(won && lost);
});
test('Open Season lets a winner attack again', () => { for (let i = 0; i < 100; i++) { const { g, P, give } = table(); give(P[0], ['Kamikaze', 'Loner', 'Big Unit'], ['Open Season']); act(g, { do: 'card', id: P[0].hand[0].id }); act(g, { do: 'attack', target: P[1].id, rats: [P[0].army[0].id] }); reply(g, P[1], []); eq(g.turn, P[0].id); eq(E.menu(g, P[0]).attack, true); act(g, { do: 'attack', target: P[1].id, rats: [P[0].army[1].id] }); reply(g, P[1], []); eq(g.turn, P[1].id); } });
test('nine cheese wins at once', () => { const { g, P, give } = table(); give(P[0], ['Slugger', 'Digger', 'Medic'], []); P[0].cheese = 8; act(g, { do: 'attack', target: P[1].id, rats: [P[0].army[0].id] }); reply(g, P[1], []); eq(g.phase, 'over'); eq(g.winner, P[0].id); });
test('Slippery comes back, Martyr pays, Medic saves, Kamikaze goes', () => {
  const seen = {}; for (let i = 0; i < 1500; i++) { const k = ['Slippery', 'Martyr', 'Medic', 'Kamikaze'][i % 4], { g, P, give } = table(); give(P[0], ['Big Unit', 'General', 'Slugger'], []); give(P[1], [k, 'Slugger', 'Slugger'], []); act(g, { do: 'attack', target: P[1].id, rats: [P[0].army[0].id, P[0].army[1].id] }); reply(g, P[1], [P[1].army[0].id, P[1].army[1].id]); const f = g.fight, c0 = P[1].cheese; finish(g); if (!f.result.won) continue; seen[k] = 1; const A = P[1].army.map(c => c.k), took = f.result.n;
    if (k === 'Slippery') { assert(P[1].hand.some(c => c.k === k) || g.turn !== P[1].id); assert(!A.includes(k)); } if (k === 'Martyr') { eq(P[1].cheese, c0 - took); assert(!A.includes(k)); eq(P[0].army.length, 2); } if (k === 'Medic') eq(A.filter(x => x === 'Medic' || x === 'Slugger').length >= 3, true); if (k === 'Kamikaze') assert(!A.includes(k)); } eq(Object.keys(seen).length, 4);
});
test('an extra D6 for each rat lost defending, gone when your turn starts', () => {
  for (let i = 0; i < 400; i++) { const { g, P, give } = table(4); for (const p of P) give(p, ['Big Unit', 'General', 'Slugger', 'Digger'], []); const hit = (a, k) => { act(g, { do: 'attack', target: P[3].id, rats: P[a].army.slice(0, 2).map(c => c.id) }); reply(g, P[3], P[3].army.slice(-2).map(c => c.id)); const n = g.fight.ctx.s[1].dice.filter(d => !d.k).length; eq(n, k); const f = g.fight; finish(g); return f.result.won; };
    if (!hit(0, 0)) continue; eq(P[3].grudge, 1); act(g, { do: 'rat', id: P[1].hand.find(E.isRat).id, up: false }); P[1].army = P[1].army.slice(0, 4); if (!hit(1, 1)) continue; eq(P[3].grudge, 2); act(g, { do: 'rat', id: P[2].hand.find(E.isRat).id, up: false }); act(g, { do: 'draw' }); eq(g.turn, P[3].id); eq(P[3].grudge, 0); return; } assert(false, 'never happened');
});
test('Big Burrow replaces a lost rat, Night Raid allows only one defender', () => {
  let g, P, give, ok = 0; for (let i = 0; i < 80 && ok < 2; i++) { ({ g, P, give } = table()); give(P[0], ['Slugger', 'Digger', 'Medic', 'Loner'], []); give(P[2], ['Big Burrow', 'Slugger', 'Digger'], ['Miser', 'Spy']); act(g, { do: 'attack', target: P[2].id, rats: P[0].army.slice(0, 2).map(c => c.id) }); reply(g, P[2], P[2].army.slice(0, 2).map(c => c.id)); const f = g.fight; let n = 0; while (g.fight === f && n++ < 60) { if (g.pause) E.resume(g); else { const a = g.asks.find(x => !x.done); E.answer(g, a.who, B.answer(g, E.byId(g, a.who), a), a.id); } } if (!f.result.won) continue; ok++; eq(ask(g, P[2]).why, 'burrow'); eq(reply(g, P[2], [{ id: P[2].hand[0].id, up: false }]), null); eq(P[2].army.length, 3); eq(P[2].grudge, 1); } assert(ok);
  ({ g, P, give } = table()); give(P[0], ['Slugger', 'Digger', 'Medic'], ['Night Raid']); act(g, { do: 'card', id: P[0].hand[0].id }); act(g, { do: 'attack', target: P[1].id, rats: P[0].army.slice(0, 2).map(c => c.id) }); eq(ask(g, P[1]).max, 1);
});
test('Photo Finish, Growth Spurt and Blackout', () => {
  let c = ctx(['Slugger'], ['Bouncer']); eq((fix(c, [4], [3, 4]), c.win), false); c.mods = { plus: 2 }; eq(fix(c, [4], [3, 4]).join('-'), '9-7'); eq(fix(c, [4], [4, 5]).join('-'), '9-9'); eq(c.win, false);
  c = { trees: 0, mods: { giant: true }, s: [{ rats: [rat('Big Unit'), rat('Slugger')], army: 5 }, { rats: [rat('Slugger')], army: 5 }] }; c.traps = []; F.makeDice(c); eq(dice(c.s[0]), '12,12,12'); eq(dice(c.s[1]), '6');
  c = { trees: 0, s: [{ rats: [rat('Slugger'), rat('Diva')], army: 1, mute: true }, { rats: [rat('Snare', { fresh: true })], army: 1, mute: true }] }; c.traps = F.traps(c); F.makeDice(c); eq(c.traps.length, 0); eq(dice(c.s[0]), '8,12,12'); eq(fix(c, [1, 1, 1], [9]).join('-'), '3-9');
});
test('High Stakes costs the loser two', () => { let ok = 0; for (let i = 0; i < 60 && !ok; i++) { const { g, P, give } = table(); give(P[0], ['Slugger', 'Digger', 'Loner'], ['High Stakes']); give(P[2], ['Slugger', 'Digger', 'Loner', 'Sniper']); act(g, { do: 'card', id: P[0].hand[0].id }); act(g, { do: 'attack', target: P[2].id, rats: P[0].army.slice(0, 2).map(c => c.id) }); reply(g, P[2], P[2].army.slice(0, 2).map(c => c.id)); const f = g.fight; finish(g); eq((f.result.won ? P[2] : P[0]).army.length, f.result.won ? 2 : 1); if (f.result.won) { eq(P[2].grudge, 2); ok = 1; } } assert(ok); });
test('Mystery cards never change how much cheese anyone has', () => {
  for (const k of Object.keys(E.MYST)) for (let i = 0; i < 6; i++) { const { g, P, give } = table(4); for (const p of P) give(p, ['Slugger', 'Big Unit', 'Snare*'], []); g.discard = [rat('Medic')]; P[0].hand = [rat(k)]; eq(act(g, { do: 'card', id: P[0].hand[0].id }), null); let n = 0; while (g.show && n++ < 40) { if (g.pause) { E.resume(g); continue; } const a = g.asks.find(x => !x.done); eq(E.answer(g, a.who, B.answer(g, E.byId(g, a.who), a), a.id), null); } assert(!g.show, k); assert(P.every(p => p.cheese === 5), k); }
});
test('hidden card ids say nothing', () => { const a = E.newGame([0, 1, 2].map(i => ({ id: 's' + i, name: 'P' + i }))); const k = a.deck.map(c => c.k).join(); const b = E.newGame([0, 1, 2].map(i => ({ id: 's' + i, name: 'P' + i }))); assert(k !== b.deck.map(c => c.k).join()); });
void same; console.log(n + ' rule checks passed');
