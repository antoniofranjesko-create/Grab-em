// Computer players. They never see hidden cards: they know a rival's army, but not who is sent, how many, or in what order.
'use strict';
const E = require('./engine'), F = require('./fight'), { RAT, cfg } = E;
const T = module.exports.tune = { rat: 0.14, kill: 0.05, min: 0.06, home: 0.35 };   // what a lost rat, a dead enemy rat and a drawn card are worth, in cheese
const extra = { Hoarder: 3, Pickpocket: 2, 'Vault Keeper': 3, 'Grave Robber': 2, Lookout: 2, 'Plus One': 2, Nip: 3, Tuck: 3, Spy: 1, 'Big Burrow': 2, 'Coffee Rat': 2, Slippery: 2, Medic: 2, Doorman: 4, Sapper: 1, 'Getaway Driver': 1, 'Double Down': 2, Kamikaze: 3 };
const av = k => Math.max(-7, RAT[k].a), dv = k => Math.max(-12, RAT[k].d);
const val = k => (av(k) + dv(k)) / 2 + (RAT[k].h || 0) * 0.9 + (extra[k] || 0) * 1.3;
const worst = L => L.reduce((a, b) => (val(b.k) < val(a.k) ? b : a)), best = L => L.reduce((a, b) => (val(b.k) > val(a.k) ? b : a));
function synergy(p, k) {
  let v = 0; const r = RAT[k];
  for (const c of p.army) { const q = RAT[c.k], pair = (a, f) => ((k === a ? f(q) : c.k === a && f(r)) ? 5 : 0);
    if ((k === 'Nip' && c.k === 'Tuck') || (k === 'Tuck' && c.k === 'Nip')) v += 14; else v += (pair('Nip', x => x.job === 'Thief') + pair('Tuck', x => x.job === 'Thief')) / 2; if (k === 'Blind Mouse' && c.k === 'Blind Mouse') v += 12;
    v += pair('Drill Sergeant', x => x.job === 'Muscle') + pair('Shoal Rat', x => x.clan === 'Water') + pair('Getaway Driver', x => x.job === 'Thief') + pair('Canopy Crew', x => x.clan === 'Tree') + pair('Diplomat', x => x.clan !== 'Tree') / 2; }
  return v;
}
// an army wants fighters for both jobs, so what it lacks counts for more
function want(p, k) { const s = f => p.army.map(c => f(c.k)).sort((a, b) => b - a).slice(0, 3).reduce((a, b) => a + b, 0), A = s(av), D = s(dv), w = Math.max(-0.3, Math.min(0.3, (D - A) / 60)); return val(k) + w * (av(k) - dv(k)) + synergy(p, k); }
const perms = L => (L.length < 2 ? [L] : L.flatMap((x, i) => perms(L.filter((_, j) => j !== i)).map(r => [x, ...r])));
function orders(L, max) { const o = []; const go = s => { if (s.length) o.push(s); if (s.length < max) for (const x of L) if (!s.includes(x)) go([...s, x]); }; go([]); return o; }
const BACK = { Sniper: 9, Diplomat: 8, 'Drill Sergeant': 7, 'Canopy Crew': 7, Drencher: 6, Medic: 6, Diva: 5, 'Loaded Dice': 4, Underdog: 3, Undertow: 2, Snare: 2, Landmine: 2, 'Cheese Trap': 2, Slugger: -9, Tunneller: -9, 'Stone Wall': -7, 'Shoal Rat': -6, Nip: -3, Tuck: -2, 'Big Burrow': 1, 'Getaway Driver': 6, Martyr: -4, Ghost: -4 };
const likely = L => L.slice().sort((a, b) => (BACK[a.k] || 0) - (BACK[b.k] || 0));            // the order most players would choose
const bag = (p, line, z) => E.sideFor(p, line, z);
const blind = (m, o) => (o && o.blind ? Object.assign({}, m, { mute: true }) : m);

