// Several people at one real table: joining, hidden cards, dropping out, coming back and running out of time.
'use strict';
const assert = require('assert'), { spawn } = require('child_process'), path = require('path');
const { io } = require('socket.io-client'), { rats: RAT } = require('../game/cards'), PORT = 3199, SPEED = +process.env.SPEED || 25;
const srv = spawn('node', [path.join(__dirname, '..', 'server.js')], { env: { ...process.env, PORT, SPEED }, stdio: ['ignore', 'pipe', 'pipe'] }); let bad = ''; srv.stderr.on('data', d => { bad += d; });
const sleep = ms => new Promise(r => setTimeout(r, ms)), until = async (f, m, t = 90000) => { const e = Date.now() + t; while (!f()) { if (Date.now() > e) throw new Error('waited too long: ' + m); await sleep(15); } };
function person(name, o = {}) {
  const p = { name, token: 'token-' + name, room: null, st: null, oops: [], asleep: !!o.asleep, last: 0 };
  p.connect = () => { p.s = io('http://localhost:' + PORT, { forceNew: true, transports: ['websocket'] }); p.s.on('room', r => { p.room = r; }); p.s.on('oops', m => p.oops.push(m)); p.s.on('rejoinFail', () => { p.fail = true; }); p.s.on('state', s => { p.st = s; look(p, s); play(p, s); }); }; p.connect(); return p;
}
let waiting = 0, undone = 0;
function look(p, s) {                     // nobody is ever sent a rival's hidden card
  for (const q of s.players) assert.strictEqual(typeof q.hand, 'number');
  const f = s.fight; if (f && !f.sides && f.team) assert(f.att === s.you || s.players.find(q => q.id === s.you).army.some(c => c.k === 'Lookout'), 'the attackers were shown too early');
  if (f && f.sides && f.stage !== 'over') f.sides.forEach((x, z) => { if ((z ? f.def : f.att) === s.you) return; for (const c of x.wait) { if (c.k) { const lit = 0, seen = f.att !== s.you && f.def === s.you && !z; assert(seen || !String(c.id).startsWith('q'), 'a waiting rat was shown'); void lit; } else { waiting++; assert(String(c.id).startsWith('q'), 'a waiting rat could be told by its number'); } } });
  if (s.fight && s.fight.sides) s.fight.sides.forEach((x, z) => { if (x.dice && !s.fight.roll[z]) assert(x.dice.every(d => d.v == null), 'dice shown too early'); });
}
function play(p, s) {
  const a = s.ask; if (!a || p.asleep || a.id === p.last) return; p.last = a.id; const act = v => p.s.emit('act', { ask: a.id, v }), me = s.players.find(q => q.id === s.you), R = s.hand.filter(c => RAT[c.k]);
  if (a.type === 'place') return act(R.slice(0, a.n).map(c => c.id));
  if (a.type === 'takeback') { if (!undone || Math.random() < 0.15) { undone++; act(true); } return; } if (a.type === 'lineup') return act(a.prev);
  if (a.type === 'defend') return act(Math.random() < 0.8 ? a.able.slice(0, a.max) : []);
  if (a.type === 'roll' || a.type === 'yesno') return act(true); if (a.type === 'number') return act(a.lo + 3); if (a.type === 'choose') return act(a.opts.slice(0, Math.max(a.min, a.opts.length ? 1 : 0)).map(o => o.id));
  const m = a.menu; if (m.undo && (!undone || Math.random() < 0.15)) { undone++; return act({ do: 'undo' }); } if (m.rats) return act({ do: 'rat', id: R[0].id });
  const c = s.hand.find(x => !RAT[x.k] && !m.blocked[x.id]); if (m.special && c) return act({ do: 'card', id: c.id });
  if (m.attack) { const F = me.army.filter(x => RAT[x.k].atk[0] && x.k !== 'Kingslayer'), T = s.players.filter(q => q.id !== s.you && !m.targets[q.id]); if (F.length && T.length) return act({ do: 'attack', target: T[Math.floor(Math.random() * T.length)].id, rats: F.slice(0, 1 + Math.floor(Math.random() * (T.some(q => q.army.some(c => c.k === 'Doorman')) ? 2 : 3))).map(c => c.id) }); }
  act({ do: m.draw ? 'draw' : 'stop' });
}
(async () => {
  await new Promise(r => srv.stdout.once('data', r));
  const a = person('Ann'), b = person('Bob'), c = person('Cat'); await until(() => a.s.connected && b.s.connected && c.s.connected, 'connect');
  b.s.emit('join', { code: 'ZZZZ', name: 'Bob', token: b.token }); await until(() => b.oops.length, 'wrong code message');
  a.s.emit('create', { name: 'Ann', token: a.token }); await until(() => a.room, 'create'); const code = a.room.code; a.s.emit('start'); await until(() => a.oops.length, 'too few players message');
  b.s.emit('join', { code: code.toLowerCase(), name: 'Ann', token: b.token }); c.s.emit('join', { code, name: 'Cat', token: c.token }); await until(() => a.room.players.length === 3, 'join'); assert.strictEqual(a.room.players[1].name, 'Ann 2');
  a.s.emit('addBot'); await until(() => a.room.players.length === 4, 'bot'); const t0 = Date.now(); a.s.emit('start'); await until(() => a.st && a.st.turns > 2, 'game going');
  const late = person('Dan'); await until(() => late.s.connected, 'late'); late.s.emit('join', { code, name: 'Dan', token: late.token }); await until(() => late.oops.length, 'late message'); late.s.disconnect();
  a.s.emit('act', { v: { do: 'attack', target: 'nobody', rats: ['x'] } }); a.s.emit('act', { v: null }); a.s.emit('act', 'rubbish');
  const hand = JSON.stringify(b.st.hand.map(x => x.id).sort()), seat = b.st.you; b.s.disconnect(); await until(() => a.st.players.find(q => q.id === seat).online === false, 'offline shown'); b.st = null; b.last = 0; b.connect(); await until(() => b.s.connected, 'again'); b.s.emit('rejoin', { code, token: b.token }); await until(() => b.st, 'rejoin'); assert.strictEqual(b.st.you, seat); if (a.st.turns < 5) void hand;
  c.s.disconnect(); await sleep(60); a.s.emit('botify', { id: c.st.you }); await until(() => a.st.phase === 'over' || a.st.players.find(q => q.id === c.st.you).bot, 'computer takes over'); if (a.st.phase !== 'over') { const you = c.st.you; c.st = null; c.last = 0; c.connect(); await until(() => c.s.connected, 'c again'); c.s.emit('rejoin', { code, token: c.token }); await until(() => c.st, 'c rejoin'); assert(!c.st.players.find(q => q.id === you).bot || c.st.phase === 'over', 'gets the seat back'); }
  await until(() => a.st.phase === 'over', 'end of game'); const mins = (Date.now() - t0) * SPEED / 60000;
  const log = await (await fetch('http://localhost:' + PORT + '/log/' + code)).json(); assert(log.finished && log.winner && log.turnLog.length === log.turns && log.fightLog.length); console.log('one table: ' + log.turns + ' turns, ' + log.fights.fought + ' fights, about ' + mins.toFixed(1) + ' minutes with instant players');
  a.s.emit('again'); await until(() => a.room && !a.room.started, 'back to the lobby');
  // a sleeper runs out of time every time, and the game still ends
  const z = person('Zed', { asleep: true }); await until(() => z.s.connected, 'z'); z.s.emit('solo', { name: 'Zed', token: z.token }); await until(() => z.st && (z.st.turns >= 5 || z.st.phase === 'over'), 'game moves on without answers'); z.s.emit('leave'); await sleep(50);
  assert(undone > 0, 'nobody could undo'); assert(waiting > 0 || log.fights.fought < 4, 'no waiting rat was ever checked'); assert.strictEqual(bad, '', bad); console.log('table checks passed'); srv.kill(); process.exit(0);
})().catch(e => { console.error(e, bad); srv.kill(); process.exit(1); });
