// "Clans and bets" at one real table: hidden cards stay hidden, people drop out and come back, and the clock moves things on.
'use strict';
const assert = require('assert'), { spawn } = require('child_process'), path = require('path'), { io } = require('socket.io-client'), PORT = 3198, SPEED = +process.env.SPEED || 25;
const srv = spawn('node', [path.join(__dirname, '..', 'server.js')], { env: { ...process.env, PORT, SPEED }, stdio: ['ignore', 'pipe', 'pipe'] }); let bad = ''; srv.stderr.on('data', d => { bad += d; });
const sleep = ms => new Promise(r => setTimeout(r, ms)), until = async (f, m, t = 120000) => { const e = Date.now() + t; while (!f()) { if (Date.now() > e) throw new Error('waited too long: ' + m); await sleep(15); } };
let hidden = 0, bets = 0, gave = 0, changed = 0; const pick = L => L[Math.floor(Math.random() * L.length)];
function person(name, asleep) { const p = { name, token: 'tk-' + name, oops: [], last: 0, asleep }; p.connect = () => { p.s = io('http://localhost:' + PORT, { forceNew: true, transports: ['websocket'] }); p.s.on('room', r => { p.room = r; }); p.s.on('oops', m => p.oops.push(m)); p.s.on('state', s => { p.st = s; look(s); play(p, s); }); }; p.connect(); return p; }
function look(s) {
  assert.strictEqual(s.mode, 'clans'); for (const q of s.players) { assert.strictEqual(typeof q.hand, 'number'); assert.strictEqual(typeof q.pile, 'number'); assert.strictEqual(typeof q.lost, 'number'); }
  const f = s.fight; if (!f) return; if (f.bets && !f.bets.open) assert.strictEqual(Object.keys(f.bets.on).length, 0, 'bets shown too early');
  if (f.team) assert(f.att === s.you || (f.def === s.you && s.players.find(q => q.id === s.you).army.some(c => c.k === 'Lighthouse')), 'the attackers were shown too early');
  if (f.sides) f.sides.forEach((x, z) => { if (x.dice && !f.roll[z]) assert(x.dice.every(d => d.v == null), 'dice shown too early'); if ((z ? f.def : f.att) !== s.you) for (const c of x.wait) if (!c.k) { hidden++; assert(String(c.id).startsWith('q'), 'a waiting rat could be told by its number'); } });
}
function play(p, s) {
  const a = s.ask; if (!a || p.asleep || a.id === p.last) return; p.last = a.id; const act = v => p.s.emit('act', { ask: a.id, v });
  if (a.type === 'place') { act(s.hand.slice(0, a.n).map(c => c.id)); if (Math.random() < 0.2) { p.s.emit('change'); changed++; p.last = 0; } return; }
  if (a.type === 'bet') { const x = pick([-1, 0, 1]); bets += x >= 0; return act(x); } if (a.type === 'send') { if (a.side && Math.random() < 0.15) { gave++; return act([]); } return act(a.able.slice(0, a.max)); }
  if (a.type === 'roll') return act(true); if (a.type === 'yesno') return act(Math.random() < 0.8); if (a.type === 'number') return act(a.lo + 3); if (a.type === 'choose') return act(a.opts.slice(0, Math.max(a.min, 1)).map(o => o.id));
  const m = a.menu, T = Object.keys(m.targets).filter(k => !m.targets[k]); if (m.undo && Math.random() < 0.2) return act({ do: 'undo' }); if (m.play && Math.random() < 0.5) return act({ do: 'rat', id: s.hand[0].id }); if (m.buy && Math.random() < 0.2) return act({ do: 'buy' }); act(m.attack && T.length ? { do: 'attack', target: pick(T) } : { do: 'stop' });
}
(async () => {
  await new Promise(r => srv.stdout.once('data', r)); const [a, b, c] = ['Ann', 'Bob', 'Cat'].map(n => person(n)); await until(() => [a, b, c].every(p => p.s.connected), 'connect');
  a.s.emit('create', { name: 'Ann', token: a.token, mode: 'nonsense' }); await until(() => a.room, 'create'); assert.strictEqual(a.room.mode, 'classic'); a.s.emit('mode', { mode: 'clans' }); await until(() => a.room.mode === 'clans', 'mode'); assert.strictEqual(a.room.max, 8); const code = a.room.code;
  for (const p of [b, c]) p.s.emit('join', { code, name: p.name, token: p.token }); await until(() => a.room.players.length === 3, 'join'); for (let i = 0; i < 6; i++) a.s.emit('addBot'); await until(() => a.room.players.length === 8, 'eight at the table'); b.s.emit('mode', { mode: 'classic' }); await until(() => b.oops.length, 'too many for classic');
  for (const q of a.room.players.filter(x => x.bot).slice(0, 4)) a.s.emit('removeBot', { id: q.id }); await until(() => a.room.players.length === 4, 'fewer'); const t0 = Date.now(); a.s.emit('start'); await until(() => a.st && a.st.turns > 1, 'going');
  for (const v of [{ do: 'attack', target: 'x' }, null, [], 'rubbish', { do: 'rat', id: '__proto__' }]) a.s.emit('act', { v }); const seat = b.st.you; b.s.disconnect(); await until(() => a.st.players.find(q => q.id === seat).online === false, 'offline'); b.st = null; b.last = 0; b.connect(); await until(() => b.s.connected, 'b'); b.s.emit('rejoin', { code, token: b.token }); await until(() => b.st, 'rejoin'); assert.strictEqual(b.st.you, seat);
  await until(() => a.st.phase === 'over', 'the end'); const log = await (await fetch('http://localhost:' + PORT + '/log/' + code)).json(); assert(log.finished && log.winner && log.mode === 'Clans and bets' && log.turnLog.length === 20 && Object.keys(log.bets.byCard).length); console.log('one table: ' + log.fights.all + ' fights, about ' + ((Date.now() - t0) * SPEED / 60000).toFixed(1) + ' minutes with instant players');
  a.s.emit('again'); await until(() => a.room && !a.room.started, 'lobby'); assert.strictEqual(a.room.mode, 'clans');
  const z = person('Zed', true); await until(() => z.s.connected, 'z'); z.s.emit('solo', { name: 'Zed', token: z.token, mode: 'clans' }); await until(() => z.st && (z.st.turns >= 6 || z.st.phase === 'over'), 'moves on without answers', 180000); z.s.emit('leave'); await sleep(60);
  assert(hidden > 0 && bets > 0); assert.strictEqual(bad, '', bad); console.log('"Clans and bets" table checks passed (' + bets + ' bets, ' + gave + ' times gave up, ' + changed + ' changes of mind)'); srv.kill(); process.exit(0);
})().catch(e => { console.error(e, bad); srv.kill(); process.exit(1); });
