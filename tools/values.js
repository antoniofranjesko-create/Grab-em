// Works out how good each rat is, for the computer players, from practice fights. Run after changing a rat: node tools/values.js
// a / d: what the rat adds to an attacking / defending line in its best place (hundredths of a cheese). h: what it adds from home.
'use strict';
const fs = require('fs'), path = require('path'), F = require('../game/fight'), cfg = require('../game/config'), C = require('../game/cards'), R = C.rats, N = Object.keys(R), M = +process.argv[2] || 5000;
const A = N.filter(k => R[k].atk[0]), D = N.filter(k => R[k].def[0]), pick = L => L[Math.floor(Math.random() * L.length)];
// a line of random rats with k in place i (0, 1, 2), or without it; both sides choose how many to send
const line = L => L.map((k, i) => ({ id: k + i, k, up: true })), many = (L, n) => Array.from({ length: n }, () => pick(L)), size = m => 1 + Math.floor(Math.random() * m);
const base = (h0, h1) => ({ mods: {}, s: [{ home: h0 || [], extra: 0, cheese: 5 }, { home: h1 || [], extra: 0, cheese: 5 }], o: { cheese: 5 } });
// worth of a fight to the attacker, in hundredths of a cheese: cheese taken, less rats lost, plus rats killed
const worth = r => 100 * (r.take - 0.14 * r.lostA + 0.05 * r.lostD);
const rate = (n, fa, m, fd, b) => { let w = 0; for (let i = 0; i < M; i++) w += worth(F.sim(line(fa(n())), line(fd(m())), b, cfg)); return w / M; };
const rand = L => n => many(L, n), at = (k, L, i) => n => { const x = many(L, n); x[i] = k; return x; };
const n3 = () => 3, any3 = () => size(3); console.log('average attack: worth', rate(any3, rand(A), any3, rand(D), base()).toFixed(0));
for (const k of N) {
  const r = R[k], go = i => () => i + size(3 - i);                                          // a line long enough to have place i
  const pa = r.atk[0] ? [0, 1, 2].map(i => rate(go(i), at(k, A, i), any3, rand(D), base()) - rate(go(i), rand(A), any3, rand(D), base())) : null;
  const pd = r.def[0] ? [0, 1, 2].map(i => rate(n3, rand(A), go(i), rand(D), base()) - rate(n3, rand(A), go(i), at(k, D, i), base())) : null;
  const h = [rate(any3, rand(A), any3, rand(D), base([k])) - rate(any3, rand(A), any3, rand(D), base()), rate(any3, rand(A), any3, rand(D), base()) - rate(any3, rand(A), any3, rand(D), base(null, [k]))].map(x => (x > 3.5 ? x : 0));
  r.a = pa ? Math.round(Math.max(...pa)) : -40; r.d = pd ? Math.round(Math.max(...pd)) : -40; r.h = Math.round(h[0] + h[1]);
  console.log(k.padEnd(16), 'attack 1st/2nd/3rd', (pa || []).map(x => x.toFixed(0).padStart(4)).join(''), '| defend', (pd || []).map(x => x.toFixed(0).padStart(4)).join(''), '| home', r.h);
}
const P = path.join(__dirname, '../game/cards.js'), rows = o => Object.entries(o).map(([k, v]) => '  ' + JSON.stringify(k) + ': ' + JSON.stringify(v)).join(',\n'); let s = fs.readFileSync(P, 'utf8');
s = s.slice(0, s.indexOf('const rats = {')) + 'const rats = {\n' + rows(R) + '\n};\n' + s.slice(s.indexOf('const mystery = {')); fs.writeFileSync(P, s);
