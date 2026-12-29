// "Clans and bets": a fight. Two lines of rats, one-against-one duels. Shared by the table and the computer players.
// X = { trace, s: [attackers, defenders] }, side = { line, sent, home, army, cheese, water, burrow, grave, fry, dice, total }, fighter = { id, k, pos, wins, curse, met, backup, saved }
'use strict';
const { rats: RAT } = require('./cards'), cfg = require('./config');
const rnd = n => 1 + Math.floor(Math.random() * n), avg = d => d[0] * (d[1] + 1) / 2;
const isOf = (k, clan) => RAT[k].clan === clan || RAT[k].clan === 'Every clan';
const count = (ks, clan) => ks.reduce((n, k) => n + (isOf(k, clan) ? (RAT[k].two && RAT[k].clan === clan ? 2 : 1) : 0), 0);     // Shoal Rat, Canopy Crew, Martyr and Miser count as two
const income = ks => ks.reduce((n, k) => n + (RAT[k].clan === 'Scavengers' && !RAT[k].mech ? 0 : count([k], 'Scavengers')), 0);            // cheese at the start of a round
const onlyD6 = k => RAT[k].atk[1] === 6 && RAT[k].def[1] === 6;
const fry = ks => ks.includes('Small Fry');

function side(line, o) {
  const ks = line.map(r => r.k), home = (o.home || []).slice();
  return { home, army: [...ks, ...home], cheese: o.cheese || 0, line: line.map((r, i) => ({ id: r.id, k: r.k, pos: r.pos != null ? r.pos : i, wins: r.wins || 0, curse: r.curse || 0, met: !!r.met, backup: !!r.backup, saved: !!r.saved })), sent: o.sent || line.length,
    water: o.water != null ? o.water : count([...ks, ...home], 'Water'), burrow: o.burrow != null ? o.burrow : ks.filter(k => isOf(k, 'Burrow')).length, grave: o.grave || 0, fry: o.fry != null ? o.fry : fry([...ks, ...home]), lost: 0, backed: !!o.backed, saved: !!o.saved, dug: o.dug || 0, redug: !!o.redug };
}
const begin = (a, d, trace) => ({ trace: !!trace, s: [a, d] });
const waits = (S, k) => { for (let i = 1; i < S.line.length; i++) if (S.line[i].k === k) return true; return false; }, inLine = (S, k) => S.line.some(r => r.k === k);
const alone = S => S.sent === 1, last = (S, r) => S.sent > 1 && r.pos === S.sent - 1;

function tunnel(X) { const [A, D] = X.s; if (!A.line.length || A.line[0].k !== 'Tunneller' || D.line.length < 2) return null; return D.line.shift(); }
// The two front rats face each other. A trap goes off when it steps up from behind another rat, for its first duel only.
function face(X) { X.traps = [null, null]; for (let z = 0; z < 2; z++) { const r = X.s[z].line[0]; if (r.met) continue; r.met = true; if (RAT[r.k].trap && r.pos > 0 && !inLine(X.s[1 - z], 'Sapper')) X.traps[z] = r.k; } return X.traps; }
const trapIs = (X, z, t) => !!X.traps[z] && RAT[X.traps[z]].trap === t;

