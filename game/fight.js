// One fight: dice, abilities and totals. No turn order, no choices. The table and the computer players share it.
// ctx = { trees, mods, s: [attacker side, defender side] }; mods come from Mystery cards: { ties, giant, mute }
// side = { rats: [{ id, k, fresh, sit }], army, extra, cheese, least, call, right, guess }
'use strict';
const { rats: RAT } = require('./cards');
const rnd = n => 1 + Math.floor(Math.random() * n);
const avg = d => d[0] * (d[1] + 1) / 2;

const active = S => S.rats.filter(r => !r.sit);
const has = (S, k) => !S.mute && S.rats.some(r => !r.sit && r.k === k);
const count = (S, f) => S.mute ? 0 : active(S).filter(r => f(RAT[r.k])).length;

// Traps that go off: only rats this attack turned face up, and never against a Sapper.
function traps(ctx) { return ctx.s[1].mute || has(ctx.s[0], 'Sapper') ? [] : ctx.s[1].rats.filter(r => r.fresh && RAT[r.k].trap).map(r => r.k); }

function tunnel(ctx) {                                    // the defender with the smallest dice sits out
  const D = active(ctx.s[1]); if (!has(ctx.s[0], 'Tunneller') || D.length < 2) return null;
  const r = D.reduce((a, b) => (avg(RAT[b.k].def) < avg(RAT[a.k].def) ? b : a)); r.sit = true; return r;
}
function baseDice(ctx, z, r) {
  const S = ctx.s[z];
  if ((r.k === 'Nip' && has(S, 'Tuck')) || (r.k === 'Tuck' && has(S, 'Nip'))) return [2, 8];
  if (r.k === 'Diva' && S.army < 4 && !S.mute) return [1, 6];
  return z ? RAT[r.k].def : RAT[r.k].atk;
}
function makeDice(ctx) {
  let id = 0;
  for (const z of [0, 1]) {
    const S = ctx.s[z], R = active(S), giant = !z && ctx.mods && ctx.mods.giant; S.dice = [];
    for (const r of R) {
      let [n, f] = baseDice(ctx, z, r);
      if (r.k === 'Copycat' && !S.mute) { const o = R.filter(q => q !== r && q.k !== 'Copycat').map(q => baseDice(ctx, z, q)).sort((a, b) => avg(b) - avg(a))[0]; if (o) [n, f] = o; }
      if (giant) f = 12;
      if (!z && has(ctx.s[1], 'Bouncer') && RAT[r.k].job === 'Thief') n = 0;
      if (!z && has(ctx.s[1], 'Shrinker') && f > 6) f = 6;
      for (let i = 0; i < n; i++) S.dice.push({ id: ++id, f, by: r.id, k: r.k, v: null, was: [] });
    }
    for (let i = 0; i < (S.extra || 0); i++) S.dice.push({ id: ++id, f: 6, by: null, k: null, v: null, was: [] });
  }
}
function set(d, v, why) { d.was.push({ v: d.v, why }); d.v = v; }
function loaded(S) { if (has(S, 'Loaded Dice')) for (const d of S.dice) if (d.v === 1) set(d, 6, 'Loaded Dice'); }
function roll(S) {
  for (const d of S.dice) { d.v = rnd(d.f); if (d.k === 'Long Shot' && d.v <= 4 && !S.mute) set(d, rnd(d.f), 'Long Shot'); }
  const g = S.dice.find(d => d.k === 'Gambler'); S.right = !!(g && S.call && (g.was.length ? g.was[0].v : g.v) === S.call);
  loaded(S);
}
function reroll(S, id, why) { const d = S.dice.find(x => x.id === id); if (d) { set(d, rnd(d.f), why || 'Digger'); loaded(S); } }
function flip(S, id) { const d = S.dice.find(x => x.id === id); if (d) { set(d, Math.max(1, d.f + 1 - d.v), 'Acrobat'); loaded(S); } }
const bestReroll = S => { const d = S.dice.map(d => [(d.f + 1) / 2 - d.v, d.id]).sort((a, b) => b[0] - a[0])[0]; return d && d[0] > 0 ? d[1] : null; };
const bestFlip = S => { const d = S.dice.map(d => [d.f + 1 - 2 * d.v, d.id]).sort((a, b) => b[0] - a[0])[0]; return d && d[0] > 0 ? d[1] : null; };

function match(S) { const c = {}; let m = 0; for (const d of S.dice) { c[d.v] = (c[d.v] || 0) + 1; m = Math.max(m, c[d.v]); } S.match = m; S.matchFace = m > 1 ? +Object.keys(c).filter(k => c[k] === m).pop() : null; }

