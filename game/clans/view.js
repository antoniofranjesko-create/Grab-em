// "Clans and bets": what one player is allowed to see, and the notes that can be downloaded after a game.
'use strict';
const E = require('./engine'), { BETS } = E;
const STAGES = ['calls', 'roll', 'dig', 'change', 'duel', 'end'];

// base: what the server adds for every mode (version, code, clock, names, who is online)
function view(g, me, ask, base) {
  const f = g.fight, over = g.phase === 'over', online = Object.fromEntries(base.players.map(p => [p.id, p]));
  const v = Object.assign(base, {
    mode: 'clans', round: g.round, rounds: g.rounds, first: g.first, deck: g.deck.length, winners: g.winners, pile: me.pile.map(c => c.k).sort(), lost: me.lost.map(c => c.k), mods: [],
    players: g.players.map(p => Object.assign(online[p.id], { cheese: p.cheese, hand: p.hand.length, pile: p.pile.length, lost: p.lost.length, free: p.free, army: p.army.map(c => ({ id: c.id, k: c.k })) })),
    hand: me.hand.map(c => ({ id: c.id, k: c.k, isNew: !!c.isNew })), show: g.show, summary: over ? summary(g) : null,
  });
  if (ask) {
    const { check, now, done, ...rest } = ask; v.ask = rest;
    if (ask.type === 'turn') { const m = v.ask.menu = { ...ask.menu }; m.targets = {}; for (const q of g.players) if (q !== me) m.targets[q.id] = E.whyNot(g, me, q); }
  }
  if (f) {
    // Only the two fighting rats are open to everyone. The rest of a line is known to its owner alone (Lighthouse sees the attackers).
    const S = f.X && f.X.s, own = z => (z ? f.def : f.att) === me.id || (!z && f.scout && f.def === me.id), front = z => (f.pair ? f.pair[z] : S[z].line[0]), known = (z, r) => own(z) || f.met[r.id] || r.backup;
    const face = (z, r, i) => (known(z, r) ? { id: r.id, k: r.k } : { id: 'q' + z + i }), gone = (z, r) => f.gone[z].some(x => x.id === r.id);
    const line = z => { const fr = front(z); return { front: fr ? { ...face(z, fr, 0), out: gone(z, fr) } : null, wait: S[z].line.filter(r => r !== fr).map((r, i) => face(z, r, i + 1)), gone: f.gone[z].filter(r => !fr || r.id !== fr.id).map((r, i) => ({ ...face(z, r, 'g' + i), how: r.how })), left: S[z].line.length }; };
    const sum = !!f.shown, dice = z => (S[z].dice && STAGES.includes(f.stage) ? S[z].dice.map(d => ({ id: d.id, f: d.f, why: d.why, v: f.roll[z] ? d.v : null, was: d.was.map(w => w.why) })) : null);
    const b = f.bets, bets = b && { cards: b.cards, open: b.open, on: b.open ? b.on : {}, done: b.done, hit: b.hit || null, back: !!b.back, got: b.got || null };
    v.fight = { n: f.n, att: f.att, def: f.def, stage: f.stage, duel: f.duel, tries: f.tries || 0, team: !S && f.team && own(0) ? f.team : null, count: f.count, notes: f.notes, roll: f.roll, shown: f.shown, result: f.result, bets, sides: S ? [0, 1].map(z => ({ ...line(z), dice: dice(z), parts: sum && S[z].parts, sum: sum && S[z].sum, total: sum ? S[z].total : null, mult: sum && S[z].mult })) : null };
  }
  return v;
}
function summary(g) { const r = g.rec, f = r.fights.filter(x => 'won' in x); return { minutes: Math.max(1, Math.round((g.ended - g.started) / 60000)), turns: g.turns, half: r.half && r.half.player, fights: r.fights.length, won: f.filter(x => x.won).length, gave: r.fights.filter(x => x.result).length, bets: r.fights.reduce((a, x) => a + (x.bets || []).length, 0), hits: r.fights.reduce((a, x) => a + (x.bets || []).filter(b => b.won).length, 0) }; }
function report(g, base) {
  const r = g.rec, over = g.phase === 'over', fights = r.fights.filter(f => 'won' in f);
  return Object.assign(base, { mode: 'Clans and bets', rounds: g.rounds, round: g.round, winner: over ? g.winners.map(id => E.byId(g, id).name).join(' and ') : null, aheadHalfWay: r.half,
    players: g.players.map(p => ({ name: p.name, bot: p.bot, cheese: p.cheese, scavengersBrought: r.income[p.name] || 0, cardsOwned: over ? [...p.army, ...p.hand, ...p.pile, ...p.lost].map(c => c.k) : undefined })),
    fights: { all: r.fights.length, fought: fights.length, attackerWon: fights.filter(f => f.won).length, gaveUp: r.fights.filter(f => f.result === 'gave up').length }, bets: { placed: summaryBets(r), byCard: over ? byCard(r) : undefined }, ratsPlayed: over ? r.played : undefined,
    cheeseAfterEachTurn: { order: g.players.map(p => p.name), turns: r.cheese }, turnLog: r.turns, fightLog: over ? r.fights : r.fights.slice(0, g.fight ? -1 : undefined).map(({ seen, ...f }) => (seen ? { ...f, send: seen[0], defend: seen[1] } : { ...f, send: undefined, defend: undefined })) });      // until the end, rats that never fought stay secret
}
const summaryBets = r => r.fights.reduce((a, x) => a + (x.bets || []).length, 0);
function byCard(r) { const o = {}; for (const f of r.fights) for (const t of f.offered || []) { const c = o[t] || (o[t] = { offered: 0, cameTrue: 0, betOn: 0 }); c.offered++; c.cameTrue += (f.came || []).includes(t); c.betOn += (f.bets || []).filter(b => b.on === t).length; } return o; }
module.exports = { view, report, BETS };