function dice(X, again) {
  let id = 0;
  for (let z = 0; z < 2; z++) {
    const S = X.s[z], me = S.line[0], foe = X.s[1 - z].line[0]; let [n, f] = z ? RAT[me.k].def : RAT[me.k].atk;
    if (me.k === 'Diva' && !last(S, me)) { n = 1; f = 6; }
    if (me.k === 'Copycat' && foe.k !== 'Copycat') [n, f] = z ? RAT[foe.k].atk : RAT[foe.k].def;
    if (!z && foe.k === 'Shrinker') { n = Math.min(n, 1); f = 6; }
    S.dice = []; for (let i = 0; i < n; i++) S.dice.push({ id: ++id, f, v: null, was: [] });
    if (z && S.home.includes('Old Boiler') && (last(S, me) || alone(S))) S.dice.push({ id: ++id, f: 6, v: null, was: [], why: 'Old Boiler' });
    S.cave = false; S.right = 0; S.total = null; if (!again) { S.call = null; S.guess = null; }
  }
  X.ids = id;
}
function set(d, v, why) { d.was.push({ v: d.v, why }); d.v = v; }
function loaded(X, z) { const S = X.s[z]; if (inLine(S, 'Loaded Dice')) for (const d of S.dice) if (d.v === 1) set(d, 6, 'Loaded Dice'); }
function roll(X, z) {
  const S = X.s[z], me = S.line[0];
  for (const d of S.dice) { d.v = rnd(d.f); if (RAT[me.k].low && !d.why && d.v <= 2) set(d, rnd(d.f), me.k); }
  if (me.k === 'Gambler' && S.call && S.dice.length) { const off = Math.abs(S.dice[0].v - S.call); S.right = off ? +(off < 3) : 2; }
  loaded(X, z);
}
const digsLeft = (X, z) => { const S = X.s[z], k = S.line[0].k; return RAT[k].clan === 'Burrow' && RAT[k].mech && !S.cave ? Math.max(0, S.burrow - S.dug) : 0; };        // one dig for each Burrow rat sent, for the whole fight
function dig(X, z) {
  const S = X.s[z], d = { id: ++X.ids, f: 6, v: rnd(6), was: [], why: 'Dig' }, safe = inLine(S, 'Loaded Dice'); S.dug++; S.dice.push(d);
  if (d.v === 1 && safe) set(d, 6, 'Loaded Dice'); else if (d.v === 1 && S.line[0].k === 'Digger' && !S.redug) { S.redug = true; set(d, rnd(6), 'Digger'); }
  if (d.v === 1) S.cave = true; return d.v;
}
function flip(X, z, id) { const d = X.s[z].dice.find(x => x.id === id); if (d) { set(d, Math.max(1, d.f + 1 - d.v), X.s[z].line[0].k); loaded(X, z); } }
const own = S => S.dice.filter(d => !d.why);
function bestFlip(L) { let b = null, g = 0; for (const d of L) { const x = d.f + 1 - 2 * d.v; if (x > g) { g = x; b = d.id; } } return b; }
const matching = L => { const c = {}; let m = 0; for (const d of L) m = Math.max(m, c[d.v] = (c[d.v] || 0) + 1); return m; };

