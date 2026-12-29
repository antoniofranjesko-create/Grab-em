// Computer players for "Clans and bets". They never see hidden cards: they know a rival's army, but not who is sent, how many, or in what order.
'use strict';
const E = require('./engine'), F = require('./fight'), K = require('./bets'), { RAT, BETS, cfg } = E;
const T = { rat: 0.3, quit: 0.2, spare: [0.62, 0.42, 0.3] };        // what a lost rat costs in cheese, and what the 4th, 5th and 6th rat add
const wins = { Hoarder: 0.35, Leftovers: 0.35, Lookout: 0.3, Spy: 0.4, Nip: 0.25, Tuck: 0.25, 'Plus One': 0.8, 'Open House': 0.8, Recruiter: 0.4, 'Drill Sergeant': 0.7, 'Vault Keeper': 0.2, 'Blind Mouse': 0.3 };
const base = k => (RAT[k].a + RAT[k].d) / 100;
function together(ks, k) {                    // how well a rat fits an army
  const c = clan => F.count(ks, clan); let v = 0; const is = clan => F.isOf(k, clan);
  if (is('Water')) { const n = c('Water'), m = F.count([k], 'Water'); if (n < 2 && n + m >= 2) v += 0.7; else if (!n) v += 0.1; }
  if (is('Tree')) v += 0.28 * Math.min(3, c('Tree')); if (is('Burrow')) v += 0.22 * Math.min(3, c('Burrow')); if (is('Grave')) v += 0.26 * Math.min(3, c('Grave'));
  if (k === 'Small Fry') v += 0.4 * ks.filter(F.onlyD6).length; if (ks.includes('Small Fry') && F.onlyD6(k)) v += 0.4;
  if (!RAT[k].atk[0] && ks.filter(x => RAT[x].atk[0]).length < 3) v -= 1; if (!RAT[k].def[0] && ks.filter(x => RAT[x].def[0]).length < 3) v -= 1;
  return v;
}
const want = (ks, k, start) => base(k) + together(ks, k) + (wins[k] || 0) + (start ? F.income([k]) : 0);
const best = (L, f) => L.map(x => [f(x), x]).sort((a, b) => b[0] - a[0])[0];
const names = p => p.army.map(c => c.k), sims = n => Array.from({ length: n });

