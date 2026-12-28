// A fight: two lines of rats, one-against-one duels. Dice, abilities and totals, shared by the table and the computer players.
// X = { mods, trace, s: [attackers, defenders] }
// side = { line: [fighter...] (the first one is fighting, the others wait), sent, home: [names at home], extra, cheese, dice, total }
// fighter = { id, k, pos, wins, curse, met }
'use strict';
const { rats: RAT } = require('./cards');
const rnd = n => 1 + Math.floor(Math.random() * n);
const avg = d => d[0] * (d[1] + 1) / 2;

function side(line, o) { return Object.assign({ home: [], extra: 0, cheese: 0 }, o, { line: line.map((r, i) => ({ id: r.id, k: r.k, pos: i, wins: 0, curse: 0, met: false })), sent: line.length, trio: line.length === 3 ? line.map(r => RAT[r.k]) : null, lost: 0 }); }
// Combos: all three rats of a line share a clan or a job.
const three = (S, key, v) => !!S.trio && S.trio.every(r => r[key] === v);
const begin = (a, d, mods, trace) => ({ mods: mods || {}, trace: !!trace, s: [a, d] });
const waits = (S, k) => { for (let i = 1; i < S.line.length; i++) if (S.line[i].k === k) return true; return false; };
const inLine = (S, k) => S.line.some(r => r.k === k);
const first = (S, r) => S.sent > 1 && r.pos === 0, last = (S, r) => S.sent > 1 && r.pos === S.sent - 1, alone = S => S.sent === 1;

// Tunneller goes first: the first defender walks home. Returns that rat.
function tunnel(X) { const [A, D] = X.s; if (X.mods.mute || !A.line.length || A.line[0].k !== 'Tunneller' || D.line.length < 2) return null; return D.line.shift(); }
// The two front rats face each other. A trap goes off when it steps up from behind another rat, for its first duel only. X.traps = [attackers' trap, defenders' trap]
function face(X) { X.traps = [null, null]; for (let z = 0; z < 2; z++) { const r = X.s[z].line[0]; if (r.met) continue; r.met = true; if (RAT[r.k].trap && r.pos > 0 && !X.mods.mute && !inLine(X.s[1 - z], 'Sapper')) X.traps[z] = r.k; } return X.traps; }

function dice(X) {
  const mute = X.mods.mute; let id = 0;
  for (let z = 0; z < 2; z++) {
    const S = X.s[z], O = X.s[1 - z], me = S.line[0], foe = O.line[0]; let [n, f] = z ? RAT[me.k].def : RAT[me.k].atk;
    if (!mute) {
      if (me.k === 'Diva' && !last(S, me)) { n = 1; f = 6; }
      if (me.k === 'Copycat' && foe.k !== 'Copycat') [n, f] = z ? RAT[foe.k].atk : RAT[foe.k].def;
    }
    if (!mute && !z && foe.k === 'Shrinker') { n = Math.min(n, 1); f = 6; }
    S.dice = []; for (let i = 0; i < n; i++) S.dice.push({ id: ++id, f, v: null, was: [] });
    if (!z && X.mods.giant && me.pos === 0 && (mute || foe.k !== 'Shrinker')) S.dice.push({ id: ++id, f: 8, v: null, was: [], why: 'Growth Spurt' });
    if (z) {                             // extra D6s for lost rats help the first defender
      if (S.extra && me.pos === 0) for (let i = 0; i < S.extra; i++) S.dice.push({ id: ++id, f: 6, v: null, was: [], why: 'lost rats' });
      if (!mute && S.home.includes('Old Boiler') && (last(S, me) || alone(S))) S.dice.push({ id: ++id, f: 6, v: null, was: [], why: 'Old Boiler' });
    }
    S.call = null; S.right = 0; S.guess = null;
  }
}
function set(d, v, why) { d.was.push({ v: d.v, why }); d.v = v; }
function loaded(X, z) { const S = X.s[z]; if (!X.mods.mute && inLine(S, 'Loaded Dice')) for (const d of S.dice) if (d.v === 1) set(d, 6, 'Loaded Dice'); }
function roll(X, z) {
  const S = X.s[z], me = S.line[0], mute = X.mods.mute;
  for (const d of S.dice) { d.v = rnd(d.f); if (!mute && me.k === 'Long Shot' && !d.why && d.v <= 2) set(d, rnd(d.f), 'Long Shot'); }
  if (!mute && me.k === 'Gambler' && S.call && S.dice.length) S.right = Math.max(0, 2 - Math.abs(S.dice[0].v - S.call));      // 2: exactly right
  loaded(X, z);
}
function reroll(X, z, id, why) { const d = X.s[z].dice.find(x => x.id === id); if (d) { set(d, rnd(d.f), why || 'Digger'); loaded(X, z); } }
function flip(X, z, id) { const d = X.s[z].dice.find(x => x.id === id); if (d) { set(d, Math.max(1, d.f + 1 - d.v), 'Acrobat'); loaded(X, z); } }
const own = S => S.dice.filter(d => !d.why);                                    // Digger and Acrobat change their own dice only
function bestReroll(L) { let b = null, g = 0; for (const d of L) { const x = (d.f + 1) / 2 - d.v; if (x > g) { g = x; b = d.id; } } return b; }
function bestFlip(L) { let b = null, g = 0; for (const d of L) { const x = d.f + 1 - 2 * d.v; if (x > g) { g = x; b = d.id; } } return b; }

