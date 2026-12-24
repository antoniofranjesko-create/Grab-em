// Computer players. They never see hidden cards: a face-down rat is a random rat to them.
'use strict';
const E = require('./engine'), F = require('./fight'), { RAT, cfg } = E;
const NAMES = Object.keys(RAT), any = () => NAMES[Math.floor(Math.random() * NAMES.length)];
const av = k => 5 + (RAT[k].a / 100 - 0.32) * 18, dv = k => 5 + (RAT[k].d / 100 - 0.68) * 18;
const extra = { Hoarder: 3, Diva: -2, Pickpocket: 1.5, 'Cheese Trap': 1.5, 'Vault Keeper': 1.5, 'Grave Robber': 1.5, Lookout: 1.5, 'Plus One': 1.5, Nip: 1.5, Tuck: 1.5, Spy: 1, 'Big Burrow': 1.5, 'Coffee Rat': 1.5 };
const val = k => (av(k) + dv(k)) / 2 + (extra[k] || 0);
const worst = L => L.reduce((a, b) => (val(b.k) < val(a.k) ? b : a)), best = L => L.reduce((a, b) => (val(b.k) > val(a.k) ? b : a));
function synergy(p, k) {
  let v = 0; const r = RAT[k];
  for (const c of p.army) { const q = RAT[c.k], pair = (a, f) => ((k === a || c.k === a) && f(r) && f(q) ? 1 : 0);
    if ((k === 'Nip' && c.k === 'Tuck') || (k === 'Tuck' && c.k === 'Nip') || (k === 'Blind Mouse' && c.k === 'Blind Mouse')) v += 5;
    v += pair('Drill Sergeant', x => x.job === 'Muscle') + pair('Shield Captain', x => x.job === 'Guard') + pair('Shoal Rat', x => x.clan === 'Water') + pair('Getaway Driver', x => x.job === 'Thief') + pair('Canopy Crew', x => x.clan === 'Tree'); }
  return v;
}
const faceUp = k => (RAT[k].trap ? false : RAT[k].played ? true : dv(k) - av(k) > 1.5 ? Math.random() > 0.4 : Math.random() > 0.12);
function base(g, p, q) { return { trees: E.trees(g), s: [E.sideFor(g, p, 0), E.sideFor(g, q, 1)], o: { double: false, stakes: g.stakes, vault: E.up(q, 'Vault Keeper'), cheese: q.cheese } }; }
function sets(L, max) { const o = []; for (let m = 1; m < 1 << Math.min(L.length, 7); m++) { const s = L.filter((_, i) => m >> i & 1); if (s.length <= max) o.push(s); } return o; }