function orders(L, max) { const o = []; const go = s => { if (s.length) o.push(s); if (s.length < max) for (const x of L) if (!s.includes(x)) go([...s, x]); }; go([]); return o; }
function guess(L, z, max) {                   // a likely line for somebody whose plan is unknown: some of their best four, in any order
  const s = L.map(c => [z ? F.avg(RAT[c.k].def) : F.avg(RAT[c.k].atk), c]).sort((a, b) => b[0] - a[0]).slice(0, 4).map(x => x[1]), x = Math.random(), n = Math.min(max, s.length, x < 0.15 ? 1 : x < 0.45 ? 2 : 3), o = [];
  for (let i = 0; i < n; i++) o.push(s.splice(Math.floor(Math.random() * s.length), 1)[0]); return o;
}
const bag = (p, line) => E.sideFor(p, line), vault = (q, D) => E.up(q, 'Vault Keeper') && !D.some(c => c.k === 'Vault Keeper');
const fight = (p, A, q, D) => F.sim(A, D, { s: [bag(p, A), bag(q, D)], o: { vault: vault(q, D), cheese: q.cheese } });
// The best line for one side. z 0: attack q, 1: defend against q. `seen`: the enemy line, if it is known.
function line(g, p, q, z, able, max, seen) {
  const top = able.map(c => [(z ? RAT[c.k].d : RAT[c.k].a) + F.avg(z ? RAT[c.k].def : RAT[c.k].atk) * 6, c]).sort((a, b) => b[0] - a[0]).slice(0, 6).map(x => x[1]); if (!top.length) return null;
  const foe = z ? E.fightersFor(g, q, p) : E.canDefend(q), fmax = E.up(z ? p : q, 'Doorman') ? 2 : 3; if (!foe.length && !seen) return { team: top.slice(0, 1), v: z ? 0 : cfg.giveUp, w: 1 };
  const L = orders(top, max).map(t => ({ t, s: 0, n: 0, w: 0 })), go = (x, N) => { for (let i = 0; i < N; i++) { const o = seen || guess(foe, 1 - z, fmax), r = z ? fight(q, o, p, x.t) : fight(p, x.t, q, o); x.s += z ? r.take + T.rat * r.lost[1] - T.rat / 2 * r.lost[0] : r.take - T.rat * r.lost[0] + T.rat / 2 * r.lost[1]; x.w += r.won; x.n++; } };
  const by = (x, y) => (z ? 1 : -1) * (x.s / x.n - y.s / y.n); for (const x of L) go(x, 3); L.sort(by); const M = L.slice(0, 10); for (const x of M) go(x, cfg.botTries); M.sort(by); return { team: M[0].t, v: M[0].s / M[0].n, w: M[0].w / M[0].n };
}
function target(g, p) {
  const m = E.most(g), L = E.targets(g, p).map(q => { const x = line(g, p, q, 0, E.fightersFor(g, p, q), E.up(q, 'Doorman') ? 2 : 3); return [x.v * Math.min(1, 0.4 + q.cheese / 8) + (q.cheese === m ? 0.35 * g.round / g.rounds : 0) + 0.02 * q.cheese, q]; }).sort((a, b) => b[0] - a[0]);
  return L.length && L[0][0] > -0.4 ? L[0][1] : null;
}
function turn(g, p, o) {
  const m = E.menu(g, p); if (o === true) return { do: 'stop' };
  const left = g.rounds - g.round, hz = 1 + 0.55 * left, ks = names(p);
  if (m.play) { const [v, c] = best(p.hand, x => want(ks, x.k)), add = (ks.length < 3 ? 1.2 : T.spare[ks.length - 3]) + v; if (add * hz > m.price + 0.1) return { do: 'rat', id: c.id }; }
  if (m.buy && p.hand.length < 4 && 0.25 * left * (p.hand.length ? 1 : 1.5) + (ks.length < cfg.cap ? (p.hand.length ? 0.15 : 0.8) * hz * 0.6 : 0) > 1.05) return { do: 'buy' };
  if (m.attack) { const q = target(g, p); if (q) return { do: 'attack', target: q.id }; }
  return { do: 'stop' };
}
// What each bet card is likely to do in this fight, from many imagined fights.
function odds(g, f, N) { const p = E.byId(g, f.att), q = E.byId(g, f.def), A = E.fightersFor(g, p, q), D = E.canDefend(q), max = E.up(q, 'Doorman') ? 2 : 3, hit = f.bets.cards.map(() => 0); if (!A.length || !D.length) return hit; for (let i = 0; i < N; i++) { const r = fight(p, guess(A, 0, max), q, guess(D, 1, max)); f.bets.cards.forEach((c, j) => { hit[j] += K.won(c, r); }); } return hit.map(h => (h + 1) / (N + 2)); }
function bet(g) { const f = g.fight, e = odds(g, f, 60).map((x, i) => { const s = x + 0.1 * (Math.random() + Math.random() - 1), b = BETS[f.bets.cards[i]]; return s * b.p - (1 - s); }); let j = -1; e.forEach((x, i) => { if (x > 0.08 && (j < 0 || x > e[j])) j = i; }); return j; }

