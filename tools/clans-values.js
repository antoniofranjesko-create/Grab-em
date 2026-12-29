// Re-measures what every "Clans and bets" rat is worth to the computer players, and writes it into game/clans/cards.js. Run it after changing a rat: node tools/clans-values.js 500
'use strict';
const fs = require('fs'), path = require('path'), file = path.join(__dirname, '../game/clans/cards.js'), { rats: RAT } = require(file), F = require('../game/clans/fight'), N = +process.argv[2] || 400;
const pool = Object.keys(RAT).flatMap(k => Array(RAT[k].copies || 1).fill(k)), pick = L => L[Math.floor(Math.random() * L.length)], HOME = ['General', 'Shield Captain', 'Old Boiler', 'Vault Keeper', 'Doorman', 'Lighthouse', 'Small Fry'];
const perms = L => (L.length < 2 ? [L] : L.flatMap((x, i) => perms(L.filter((_, j) => j !== i)).map(r => [x, ...r]))), mix = L => L.map(x => [Math.random(), x]).sort((a, b) => a[0] - b[0]).map(x => x[1]);
const can = (k, z) => (z ? RAT[k].def : RAT[k].atk)[0] > 0;
function army(k, z, home) { const A = [k]; while (A.length < 5) A.push(pick(pool)); const L = A.slice(1).filter(x => can(x, z)); if (home || !can(k, z)) return { line: mix(L).slice(0, 3), home: [k] }; const line = [k, ...mix(L).slice(0, 2)]; return { line, home: A.filter((x, i) => i && !line.includes(x)) }; }
const rats = L => L.map((k, i) => ({ id: 'x' + i + Math.random(), k })), bag = a => ({ home: a.home, cheese: 8 });
const fight = (a, d) => F.sim(rats(a.line), rats(d.line), { s: [bag(a), bag(d)], o: { vault: d.home.includes('Vault Keeper'), cheese: 8 } });
function settle(a, d, z) { let b = null; for (const line of perms((z ? d : a).line)) { let s = 0; for (let i = 0; i < 3; i++) s += (z ? -1 : 1) * fight(z ? a : { ...a, line }, z ? { ...d, line } : d).take; if (!b || s > b.s) b = { s, line }; } return { ...(z ? d : a), line: b.line }; }
function mean(k, z, home) { let s = 0; for (let i = 0; i < N; i++) { const o = army(pick(pool), 1 - z), m = army(k, z, home); if (!o.line.length || !m.line.length) continue; let a = z ? o : m, d = z ? m : o; a = settle(a, d, 0); d = settle(a, d, 1); for (let j = 0; j < 3; j++) { const r = fight(a, d); s += (r.take - 0.3 * r.lost[0] + 0.3 * r.lost[1]) / 3; } } return s / N; }
const V = {}; for (const k of Object.keys(RAT)) V[k] = [0, 1].map(z => { const L = [...(HOME.includes(k) ? [mean(k, z, true)] : []), ...(can(k, z) ? [mean(k, z)] : [])]; return L.length ? Math[z ? 'min' : 'max'](...L) : null; });
const av = [0, 1].map(z => { const L = Object.values(V).map(v => v[z]).filter(x => x != null); return L.reduce((a, x) => a + x, 0) / L.length; }); for (const v of Object.values(V)) for (const z of [0, 1]) if (v[z] == null) v[z] = av[z] + (z ? 0.6 : -0.6);     // a rat that can't do one of the two jobs
 let s = fs.readFileSync(file, 'utf8');
for (const k of Object.keys(V)) s = s.replace(new RegExp('(  "' + k + '": \\{.*?"a":)-?\\d+(,"d":)-?\\d+'), (_, x, y) => x + Math.round(100 * (V[k][0] - av[0])) + y + Math.round(100 * (av[1] - V[k][1])));
fs.writeFileSync(file, s); console.log(Object.entries(V).map(([k, v]) => [k, Math.round(100 * (v[0] - av[0])), Math.round(100 * (av[1] - v[1]))]).sort((a, b) => b[1] + b[2] - a[1] - a[2]).map(x => x.join(' ')).join(', '));