// what a rival would probably defend with, as this player sees it
function guard(q, n) { return q.army.filter(c => c.k !== 'Hit and Run' || !c.up).map(c => ({ c, v: c.up ? dv(c.k) - (RAT[c.k].trap ? 5 : 0) : 5.5 })).sort((a, b) => b.v - a.v).slice(0, n).map(x => x.c); }
function attackPlan(g, p) {
  let plan = null; const mine = E.fighters(p).sort((a, b) => av(b.k) - av(a.k)).slice(0, 6);
  for (const q of E.targets(g, p)) for (const team of sets(mine, 3)) {
    if (E.whyNot(g, p, q, team)) continue; const b = base(g, p, q), D = guard(q, team.length); let w = 0, c = 0; const N = 36;
    if (!D.length) { w = N; c = N; } else for (let i = 0; i < N; i++) { const r = F.quick(team, D.map(x => (x.up ? { id: x.id, k: x.k } : { id: x.id, k: any(), fresh: true })), b, cfg); w += r.win; c += r.take; }
    if (w / N < 0.45) continue; const s = c / N + 0.05 * q.cheese + (q.cheese >= cfg.winCheese - 2 ? 0.15 : 0) + (p.cheese + 1 >= cfg.winCheese ? 0.3 * w / N : 0) - 0.02 * team.length;
    if (!plan || s > plan.s) plan = { s, target: q.id, rats: team.map(x => x.id) };
  }
  return plan;
}
function cardScore(g, p, c) {
  const me = p.cheese, hi = E.most(g), lo = E.least(g), lead = me === hi, low = me === lo;
  switch (c.k) { case 'Cheese': return 2; case 'Cheese Rain': return me >= cfg.winCheese - 1 ? 9 : 0.1; case 'Cat!': return p.army.length < 2 ? 0 : 0.35; case 'Robin Hood': return low && hi > lo ? 1.5 : lead ? -1 : 0.4; case 'Free-for-All': return 0.35;
    case 'Wanted': return lead ? -1 : 0.6; case 'Open Season': return E.fighters(p).length > 1 ? 0.6 : 0; case 'Back from the Dead': return 1; case 'Food Parcel': return low ? 1.5 : -0.5; case 'Rat Swap': return 0.31; case 'High Stakes': return 0.7; case 'Siesta': return me >= cfg.winCheese - 2 ? 1 : 0.5; case 'Recruitment Day': return 0.32; case 'Double or Nothing': return me >= cfg.winCheese - 1 ? 0.6 : 0.31; }
  return 0;
}
function turn(g, p, simple) {
  const m = E.menu(g, p);
  if (m.special && !simple) { const L = p.hand.filter(c => !E.isRat(c) && !m.blocked[c.id]).map(c => [cardScore(g, p, c), c]).sort((a, b) => b[0] - a[0]); if (L.length && L[0][0] > 0.3) return { do: 'card', id: L[0][1].id }; }
  if (m.rats) {
    const c = E.ratsIn(p).map(x => [val(x.k) + synergy(p, x.k), x]).sort((a, b) => b[0] - a[0])[0][1], u = faceUp(c.k);
    if (m.full && !(c.k === 'Big Burrow' && u)) { const w = worst(p.army); if (!RAT[c.k].played && val(c.k) <= val(w.k)) return { do: 'toss', id: worst(E.ratsIn(p)).id }; return { do: 'rat', id: c.id, up: u, replace: w.id }; }
    return { do: 'rat', id: c.id, up: u };
  }
  if (m.attack && !simple) { const a = attackPlan(g, p); if (a) return { do: 'attack', target: a.target, rats: a.rats }; }
  return m.draw ? { do: 'draw' } : { do: 'stop' };
}
function defend(g, p, a) {
  const f = g.fight, att = E.byId(g, f.att), b = base(g, att, p), able = p.army.filter(c => a.able.includes(c.id)); let bestSet = null;
  for (const D of sets(able, a.max)) { if (D.length < a.max) continue; let w = 0; for (let i = 0; i < 50; i++) w += F.quick(f.team, D.map(c => ({ id: c.id, k: c.k, fresh: !c.up })), b, cfg).win; w /= 50; if (!bestSet || w < bestSet.w) bestSet = { w, D }; }
  if (!bestSet || (bestSet.w > 0.78 && att.cheese < cfg.winCheese - 1)) return []; return bestSet.D.map(c => c.id);
}
const pick = (L, f) => L.map(o => [f(o), o]).sort((a, b) => b[0] - a[0])[0][1].id;
function answer(g, p, a, simple) {
  if (a.type === 'turn') return turn(g, p, simple);
  if (a.type === 'defend') return defend(g, p, a);
  if (a.type === 'roll') return true;
  if (a.type === 'place') return E.ratsIn(p).sort((x, y) => val(y.k) - val(x.k) + (RAT[x.k].played ? 1.5 : 0) * 0).slice(0, a.n).map(c => ({ id: c.id, up: faceUp(c.k) }));
  if (a.type === 'yesno') { const f = g.fight, S = f.ctx.s; let w = 0; for (let i = 0; i < 60; i++) w += F.quick(S[0].rats, S[1].rats, base(g, E.byId(g, f.att), p), cfg).win; return w / 60 < 0.36; }
  if (a.type === 'number') { if (a.why === 'mind') { const S = g.fight.ctx.s, c = { trees: g.fight.ctx.trees, traps: g.fight.ctx.traps, s: S.map(x => ({ ...x })) }; let t = 0; for (let i = 0; i < 40; i++) { c.s[0].dice = S[0].dice.map(d => ({ ...d, was: [] })); c.s[1].dice = S[1].dice.map(d => ({ ...d, was: [] })); F.roll(c.s[0]); F.roll(c.s[1]); c.s[1].guess = null; F.effects(c); F.totals(c); t += c.s[0].before; } return Math.max(a.lo, Math.min(a.hi, Math.round(t / 40))); } return a.hi - Math.floor(Math.random() * 3); }
  if (a.type === 'choose') {
    if (!a.opts.length) return [];
    switch (a.why) {
      case 'lookout': case 'grave': return [best(a.opts).id];
      case 'mice': return a.opts.map(o => o.id).slice(0, a.max);
      case 'spyflip': { const t = a.opts.find(o => RAT[o.k].trap); return t ? [t.id] : []; }
      case 'digger': { const x = F.bestReroll({ dice: a.opts }); return x ? [x] : []; }
      case 'acrobat': { const x = F.bestFlip({ dice: a.opts }); return x ? [x] : []; }
      case 'ffa': return [pick(a.opts, o => F.avg(RAT[o.k].atk))];
      case 'spy': return [pick(a.opts, o => E.byId(g, o.id).cheese + Math.random())];
      case 'rich': return [(a.opts.find(o => o.id !== p.id) || a.opts[0]).id];
      case 'poor': return [(a.opts.find(o => o.id === p.id) || a.opts[0]).id];
      case 'lose': case 'landmine': case 'cat': case 'swap': return [worst(a.opts).id];
    }
    return a.opts.slice(0, a.min).map(o => o.id);
  }
  return null;
}
module.exports = { answer, val };