function total(X) {
  const [A, D] = X.s, d = D.line[0], top = S => S.dice.reduce((x, y) => (!x || y.v > x.v ? y : x), null);
  for (const S of X.s) { S.raw = S.dice.map(q => q.v); S.match = matching(own(S)); if (RAT[S.line[0].k].fire) for (const q of own(S)) if (q.v === q.f) set(q, q.v + rnd(q.f), S.line[0].k); }
  for (const [S, O, bit] of [[A, D, 1], [D, A, 2]]) if (RAT[S.line[0].k].lid & bit) for (const q of O.dice) if (q.v > 5) set(q, 5, S.line[0].k);
  for (let z = 0; z < 2; z++) if (trapIs(X, z, 'zero')) { const q = top(X.s[1 - z]); if (q) set(q, 0, X.traps[z]); }
  for (let z = 0; z < 2; z++) {
    const S = X.s[z], O = X.s[1 - z], me = S.line[0], r = RAT[me.k]; let sum = 0, b = 0; const P = S.parts = X.trace ? [] : null, add = (t, n) => { if (n) { b += n; if (P) P.push({ t, n }); } };
    for (const q of S.dice) sum += q.v;
    if (me.k === 'Twin Fangs' && !z && S.match > 1) add(me.k, 4);
    if (me.k === 'Stone Wall' && z && alone(S)) add(me.k, 4);
    if (me.k === 'Berserker') add(me.k, own(S).reduce((a, q) => a + q.v, 0) * (me.wins ? 2 : 1));
    if (me.k === 'Growth Spurt' && me.wins) add(me.k, 4);
    if (r.mech && r.clan === 'Tree') { let n = 0; for (let i = 1; i < S.line.length; i++) n += count([S.line[i].k], 'Tree'); add('Chain', cfg.bonus * n); }
    if (r.mech && r.clan === 'Grave') add('Revenge', cfg.bonus * S.grave * (me.k === 'Underdog' ? 2 : 1));
    if (me.backup) add('Backup', cfg.bonus);
    if (S.fry && onlyD6(me.k)) add('Small Fry', 1);
    if (!z && me.pos === 0 && S.home.includes('General')) add('General', 3);
    if (z && me.pos === 0 && S.home.includes('Shield Captain')) add('Shield Captain', 3);
    for (let i = 1; i < O.line.length; i++) { const w = O.line[i], n = RAT[w.k].spoil; if (n && (z || !RAT[w.k].raid)) add(w.k, -n); }
    if (!z && RAT[d.k].drag) add(d.k, -RAT[d.k].drag);
    if (me.curse) add('Haunted', -me.curse);
    S.sum = sum; S.total = Math.max(0, sum + b); S.mult = [];
    if (S.right) { S.total *= 1 + S.right; S.mult.push(S.right > 1 ? 'Gambler triples it' : 'Gambler doubles it'); }
    if (S.cave) { S.total = 0; S.mult.push('dug up a 1: total 0'); }
  }
  for (let z = 0; z < 2; z++) if (trapIs(X, z, 'half')) { const O = X.s[1 - z]; O.total = Math.floor(O.total / 2); O.mult.push('Snare halves it'); }
  if (D.guess != null && d.k === 'Mind Reader' && Math.abs(A.total - D.guess) <= 1) { A.total = Math.floor(A.total / 2); A.mult.push('Mind Reader guessed ' + D.guess + ': halved'); }
  X.tie = A.total === D.total; X.tieFor = null; X.win = A.total > D.total;
  if (X.tie) { const a = !!(RAT[A.line[0].k].ties & 1), b = !!(RAT[d.k].ties & 2); if (a !== b) { X.win = a; X.tie = false; X.tieFor = a ? A.line[0].k : d.k; } }
  return X.win;                          // if X.tie is still set, both sides roll again
}
// The duel is over: who leaves the line, and how. [{ z, r, how: 'dead' | 'home' | 'back', why, rob }]
function settle(X, blast) {
  const ev = [], off = (z, how, why) => { const S = X.s[z], r = S.line.shift(), by = X.s[1 - z].line[0]; S.lost++; S.grave += count([r.k], 'Grave'); ev.push({ z, r, how, why, rob: how === 'dead' && !blast && !why && !!by && by.k === 'Grave Robber' }); return r; };
  if (blast) { off(0, 'dead', 'Landmine'); off(1, 'dead', 'Landmine'); return ev; }
  const z = X.win ? 1 : 0, L = X.s[z], W = X.s[1 - z], lo = L.line[0], w = W.line[0]; w.wins++;
  if (lo.k === 'Nine Lives' && !lo.saved) { lo.saved = true; L.line.push(L.line.shift()); ev.push({ z, r: lo, how: 'back', why: 'Nine Lives' }); }
  else if (!L.saved && lo.k !== 'Kamikaze' && waits(L, 'Medic')) { L.saved = true; L.line.push(L.line.shift()); ev.push({ z, r: lo, how: 'back', why: 'Medic' }); }
  else { off(z, RAT[lo.k].home ? 'home' : 'dead', ''); const c = RAT[lo.k].curse; if (c) { w.curse += c; ev[0].curse = c; } }
  if (w.k === 'Kamikaze') off(1 - z, 'dead', 'Kamikaze'); else if (z && RAT[lo.k].boom && ev[0].how === 'dead' && L.dice.some(q => q.v <= RAT[lo.k].boom)) off(1 - z, RAT[w.k].home ? 'home' : 'dead', lo.k);
  return ev;
}
// Backup: who could come from home. `can` says which rats may join on this side.
const backupReady = (S, home) => !S.backed && S.water >= cfg.backupNeeds && home.length > 0;
function join(S, c) { S.backed = true; const i = S.home.indexOf(c.k); if (i >= 0) S.home.splice(i, 1); S.line.push({ id: c.id, k: c.k, pos: S.sent, wins: 0, curse: 0, met: false, backup: true, saved: false }); }
// What a successful attack takes.
function steal(X, o) {
  const A = X.s[0], why = [], up = Math.max(1, Math.min(3, A.line.length)); let t = cfg.stealBase + up; why.push(['one rat', 'two rats', 'three rats'][up - 1] + ' still standing');
  for (const r of A.line) if (RAT[r.k].grab) { t++; why.push(r.k); }
  if (A.line.some(r => r.k === 'Getaway Driver' && !r.wins)) { t++; why.push('Getaway Driver'); }
  if (o.double) { t++; why.push('Double Down went wrong'); } if (o.vault) { t = Math.max(0, t - 1); why.push('Vault Keeper saves 1'); }
  return { n: Math.min(t, o.cheese), full: t, why };
}
const note = (r, X) => { const [A, D] = X.s; r.duels.push({ a: A.total, b: D.total, win: X.win, pa: A.line[0].pos, pb: D.line[0].pos, da: A.raw, db: D.raw }); };
// A whole fight at once, with sensible automatic choices: how computer players weigh their odds. a, d: rats; b.s: what side() needs; b.o: { vault, cheese }
function sim(a, d, b) {
  const X = begin(side(a, b.s[0]), side(d, b.s[1])), S = X.s, r = { won: false, fled: false, gave: false, sent: [a.length, d.length], lost: [0, 0], ties: 0, traps: 0, backup: 0, stole: 0, duels: [] }; let paid = 0; if (!b.on) tunnel(X);
  const beaten = ev => { for (const e of ev) { if (e.how === 'back') continue; if (RAT[e.r.k].pay) paid += e.z ? 1 : -1; const L = S[e.z], can = L.home.filter(k => (e.z ? RAT[k].def : RAT[k].atk)[0] > 0 && (e.z || k !== 'Kingslayer')); if (backupReady(L, can)) { const k = can.reduce((x, y) => ((e.z ? RAT[y].d - RAT[x].d : RAT[y].a - RAT[x].a) > 0 ? y : x)); join(L, { id: 'b', k }); r.backup++; } } };
  while (S[0].line.length && S[1].line.length) {
    face(X); for (const z of [0, 1]) { if (X.traps[z]) r.traps++; if (trapIs(X, z, 'pay')) paid += z ? 1 : -1; }
    if (trapIs(X, 0, 'boom') || trapIs(X, 1, 'boom')) { r.duels.push({ blast: true, pa: S[0].line[0].pos, pb: S[1].line[0].pos }); beaten(settle(X, true)); continue; }
    dice(X); for (let t = 0; ; t++) {
      for (const z of [0, 1]) { const T = S[z], k = T.line[0].k; if (k === 'Gambler' && T.dice.length) T.call = T.dice[0].f - 2; roll(X, z); if (RAT[k].flip) flip(X, z, bestFlip(own(T))); if (digsLeft(X, z)) { let e = 0; for (const q of S[1 - z].dice) e += (q.f + 1) / 2; while (digsLeft(X, z) && T.dice.reduce((x, q) => x + q.v, 0) <= e + 1) dig(X, z); } }
      if (S[1].line[0].k === 'Mind Reader') { let e = 0; for (const q of S[0].dice) e += (q.f + 1) / 2; S[1].guess = Math.round(e); }
      total(X); if (!X.tie || t > 8) break; r.ties++; dice(X, true);
    }
    note(r, X); beaten(settle(X)); if (S[0].line.length && S[0].line.length + 1 < S[1].line.length) { r.fled = true; break; }
  }
  r.won = S[0].line.length > 0 && !r.fled; r.lost = [S[0].lost, S[1].lost]; if (r.won) { const s = steal(X, b.o); r.stole = s.full; r.take = s.n - paid; } else r.take = -paid; r.standing = S[0].line.length;
  return r;
}
module.exports = { income, RAT, rnd, avg, isOf, count, onlyD6, fry, side, begin, waits, inLine, tunnel, face, trapIs, dice, roll, digsLeft, dig, flip, own, bestFlip, total, settle, backupReady, join, steal, note, sim };
