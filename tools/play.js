// Computer players play whole games: node tools/play.js players games out.jsonl key=value...
// key = a number in config.js, or a dice change like "Bouncer.def=2.6", or skill: pol=... for the first player, others=... for the rest.
// skills: order, team, target, guard, dorder, play, myst, dice, all (choose at random), blind (ignores abilities), first (always 1 rat), three (always 3)
'use strict';
const fs = require('fs'), dir = process.env.GAME || '../game', cfg = require(dir + '/config'), C = require(dir + '/cards'); const [n, N, out, ...kv] = process.argv.slice(2); cfg.botTries = 12; let force = [], pol = [], others = []; const tune = {};
for (const x of kv) { const [k, v] = x.split('='); if (k === 'force') force = v.split('+'); else if (k === 'pol') pol = v.split('+'); else if (k === 'others') others = v.split('+'); else if (k.startsWith('t.')) tune[k.slice(2)] = +v; else if (k.includes('.')) { const [r, w] = k.split('.'); C.rats[r][w] = v.split('.').map(Number); } else cfg[k] = +v; }
const E = require(dir + '/engine'), B = require(dir + '/bots'), rnd = L => L[Math.floor(Math.random() * L.length)], mix = L => L.map(x => [Math.random(), x]).sort((a, b) => a[0] - b[0]).map(x => x[1]); Object.assign(B.tune, tune);
function skilled(g, p, a, P) {
  const has = k => P.includes(k) || P.includes('all'), o = P.includes('blind') ? { blind: true } : null; let r;
  if (a.type === 'defend') { const L = mix(a.able); if (has('guard')) return L.slice(0, 1 + Math.floor(Math.random() * a.max)); r = B.answer(g, p, a, o); return has('dorder') ? mix(r) : r; }
  if (a.why === 'retreat') { if (has('stay')) return true; if (has('out')) return false; if (has('retreat')) return Math.random() < 0.5; }
  if (a.type === 'place' && has('play')) return mix(E.ratsIn(p)).slice(0, a.n).map(c => ({ id: c.id, up: !E.RAT[c.k].trap }));
  if (a.type === 'choose' && a.kind === 'die' && has('dice')) return a.min ? [rnd(a.opts).id] : Math.random() < 0.5 ? [] : [rnd(a.opts).id];
  r = B.answer(g, p, a, o); if (a.type !== 'turn') return r; const m = E.menu(g, p);
  if (has('myst')) { const L = p.hand.filter(c => !E.isRat(c) && !m.blocked[c.id]); if (m.special && L.length && Math.random() < 0.35) return { do: 'card', id: rnd(L).id }; if (r.do === 'card') { if (m.rats) r = { do: 'rat', id: rnd(E.ratsIn(p)).id, up: true }; else { const x = m.attack && B.attackPlan(g, p, null, o); r = x ? { do: 'attack', target: x.target, rats: x.rats } : { do: m.draw ? 'draw' : 'stop' }; } } }
  if (r.do === 'rat' && has('play')) { const c = rnd(E.ratsIn(p)); return { do: 'rat', id: c.id, up: !E.RAT[c.k].trap }; }
  if (r.do === 'attack') {
    let q = E.byId(g, r.target), t = r.rats.map(id => p.army.find(c => c.id === id)); const F = E.fighters(p), T = E.targets(g, p);
    for (let i = 0; i < 30; i++) { const q2 = has('target') ? rnd(T) : q; let t2 = has('team') ? mix(F).slice(0, 1 + Math.floor(Math.random() * Math.min(3, F.length))) : has('order') ? mix(t) : t; if (P.includes('three')) t2 = [...t2, ...mix(F.filter(c => !t2.includes(c)))].slice(0, 3); if (P.includes('first')) t2 = t2.slice(0, 1); if (!E.whyNot(g, p, q2, t2)) { q = q2; t = t2; break; } }
    return { do: 'attack', target: q.id, rats: t.map(c => c.id) };
  }
  return r;
}
let L = [];
for (let i = 0; i < +N; i++) {
  const g = E.newGame(Array.from({ length: +n }, (_, k) => ({ id: 's' + k, name: 'P' + k, bot: true })), { force });
  const open = Object.fromEntries(g.players.map(p => [p.id, p.hand.map(c => c.k)])), seat = g.players.map(p => p.id), star = 's0'; let steps = 0;
  const sup = [];
  while (g.phase !== 'over' && steps++ < 30000) { if (g.pause) E.resume(g); else { const a = g.asks.find(x => !x.done), p = E.byId(g, a.who), P = p.id === star ? pol : others; if (a.type === 'turn' && g.t && !g.t.seen) { g.t.seen = 1; sup.push([p.army.length, E.ratsIn(p).length, p.hand.length]); } const r = P.length ? skilled(g, p, a, P) : B.answer(g, p, a), e = E.answer(g, p.id, r, a.id); if (e) throw new Error(a.type + ' ' + a.why + ' ' + e + JSON.stringify(r)); } }
  if (g.phase !== 'over') { L.push(JSON.stringify({ stuck: 1 })); continue; }
  const f = g.rec.fights.filter(x => 'won' in x), av = k => sup.reduce((a, x) => a + x[k], 0) / sup.length;
  L.push(JSON.stringify({ w: g.winner, seat, open, t: g.turns, f: f.length, won: f.filter(x => x.won).length, duels: f.reduce((a, x) => a + x.duels, 0), gave: g.rec.fights.filter(x => x.result).length, half: g.rec.half && g.rec.half.player, wn: E.byId(g, g.winner).name, dr: g.rec.turns.filter(x => x.drew).length, army: av(0), rats: av(1), hand: av(2), low: sup.filter(x => x[0] < 3).length / sup.length, nohand: sup.filter(x => x[1] < 1).length / sup.length, empt: Object.values(g.rec.emptied).reduce((a, b) => a + b, 0), m: g.rec.mystery.length, dead: f.reduce((a, x) => a + x.lostA + x.lostD, 0), left: g.deck.length, ft: f.map(x => [x.attacker, x.defender, x.send, x.defend.map(z => z.replace(' (was face down)', '*')), x.won ? 1 : 0, x.stole]) }));
  if (L.length >= 25) { fs.appendFileSync(out, L.join('\n') + '\n'); L = []; }
}
if (L.length) fs.appendFileSync(out, L.join('\n') + '\n');