// What a rival would probably defend with, as this player sees it.
function guard(q, n) { return E.canDefend(q).map(c => ({ c, v: RAT[c.k].d - (RAT[c.k].h || 0) / 2 })).sort((a, b) => b.v - a.v).slice(0, n).map(x => x.c); }
function attackPlan(g, p, mods, o) {
  mods = blind(mods || g.t.mods, o); const F1 = E.fighters(p).sort((a, b) => av(b.k) - (RAT[b.k].h || 0) * T.home - av(a.k) + (RAT[a.k].h || 0) * T.home).slice(0, 6), L = [], end = cfg.winCheese;
  const all = orders(F1, cfg.fighters);
  for (const q of E.targets(g, p)) for (const team of all) { if (!E.whyNot(g, p, q, team)) L.push({ q, team, s: 0, w: 0, n: 0 }); }
  const G = {}; const tryOut = (x, N) => {
    const { q, team } = x, Ds = G[q.id] || (G[q.id] = [1, 2, 3].slice(0, mods.raid ? 1 : 3).map(n => likely(guard(q, n)))), D = Ds[0];     // it doesn't know how many will defend
    if (!D.length) { x.s = 1.1; x.w = x.n = 1; return; }
    const b = { mods, s: [bag(p, team, 0), bag(q, D, 1)], o: { vault: E.up(q, 'Vault Keeper'), cheese: q.cheese } }; let take = 0, lost = 0, kill = 0, w = 0, sure = 0;
    for (let i = 0; i < N; i++) { const L = Ds[Math.min(Ds.length - 1, i % 3)], r = F.sim(team, (i % 5 ? L : L.slice().reverse()), b, cfg); take += r.take; lost += r.lostA; kill += r.lostD; w += r.win; if (p.cheese + r.take >= end) sure++; }
    const lead = q.cheese >= end - 2 ? 0.12 : 0, s = take * (1 + lead) + 0.03 * q.cheese * w - T.rat * lost + T.kill * kill + 1.2 * sure + (mods.stakes ? 0.35 * w - T.rat * (N - w) : 0);
    x.s = (x.s * x.n + s) / (x.n + N); x.w = (x.w * x.n + w) / (x.n + N); x.n += N;
  };
  let N = cfg.botTries; for (const x of L) tryOut(x, Math.max(3, N >> 2)); L.sort((a, b) => b.s - a.s); const top = L.slice(0, 12); for (const x of top) tryOut(x, N); top.sort((a, b) => b.s - a.s);
  const x = top[0]; return x && x.s > T.min ? { s: x.s, w: x.w, target: x.q.id, rats: x.team.map(c => c.id) } : null;
}
const MODS = { 'Photo Finish': { plus: cfg.photoFinish }, 'Do-Over': { redo: true }, 'Growth Spurt': { giant: true }, 'Night Raid': { raid: true }, Blackout: { mute: true }, 'High Stakes': { stakes: true } };
// How much a Mystery card would help this player right now. Fight cards are weighed by trying out the attack with and without them.
function cardScore(g, p, c, ready, o) {
  const lead = p.cheese === E.most(g), rivals = g.players.filter(q => q !== p), topUp = Math.max(-20, ...rivals.flatMap(q => q.army.map(x => val(x.k)))), low = p.army.length ? Math.min(...p.army.map(x => val(x.k))) : 0;
  switch (c.k) {
    case 'Cat!': return 0.9; case 'Wanted': return topUp > 8 ? 0.8 : 0.4; case 'Rat Swap': return topUp - low > 8 ? 0.9 : 0.1; case 'Free-for-All': return Math.max(0, ...p.army.map(x => F.avg(RAT[x.k].atk))) >= 7 ? 0.7 : 0.1;
    case 'Searchlight': return ready && E.fighters(p).length > 2 && attackPlan(g, p, null, o) ? 0.5 : 0; case 'Recruitment Day': return 0.6; case 'Back from the Dead': return 1;
    case 'Siesta': return lead || p.army.length < 3 ? 0.8 : 0.2; case 'Open Season': return ready && E.fighters(p).length > 3 ? 0.7 : 0;
  }
  if (!ready || !MODS[c.k]) return 0;
  const now = attackPlan(g, p, null, o), then = attackPlan(g, p, Object.assign({}, g.t.mods, MODS[c.k]), o); if (!then) return 0; const d = then.s - (now ? now.s : T.min); return d > 0.12 ? 0.4 + d : 0;
}
function turn(g, p, o) {
  const m = E.menu(g, p); if (o === true) { const c = m.rats && E.ratsIn(p)[0]; return c && p.army.length < 3 ? { do: 'rat', id: c.id } : { do: m.draw ? 'draw' : 'stop' }; }      // out of time: only the simplest move
  if (m.special) { const ready = !m.rats && m.attack, L = p.hand.filter(c => !E.isRat(c) && !m.blocked[c.id]).map(c => [cardScore(g, p, c, ready, o), c]).sort((a, b) => b[0] - a[0]); if (L.length && L[0][0] > 0.3) return { do: 'card', id: L[0][1].id }; }
  if (m.rats) { const c = E.ratsIn(p).map(x => [o && o.blind ? F.avg(RAT[x.k].atk) + F.avg(RAT[x.k].def) : want(p, x.k), x]).sort((a, b) => b[0] - a[0])[0][1]; return { do: 'rat', id: c.id }; }
  if (m.attack) { const a = attackPlan(g, p, null, o); if (a) return { do: 'attack', target: a.target, rats: a.rats }; }
  return m.draw ? { do: 'draw' } : { do: 'stop' };
}
// Searchlight: the defenders' line is known, so find the best answer to it.
function relight(g, p, a, o) {
  const q = E.byId(g, g.fight.def), mods = blind(g.t.mods, o), L = orders(p.army.filter(c => a.able.includes(c.id)).sort((x, y) => av(y.k) - av(x.k)).slice(0, 6), a.max).filter(t => !E.whyNot(g, p, q, t)).map(t => ({ t, s: 0, n: 0 }));
  const tryOut = (x, N) => { const b = { mods, s: [bag(p, x.t, 0), bag(q, a.guard, 1)], o: { vault: E.up(q, 'Vault Keeper'), cheese: q.cheese } }; let s = 0; for (let i = 0; i < N; i++) { const r = F.sim(x.t, a.guard, b, cfg); s += r.take - T.rat * r.lostA + T.kill * r.lostD; } x.s = (x.s * x.n + s) / (x.n + N); x.n += N; };
  for (const x of L) tryOut(x, 6); L.sort((x, y) => y.s - x.s); const top = L.slice(0, 8); for (const x of top) tryOut(x, 40); top.sort((x, y) => y.s - x.s); return top.length ? top[0].t.map(c => c.id) : a.prev;
}
function defend(g, p, a, o) {
  const f = g.fight, att = E.byId(g, f.att), mods = blind(g.t.mods, o), able = p.army.filter(c => a.able.includes(c.id)).sort((x, y) => dv(y.k) - dv(x.k)).slice(0, 5), end = cfg.winCheese, A0 = E.fighters(att).sort((x, y) => RAT[y.k].a - RAT[x.k].a), seen = f.scout ? [f.team] : [A0.slice(0, 3), A0.slice(0, 2), A0.slice(0, 3), A0.slice(0, 1), A0.slice(0, 2), A0.slice(1, 4)].map(likely).filter(x => x.length);      // unless Lookout is home, it only knows who could be coming
  const L = orders(able, a.max).map(D => ({ D, s: 0, n: 0 })), A = seen.map(t => bag(att, t, 0));
  const tryOut = (x, N) => { const b = { mods, s: [A[0], bag(p, x.D, 1)], o: { vault: E.up(p, 'Vault Keeper') && !x.D.some(c => c.k === 'Vault Keeper'), cheese: p.cheese } }; let s = 0; for (let i = 0; i < N; i++) { const t = seen[i % seen.length], r = F.sim(t, x.D, b, cfg); s += r.take + T.rat * r.lostD - T.kill * r.lostA + (att.cheese + r.take >= end ? 4 : 0); } x.s = (x.s * x.n + s) / (x.n + N); x.n += N; };
  for (const x of L) tryOut(x, 8); L.sort((x, y) => x.s - y.s); const top = L.slice(0, 8); for (const x of top) tryOut(x, 40); top.sort((x, y) => x.s - y.s);
  const give = att.cheese + 1 >= end ? 5 : 1; return !top.length || top[0].s > give ? [] : top[0].D.map(c => c.id);
}
const pick = (L, f) => L.map(o => [f(o), o]).sort((a, b) => b[0] - a[0])[0][1].id;
function answer(g, p, a, o) {
  if (a.type === 'turn') return turn(g, p, o);
  if (a.type === 'defend') return defend(g, p, a, o);
  if (a.type === 'roll') return true;
  if (a.type === 'lineup') return o === true ? a.prev : relight(g, p, a, o);
  if (a.type === 'place') { const me = { army: [...p.army] }, L = E.ratsIn(p), out = []; for (let i = 0; i < a.n; i++) { const c = L.filter(x => !out.includes(x)).map(x => [o && o.blind ? F.avg(RAT[x.k].atk) + F.avg(RAT[x.k].def) : want(me, x.k) - (RAT[x.k].played && !['Nip', 'Tuck'].includes(x.k) ? 3 : 0), x]).sort((x, y) => y[0] - x[0])[0][1]; out.push(c); me.army.push(c); } return out.map(c => c.id); }
  if (a.type === 'yesno') {
    const f = g.fight, X = f.X, att = E.byId(g, f.att), D = X.s[1].line;
    if (a.why === 'retreat') { const A = X.s[0].line, df = E.byId(g, f.def), could = E.canDefend(df).filter(c => !f.met[c.id]); /* it knows who could still be hiding there */ let s = 0; for (let i = 0; i < 60; i++) { const mix = could.map(c => [Math.random(), c]).sort((x, y) => x[0] - y[0]).map(x => x[1]); let j = 0; const r = F.sim(A, D.map(x => (f.met[x.id] ? x : mix[j++] || x)), { mods: X.mods, s: [bag(att, A, 0), { home: [], extra: 0, cheese: 5 }], o: { cheese: 5 } }, cfg); s += r.take - T.rat * r.lostA + T.kill * r.lostD; } return s > 0; }
    const t = f.scout ? f.team : likely(E.fighters(att).sort((x, y) => RAT[y.k].a - RAT[x.k].a).slice(0, 3)); let w = 0; for (let i = 0; i < 60; i++) w += F.sim(t, D, { mods: X.mods, s: [bag(att, t, 0), bag(p, D, 1)], o: { cheese: p.cheese } }, cfg).win; return w / 60 < 0.36;
  }
  if (a.type === 'number') {
    if (a.why !== 'mind') return a.hi - 1;
    const X = g.fight.X, c = { mods: X.mods, traps: X.traps || [null, null], s: X.s.map(s => ({ ...s, line: s.line.map(r => ({ ...r })) })) }; let t = 0; for (let i = 0; i < 40; i++) { c.s.forEach((s, z) => { s.dice = X.s[z].dice.map(d => ({ ...d, was: [] })); }); F.roll(c, 0); F.roll(c, 1); c.s[1].guess = null; F.total(c); t += c.s[0].total; } return Math.max(a.lo, Math.min(a.hi, Math.round(t / 40)));
  }
  if (a.type === 'choose') {
    if (!a.opts.length) return [];
    switch (a.why) {
      case 'lookout': case 'grave': case 'spytake': return [pick(a.opts, x => want(p, x.k))];
      case 'mice': return a.opts.map(x => x.id).slice(0, a.max);
      case 'digger': { const x = F.bestReroll(a.opts); return x ? [x] : []; }
      case 'acrobat': { const x = F.bestFlip(a.opts); return x ? [x] : []; }
      case 'ffa': return [pick(a.opts, x => F.avg(RAT[x.k].atk))];
      case 'spy': return [pick(a.opts, x => E.byId(g, x.id).cheese + Math.random())];
      case 'redo': { const L = a.opts.filter(x => x.v < (x.f + 1) / 2 - 0.5).map(x => x.id); return L; }
      case 'wanted': case 'stakes': case 'swaptheirs': return [best(a.opts).id];
      case 'lose': case 'cat': case 'swapmine': return [worst(a.opts).id];
    }
    return a.opts.slice(0, a.min).map(x => x.id);
  }
  return null;
}
Object.assign(module.exports, { answer, val, want, attackPlan, likely, perms, orders });