// After both sides have finished changing their own dice.
function effects(ctx) {
  const [A, D] = ctx.s;
  for (const S of ctx.s) { match(S); if (has(S, 'Firecracker')) for (const d of S.dice) if (d.v === d.f) set(d, d.v + rnd(d.f), 'Firecracker'); }
  const top = S => S.dice.reduce((a, b) => (!a || b.v > a.v ? b : a), null);
  if (has(A, 'Drencher')) for (const d of D.dice) if (d.v > 1) set(d, d.v - 1, 'Drencher');
  if (has(A, 'Sniper')) { const d = top(D); if (d) set(d, Math.max(1, d.v - 4), 'Sniper'); }
  if (has(D, 'Drencher')) for (const d of A.dice) if (d.v > 1) set(d, d.v - 1, 'Drencher');
  if (has(D, 'Bin Lid')) for (const d of A.dice) if (d.v > 5) set(d, 5, 'Bin Lid');
  if (ctx.traps.includes('Undertow')) { const d = top(A); if (d) set(d, 0, 'Undertow'); }
}
function totals(ctx) {
  for (const z of [0, 1]) {
    const S = ctx.s[z], R = S.mute ? [] : active(S), P = S.parts = [], add = (t, n) => { if (n) P.push({ t, n }); };
    const own = r => S.dice.filter(d => d.by === r.id).reduce((a, d) => a + d.v, 0);
    const mice = R.filter(r => r.k === 'Blind Mouse').length; if (mice > 1) add('Blind Mice', mice === 2 ? 8 : 16);
    for (const r of R) {
      const beside = f => count(S, f) - 1;
      switch (r.k) {
        case 'Twin Fangs': { const o = S.dice.filter(d => d.by === r.id).map(d => d.v); if (!z && o.length === 2 && o[0] === o[1]) add(r.k, 4); break; }
        case 'Slugger': if (!z) add(r.k, 3); break;
        case 'Shoal Rat': add(r.k, 3 * beside(x => x.clan === 'Water')); break;
        case 'Canopy Crew': if (beside(x => x.clan === 'Tree') > 0) add(r.k, 5); break;
        case 'Swooper': if (!z && count(ctx.s[1], x => x.clan === 'Water')) add(r.k, 5); break;
        case 'Stone Wall': if (z) add(r.k, 2 * R.length); break;
        case 'Berserker': add(r.k, own(r) * (beside(x => x.clan === 'Burrow') > 0 ? 2 : 1)); break;
        case 'Underdog': if (S.least) add(r.k, own(r)); break;
        case 'Loner': if (R.length === 1) add(r.k, 3); break;
        case 'Ghost': add(r.k, Math.min(6, ctx.trees)); break;
        case 'Miser': if (z) add(r.k, Math.min(6, S.cheese)); break;
        case 'Drill Sergeant': add(r.k, 4 * beside(x => x.job === 'Muscle')); break;
        case 'Shield Captain': if (z) add(r.k, 4 * beside(x => x.job === 'Guard')); break;
        case 'Diplomat': if (new Set(R.map(q => RAT[q.k].clan).filter(c => c !== 'No clan')).size > 1) add(r.k, 4); break;
      }
    }
    S.diceSum = S.dice.reduce((a, d) => a + d.v, 0);
    S.total = S.diceSum + P.reduce((a, p) => a + p.n, 0); S.mult = [];
    if (S.right && has(S, 'Gambler')) { S.total *= 2; S.mult.push('Gambler doubles it'); }
  }
  const [A, D] = ctx.s; A.before = A.total;
  if (ctx.traps.includes('Snare')) { A.total = Math.floor(A.total / 2); A.mult.push('Snare halves it'); A.before = A.total; }
  if (D.guess != null && has(D, 'Mind Reader') && Math.abs(A.before - D.guess) <= 1) { A.total = Math.floor(A.total / 2); A.mult.push('Mind Reader guessed ' + D.guess + ': halved'); }
  ctx.win = A.total > D.total || (A.total === D.total && !!(ctx.mods && ctx.mods.ties)); ctx.tied = A.total === D.total;
}
// How much the attackers take if they won the roll.
function steal(ctx, cfg, o) {
  const A = ctx.s[0], why = []; let t = 1;
  if (A.match >= 3) { t = cfg.tripleSteals; why.push('three ' + A.matchFace + 's'); } else if (A.match === 2) { t = cfg.pairSteals; why.push('a pair of ' + A.matchFace + 's'); }
  const plus = (n, w) => { if (n) { t += n; why.push(w); } };
  plus(count(A, x => x === RAT['Pickpocket']), 'Pickpocket');
  if (has(A, 'Getaway Driver') && count(A, x => x.job === 'Thief') > 1) plus(1, 'Getaway Driver');
  if (o.double) plus(1, 'Double Down went wrong'); 
  if (o.vault && t > 1) { t = 1; why.length = 0; why.push('Vault Keeper allows only 1'); }
  if (t > o.cheese) t = o.cheese;
  return { n: t, why };
}
// A whole fight at once, with sensible automatic choices: how computer players weigh their odds.
function quick(a, d, base, cfg) {
  const ctx = { trees: base.trees, mods: base.mods, s: [Object.assign({ rats: a.map(r => ({ id: r.id, k: r.k })) }, base.s[0]), Object.assign({ rats: d.map(r => ({ id: r.id, k: r.k, fresh: r.fresh })) }, base.s[1])] };
  const [A, D] = ctx.s; if (base.mods && base.mods.mute) A.mute = D.mute = true; ctx.traps = traps(ctx);
  if (ctx.traps.includes('Landmine') && A.rats.length > 1) A.rats.splice(A.rats.reduce((m, r, i) => (avg(RAT[r.k].atk) < avg(RAT[A.rats[m].k].atk) ? i : m), 0), 1);
  tunnel(ctx); makeDice(ctx);
  for (const S of ctx.s) { const g = S.dice.find(x => x.k === 'Gambler'); if (g) S.call = g.f; roll(S); if (has(S, 'Digger')) reroll(S, bestReroll(S)); if (has(S, 'Acrobat')) flip(S, bestFlip(S)); }
  if (base.mods && base.mods.redo) for (const d of A.dice) if (d.v < (d.f + 1) / 2) reroll(A, d.id, 'Do-Over');
  if (has(D, 'Mind Reader')) D.guess = Math.round(A.dice.reduce((x, y) => x + (y.f + 1) / 2, 0));
  effects(ctx); totals(ctx);
  return { win: ctx.win, take: ctx.win ? steal(ctx, cfg, base.o).n : 0 };
}
module.exports = { RAT, rnd, avg, active, has, count, traps, tunnel, makeDice, roll, reroll, flip, bestReroll, bestFlip, effects, totals, steal, quick };