// What a rat adds while it fights. (S its side, O the enemy side, z 0 attacking, 1 defending)
const thief = r => RAT[r.k].job === 'Thief';
const FIGHT = {
  Bouncer: (S, O, z) => (z && ['Thief', 'Trickster'].includes(RAT[O.line[0].k].job) ? 3 : 0),
  'Twin Fangs': (S, O, z) => (!z && S.match > 1 ? 4 : 0),
  Slugger: (S, O, z, me) => (z ? 0 : first(S, me) ? 5 : 3),
  'Shoal Rat': S => 3 * behind(S, r => RAT[r.k].clan === 'Water'),
  Miser: (S, O, z) => (z ? S.cheese : 0),
  Nip: S => (waits(S, 'Tuck') ? 7 : behind(S, thief) ? 3 : 0), Tuck: S => (waits(S, 'Nip') ? 7 : behind(S, thief) ? 3 : 0),
  Drencher: (S, O) => (RAT[O.line[0].k].clan === 'Burrow' ? 4 : 0),
  'Big Burrow': (S, O) => (O.line[0].wins ? 4 : 0),
  Sapper: (S, O, z) => (!z && RAT[O.line[0].k].def[0] > 1 ? 4 : 0),
  Swooper: (S, O) => (RAT[O.line[0].k].clan === 'Water' ? 4 : 0),
  Underdog: (S, O) => (O.line.length > S.line.length ? 5 : 0),
  'Stone Wall': (S, O, z, me) => (!z ? 0 : alone(S) ? 5 : first(S, me) ? 2 : 0),
  Berserker: (S, O, z, me) => own(S).reduce((a, d) => a + d.v, 0) * (me.wins ? 2 : 1),
  Loner: S => (alone(S) ? 4 : 0),
  Firecracker: (S, O) => (RAT[O.line[0].k].clan === 'Tree' ? 4 : 0),
  'Blind Mouse': S => 4 * behind(S, r => r.k === 'Blind Mouse'),
};
// What a waiting rat gives the rat fighting in front of it, and what it takes off the enemy.
const WAIT = { 'Canopy Crew': (me, S) => (three(S, 'clan', 'Tree') ? 7 : RAT[me.k].clan === 'Tree' ? 3 : 0), 'Drill Sergeant': (me, S) => (three(S, 'job', 'Muscle') ? 7 : RAT[me.k].job === 'Muscle' ? 3 : 0), Diplomat: me => (RAT[me.k].clan !== 'Tree' ? 2 : 0) };
const SPOIL = { Sniper: 2, Drencher: 1 };
function behind(S, f) { let n = 0; for (let i = 1; i < S.line.length; i++) if (f(S.line[i])) n++; return n; }
function matching(L) { const c = {}; let m = 0; for (const d of L) m = Math.max(m, c[d.v] = (c[d.v] || 0) + 1); return m; }