const copy = X => ({ ids: X.ids, traps: X.traps, s: X.s.map(s => ({ ...s, line: s.line.map(r => ({ ...r })), dice: s.dice && s.dice.map(d => ({ ...d, was: [] })) })) });
function chance(X, z, digging) { let w = 0; const N = 70, foe = 1 - z, rolled = X.s[foe].dice.every(d => d.v != null); for (let i = 0; i < N; i++) { const c = copy(X); if (!rolled) F.roll(c, foe); if (digging) F.dig(c, z); F.total(c); w += c.tie ? 0.5 : c.win === !z ? 1 : 0; } return w / N; }
// Fight on, from the middle of a fight. The enemy's hidden rats are replaced by others who could be there.
function onwards(g, f, z, N) {
  const X = f.X, W = [E.byId(g, f.att), E.byId(g, f.def)], foe = W[1 - z], S = X.s, could = (z ? E.fightersFor(g, foe, W[1]) : E.canDefend(foe)).filter(c => !f.met[c.id]);
  let take = 0, won = 0, lost = [0, 0]; for (let i = 0; i < N; i++) { const mix = could.map(c => [Math.random(), c]).sort((a, b) => a[0] - b[0]).map(x => x[1]); let j = 0; const L = S.map((s, y) => s.line.map(r => (y === z || f.met[r.id] ? r : { ...r, k: (mix[j++] || r).k }))), o = s => ({ home: s.home, sent: s.sent, water: s.water, burrow: s.burrow, grave: s.grave, backed: s.backed, saved: s.saved, dug: s.dug, redug: s.redug, fry: s.fry, cheese: s.cheese }); const r = F.sim(L[0], L[1], { on: true, s: S.map(o), o: { vault: S[1].home.includes('Vault Keeper'), cheese: W[1].cheese } }); take += r.take; won += r.won; lost[0] += r.lost[0]; lost[1] += r.lost[1]; }
  return { take: take / N, won: won / N, lost: lost.map(x => x / N) };
}
function answer(g, p, a, o) {
  const f = g.fight;
  switch (a.type) {
    case 'turn': return turn(g, p, o);
    case 'bet': return o === true ? -1 : bet(g);
    case 'roll': return true;
    case 'place': { const L = p.hand.slice(), ks = names(p), out = []; for (let i = 0; i < a.n; i++) { const c = best(L.filter(x => !out.includes(x)), x => want(ks, x.k, a.why !== 'refill' && a.why !== 'burrow'))[1]; out.push(c); ks.push(c.k); } return out.map(c => c.id); }
    case 'send': { const z = a.side, q = E.byId(g, z ? f.att : f.def), x = line(g, p, q, z, p.army.filter(c => a.able.includes(c.id)), a.max, z && f.scout && f.team ? f.team : null); if (z && x.v > a.price + 0.25) return []; return x.team.map(c => c.id); }
    case 'number': {
      if (a.why !== 'mind') return a.hi - 2; let t = 0; for (let i = 0; i < 40; i++) { const c = copy(f.X); F.roll(c, 0); F.roll(c, 1); c.s[1].guess = null; F.total(c); t += c.s[0].total; } return Math.max(a.lo, Math.min(a.hi, Math.round(t / 40)));
    }
    case 'yesno': {
      if (a.why === 'dig') { const z = f.att === p.id ? 0 : 1; return chance(f.X, z, true) > chance(f.X, z, false) + 0.02; }
      if (a.why === 'retreat') { const r = onwards(g, f, 0, 60); return r.take - T.rat * r.lost[0] + T.rat / 2 * r.lost[1] > 0; }
      if (a.why === 'giveup') { const r = onwards(g, f, 1, 60); return r.take + T.quit * r.lost[1] <= Math.min(p.cheese, cfg.giveUp - (f.X.s[1].home.includes('Vault Keeper') ? 1 : 0)) + 0.1; }
      if (a.why === 'double') { const q = E.byId(g, f.att), D = f.X.s[1].line, A = E.fightersFor(g, q, p); let w = 0; for (const _ of sims(60)) w += fight(q, guess(A, 0, 3), p, D).won; return w / 60 < 0.4; }
      return true;
    }
    case 'choose': {
      if (!a.opts.length) return []; const ks = names(p);
      switch (a.why) {
        case 'plus': { const [v, x] = best(a.opts, c => want(ks, c.k)); return v > -0.7 ? [x.id] : []; }
        case 'lookout': return [best(a.opts, c => want(ks, c.k))[1].id];
        case 'spy': return [best(a.opts, x => E.byId(g, x.id).hand.length + Math.random())[1].id];
        case 'backup': return [best(a.opts, c => (f.att === p.id ? RAT[c.k].a + 6 * F.avg(RAT[c.k].atk) : RAT[c.k].d + 6 * F.avg(RAT[c.k].def)))[1].id];
        case 'flip': { const x = F.bestFlip(a.opts); return x ? [x] : []; }
      }
      return a.opts.slice(0, a.min).map(x => x.id);
    }
  }
  return null;
}
module.exports = { answer, want, odds, line };