// After both sides have finished changing their own dice: enemy effects, bonuses and the result.
function total(X) {
  const [A, D] = X.s, mute = X.mods.mute, a = A.line[0], d = D.line[0], top = S => S.dice.reduce((x, y) => (!x || y.v > x.v ? y : x), null);
  for (const S of X.s) { S.match = matching(S.dice); if (!mute && S.line[0].k === 'Firecracker') for (const q of own(S)) if (q.v === q.f) set(q, q.v + rnd(q.f), 'Firecracker'); }
  if (!mute) {
    if (d.k === 'Bin Lid') for (const q of A.dice) if (q.v > 5) set(q, 5, 'Bin Lid');
    for (let z = 0; z < 2; z++) if (X.traps[z] === 'Undertow') { const q = top(X.s[1 - z]); if (q) set(q, 0, 'Undertow'); }
  }
  for (let z = 0; z < 2; z++) {
    const S = X.s[z], O = X.s[1 - z], me = S.line[0]; let sum = 0, b = 0; const P = S.parts = X.trace ? [] : null, add = (t, n) => { if (n) { b += n; if (P) P.push({ t, n }); } };
    for (const q of S.dice) sum += q.v;
    if (!mute) {
      const f = FIGHT[me.k]; if (f) add(me.k, f(S, O, z, me));
      for (let i = 1; i < S.line.length; i++) { const w = S.line[i], g = WAIT[w.k]; if (g) add(w.k, g(me, S)); }
      for (let i = 1; i < O.line.length; i++) { const w = O.line[i]; if (SPOIL[w.k]) add(w.k, -SPOIL[w.k]); }
      if (me.pos === 0) { if (!z && S.home.includes('General')) add('General', 3); }
      if (z && S.home.includes('Shield Captain') && (me.pos === 0 || S.home.filter(k => RAT[k].job === 'Guard').length > 1)) add('Shield Captain', 3);
      if (me.curse) add('Haunted', -me.curse);
    }
    if (!z && X.mods.plus) add('Photo Finish', X.mods.plus);
    S.sum = sum; S.total = Math.max(0, sum + b); S.mult = [];
    if (S.right) { S.total *= 1 + S.right; S.mult.push(S.right > 1 ? 'Gambler triples it' : 'Gambler doubles it'); }
  }
  for (let z = 0; z < 2; z++) if (X.traps[z] === 'Snare') { const O = X.s[1 - z]; O.total = Math.floor(O.total / 2); O.mult.push('Snare halves it'); }
  if (!mute && D.guess != null && d.k === 'Mind Reader' && Math.abs(A.total - D.guess) <= 2) { A.total = Math.floor(A.total / 2); A.mult.push('Mind Reader guessed ' + D.guess + ': halved'); }
  X.win = A.total > D.total;
  return X.win;
}
// The duel is over: who leaves the line, and how. [{ z, r, how: 'dead' | 'hand' | 'back', why }]
function settle(X, blast) {
  const ev = [], mute = X.mods.mute, off = (z, how, why) => { const S = X.s[z], r = S.line.shift(); S.lost++; ev.push({ z, r, how, why }); return r; };
  if (blast) { off(0, 'dead', 'Landmine'); off(1, 'dead', 'Landmine'); return ev; }
  const z = X.win ? 1 : 0, L = X.s[z], W = X.s[1 - z], lo = L.line[0], w = W.line[0]; w.wins++;
  const medic = !mute && !L.saved && lo.k !== 'Kamikaze' && waits(L, 'Medic');
  if (medic) { L.saved = true; L.line.push(L.line.shift()); ev.push({ z, r: lo, how: 'back', why: 'Medic' }); } else if (lo.k === 'Slippery' && !mute) off(z, 'hand', 'Slippery'); else off(z, 'dead', '');
  if (!mute && !medic) { if (lo.k === 'Miser' && z) X.rich = true; if (lo.k === 'Ghost') { w.curse += 4; ev[0].why = 'Ghost'; } if (lo.k === 'Martyr') { off(1 - z, 'dead', 'Martyr'); return ev; } }
  if (!mute && w.k === 'Kamikaze') off(1 - z, 'dead', 'Kamikaze');
  return ev;
}
// What a successful attack takes.
function steal(X, cfg, o) {
  const A = X.s[0], why = [], mute = X.mods.mute; let t = Math.max(1, Math.min(cfg.maxSteal, A.line.length)); if (t > 1) why.push(['two', 'three'][t - 2] + ' rats still standing');
  if (!mute) { if (inLine(A, 'Pickpocket')) { t++; why.push('Pickpocket'); } if (A.line.some(r => r.k === 'Getaway Driver' && !r.wins)) { t++; why.push('Getaway Driver'); X.grab = A.line.filter(thief).length > 1; } if (A.sent === 1 && A.line[0].k === 'Loner') { t++; why.push('Loner, alone'); } if (X.rich) { t++; why.push('Miser’s savings'); } }
  if (o.double) { t++; why.push('Double Down went wrong'); }
  if (o.vault && !mute && t > 1) { t = 1; why.length = 0; why.push('Vault Keeper allows only 1'); }
  const most = cfg.mostPerTurn - (o.took || 0); if (t > most) { t = most; why.push('3 is the most in one turn'); }
  return { n: Math.min(t, o.cheese), why };
}
// A whole fight at once, with sensible automatic choices: how computer players weigh their odds.
function sim(a, d, b, cfg) {
  const X = begin(side(a, b.s[0]), side(d, b.s[1]), b.mods), [A, D] = X.s; let paid = 0, duels = 0, fled = false, redo = X.mods.redo; tunnel(X);
  while (A.line.length && D.line.length) {
    const T = face(X); if (T[1] === 'Cheese Trap') paid++; if (T[0] === 'Cheese Trap') paid--; if (T.includes('Landmine')) { settle(X, true); continue; }
    dice(X); duels++; const mute = X.mods.mute;
    for (let z = 0; z < 2; z++) { const S = X.s[z], k = S.line[0].k; if (k === 'Gambler' && S.dice.length) S.call = S.dice[0].f - 1; roll(X, z); if (!mute && k === 'Digger') reroll(X, z, bestReroll(own(S))); if (!mute && k === 'Acrobat') flip(X, z, bestFlip(own(S))); }
    if (redo) { redo = false; for (const q of A.dice) if (q.v < (q.f + 1) / 2) reroll(X, 0, q.id, 'Do-Over'); }
    if (!mute && D.line[0].k === 'Mind Reader') { let e = 0; for (const q of A.dice) e += (q.f + 1) / 2; D.guess = Math.round(e); }
    total(X); settle(X); if (cfg.retreat && A.line.length && A.line.length + 1 < D.line.length) { fled = true; break; }
  }
  const win = A.line.length > 0 && !fled;
  return { win, take: (win ? steal(X, cfg, b.o).n : 0) - paid, lostA: A.lost, lostD: D.lost, duels };
}
module.exports = { RAT, rnd, avg, side, begin, waits, inLine, tunnel, face, dice, roll, reroll, flip, own, bestReroll, bestFlip, total, settle, steal, sim };
