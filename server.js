// GRAB 'EM BY THE WHISKER: server. Tables, clocks, computer players, and keeping hidden cards hidden.
'use strict';
const express = require('express'), http = require('http'), path = require('path'), crypto = require('crypto');
const { Server } = require('socket.io');
const E = require('./game/engine'), B = require('./game/bots'), cfg = E.cfg;
const MODES = { classic: { E, B, cfg }, clans: { E: require('./game/clans/engine'), B: require('./game/clans/bots'), cfg: require('./game/clans/config'), V: require('./game/clans/view') } };
const modeOf = room => MODES[room.mode], cleanMode = m => (Object.prototype.hasOwnProperty.call(MODES, m) ? m : 'classic');
const MOD = { light: 'Searchlight', plus: 'Photo Finish', redo: 'Do-Over', giant: 'Growth Spurt', raid: 'Night Raid', mute: 'Blackout', stakes: 'High Stakes' };
const VERSION = require('./package.json').version;

const app = express(), server = http.createServer(app), io = new Server(server, { maxHttpBufferSize: 20000 });
app.use('/art', express.static(path.join(__dirname, 'public/art'), { maxAge: '7d' }));
app.use(express.static(path.join(__dirname, 'public')));
app.get('/cards.js', (q, r) => r.sendFile(path.join(__dirname, 'game', 'cards.js')));
app.get('/clans-cards.js', (q, r) => r.sendFile(path.join(__dirname, 'game', 'clans', 'cards.js')));
app.get('/tv', (q, r) => r.redirect('/?screen='));
app.get('/version', (q, r) => r.json({ version: VERSION }));
app.get('/log/:code', (q, r) => {
  const room = rooms[String(q.params.code).toUpperCase()]; if (!room || !room.game) return r.status(404).json({ error: 'No game at that table' });
  r.setHeader('Content-Disposition', 'attachment; filename="grab-em-' + room.code + '.json"'); r.json(report(room));
});

const SPEED = +process.env.SPEED || 1;                 // tests run faster than people
const LOBBY_GRACE_MS = 30000, EMPTY_ROOM_MS = 30 * 60000, OFFLINE_SECONDS = 12;
const BOT_NAMES = ['Nibbles', 'Gouda', 'Scratch', 'Biscuit', 'Whiskers', 'Rizzo', 'Crumb', 'Squeak'];
const rooms = Object.create(null), wait = ms => ms / SPEED;

function newCode() { const L = 'ABCDEFGHJKMNPQRSTUVWXYZ'; let c; do { c = Array.from({ length: 4 }, () => L[crypto.randomInt(L.length)]).join(''); } while (rooms[c]); return c; }
function cleanName(room, n) { n = String(n || '').replace(/[\u0000-\u001f<>&"]/g, '').trim().slice(0, 12) || 'Player'; let out = n, i = 2; while (room.seats.some(s => s.name.toLowerCase() === out.toLowerCase())) out = n.slice(0, 10) + ' ' + i++; return out; }
const humans = room => room.seats.filter(s => s.socket), seatOf = (room, id) => room.seats.find(s => s.id === id);

function report(room) {
  const g = room.game, r = g.rec, V = modeOf(room).V, fights = r.fights.filter(f => 'won' in f);
  if (V) return V.report(g, { game: 'Grab ’Em by the Whisker', version: VERSION, table: room.code, finished: g.phase === 'over', minutes: +(((g.ended || Date.now()) - g.started) / 60000).toFixed(1), turns: g.turns });
  return { game: 'Grab ’Em by the Whisker', version: VERSION, table: room.code, finished: g.phase === 'over', minutes: +(((g.ended || Date.now()) - g.started) / 60000).toFixed(1), turns: g.turns, winner: g.winner ? E.byId(g, g.winner).name : null, aheadHalfWay: r.half,
    players: g.players.map(p => ({ name: p.name, bot: p.bot, cheese: p.cheese })), fights: { fought: fights.length, attackerWon: fights.filter(f => f.won).length, gaveUpACheese: r.fights.filter(f => f.result === 'gave up a cheese').length }, armiesEmptied: r.emptied, ratsPlayed: g.phase === 'over' ? r.played : undefined, mysteryCards: r.mystery, cheeseAfterEachTurn: { order: g.players.map(p => p.name), turns: r.cheese }, turnLog: r.turns, fightLog: g.phase === 'over' ? r.fights : r.fights.slice(0, g.fight ? -1 : undefined).map(({ seen, ...f }) => (seen ? { ...f, send: seen[0], defend: seen[1] } : { ...f, send: f.send.length + ' rats' })) };      // until the end, rats that never fought stay secret
}
function summary(g) { const r = g.rec, f = r.fights.filter(x => 'won' in x); return { minutes: Math.max(1, Math.round((g.ended - g.started) / 60000)), turns: g.turns, half: r.half && r.half.player, fights: f.length, won: f.filter(x => x.won).length, gave: r.fights.length - f.length }; }

// ---------- what one player is allowed to see ----------
function view(room, seat) {
  const g = room.game, me = E.byId(g, seat.id), ask = E.askFor(g, me.id), f = g.fight, over = g.phase === 'over', V = modeOf(room).V;
  if (V) {
    const v = V.view(g, me, ask, { version: VERSION, code: room.code, you: me.id, phase: g.phase, step: g.step, turn: g.turn, turns: g.turns, winner: g.winner, players: g.players.map(p => { const s = seatOf(room, p.id); return { id: p.id, name: p.name, bot: p.bot, online: p.bot || !!(s && s.socket) }; }),
      left: room.deadline ? Math.max(0, room.deadline - Date.now()) : null, total: room.total || null, waiting: g.asks.filter(a => !a.done && !a.optional).map(a => a.who), change: !ask && !over && !!E.changeable(g, me.id), feedAt: seat.fed || 0, feed: g.feed.slice(seat.fed || 0) });
    seat.fed = g.feed.length; return v;
  }
  const v = {
    version: VERSION, code: room.code, you: me.id, phase: g.phase, step: g.step, turn: g.turn, turns: g.turns, deck: g.deck.length, discard: g.discard.map(c => c.k), mods: g.t && !['over', 'setup'].includes(g.phase) ? Object.keys(g.t.mods).filter(k => g.t.mods[k]).map(k => MOD[k]) : [], goal: cfg.winCheese,
    players: g.players.map(p => { const s = seatOf(room, p.id); return { id: p.id, name: p.name, bot: p.bot, online: p.bot || !!(s && s.socket), cheese: p.cheese, hand: p.hand.length, siesta: p.siesta, grudge: p.grudge, army: p.army.map(c => ({ id: c.id, k: c.k })) }; }),
    hand: me.hand.map(c => ({ id: c.id, k: c.k, isNew: !!c.isNew })), show: g.show, winner: g.winner,
    left: room.deadline ? Math.max(0, room.deadline - Date.now()) : null, total: room.total || null, waiting: g.asks.filter(a => !a.done && !a.optional).map(a => a.who), change: !ask && !over && !!E.changeable(g, me.id),
    feedAt: seat.fed || 0, feed: g.feed.slice(seat.fed || 0), summary: over ? summary(g) : null,
  };
  seat.fed = g.feed.length;
  if (ask) {
    const { check, now, done, ...rest } = ask; v.ask = rest;
    if (ask.type === 'turn') { const m = v.ask.menu = { ...ask.menu }; m.targets = {}; for (const q of g.players) if (q !== me) m.targets[q.id] = !q.cheese ? 'No cheese to steal' : q.siesta ? 'Having a siesta' : null; m.richest = E.most(g); }
  }
  if (f) {
    // Only the two fighting rats are open to everyone. The rest of a line is known to its owner alone (Lookout sees the attackers, Searchlight the defenders).
    const S = f.X && f.X.s, own = z => (z ? f.def : f.att) === me.id || (!z && f.scout && f.def === me.id) || (z && f.lit && f.att === me.id), front = z => (f.pair ? f.pair[z] : S[z].line[0]), known = (z, r) => own(z) || f.met[r.id];
    const face = (z, r, i) => (known(z, r) ? { id: r.id, k: r.k } : { id: 'q' + z + i }), gone = (z, r) => f.gone[z].some(x => x.id === r.id);
    const line = z => { const fr = front(z); return { front: fr ? { ...face(z, fr, 0), out: gone(z, fr) } : null, wait: S[z].line.filter(r => r !== fr).map((r, i) => face(z, r, i + 1)), gone: f.gone[z].filter(r => !fr || r.id !== fr.id).map((r, i) => ({ ...face(z, r, 'g' + i), how: r.how })), left: S[z].line.length }; };
    const sum = !!f.shown, dice = z => (S[z].dice && ['calls', 'roll', 'change', 'duel', 'end'].includes(f.stage) ? S[z].dice.map(d => ({ id: d.id, f: d.f, why: d.why, v: f.roll[z] ? d.v : null, was: d.was.map(w => w.why) })) : null);
    v.fight = { n: f.n, att: f.att, def: f.def, stage: f.stage, duel: f.duel, team: !S && own(0) ? f.team : null, count: f.count, notes: f.notes, roll: f.roll, shown: f.shown, result: f.result, sides: S ? [0, 1].map(z => ({ ...line(z), dice: dice(z), parts: sum && S[z].parts, sum: sum && S[z].sum, total: sum ? S[z].total : null, mult: sum && S[z].mult })) : null };
  }
  return v;
}
// The shared screen: a TV, tablet or laptop that shows the table and holds no seat. It gets what a stranger looking at the table could see: no hands, no line-ups, no bets before they are turned over.
const NOBODY = { id: null, hand: [], pile: [], lost: [], army: [] };
function screenView(room, sc) {
  const g = room.game, V = modeOf(room).V; if (!V) return null;
  const v = V.view(g, NOBODY, null, { version: VERSION, code: room.code, you: null, screen: true, phase: g.phase, step: g.step, turn: g.turn, turns: g.turns, winner: g.winner, players: g.players.map(p => { const s = seatOf(room, p.id); return { id: p.id, name: p.name, bot: p.bot, online: p.bot || !!(s && s.socket) }; }),
    left: room.deadline ? Math.max(0, room.deadline - Date.now()) : null, total: room.total || null, waiting: g.asks.filter(a => !a.done && !a.optional).map(a => a.who), change: false, feedAt: sc.fed, feed: g.feed.slice(sc.fed) });
  sc.fed = g.feed.length; return v;
}
const hostOf = room => (room.seats.find(s => !s.bot && s.socket) || {}).id;
function sendRoom(room) {
  const r = { code: room.code, host: hostOf(room), started: !!room.game, mode: room.mode, version: VERSION, screens: room.screens.length, players: room.seats.map(x => ({ id: x.id, name: x.name, bot: x.bot, online: x.bot || !!x.socket })), min: modeOf(room).cfg.minPlayers, max: modeOf(room).cfg.maxPlayers };
  for (const s of humans(room)) s.socket.emit('room', { ...r, you: s.id }); for (const c of room.screens) c.socket.emit('room', { ...r, you: null, screen: true });
}
function sendState(room) { for (const s of humans(room)) s.socket.emit('state', view(room, s)); for (const c of room.screens) { const v = screenView(room, c); if (v) c.socket.emit('state', v); } }
function close(room) { clear(room); delete rooms[room.code]; for (const c of room.screens.splice(0)) c.socket.emit('screenEnd', 'That table has closed.'); }

// ---------- time ----------
function clear(room) { for (const t of room.timers) clearTimeout(t); room.timers = []; }
function later(room, ms, fn) { const step = room.step; room.timers.push(setTimeout(() => { if (room.step !== step || !rooms[room.code]) return; try { fn(); } catch (e) { console.error(e); } }, Math.max(0, wait(ms)))); }
function useClock(room) { const g = room.game; if (room.turnFrom && g.t) { g.t.left = Math.max(modeOf(room).cfg.turnFloor, g.t.left - (Date.now() - room.turnFrom) * SPEED / 1000); } room.turnFrom = null; }

// Call after every change. Starts a new clock only when the game is waiting for something new.
function tick(room, force) {
  const g = room.game; if (!g) return;
  if (!humans(room).length) { clear(room); room.step = null; room.paused = true; return; }        // nobody watching: wait
  if (g.phase === 'over') { clear(room); room.step = g.step; room.deadline = room.total = null; return sendState(room); }
  if (g.step !== room.step || force) {
    clear(room); room.step = g.step; room.deadline = room.total = null; room.turnFrom = null;
    if (g.pause) { const f = g.fight, tv = room.screens.length > 0, c = modeOf(room).cfg, slow = tv || !f || [f.att, f.def].some(id => !E.byId(g, id).bot), extra = tv && f && g.pause >= 1500 ? (f.result ? c.showEnd : f.shown ? c.showDuel : 0) || 0 : 0; later(room, g.pause * (slow ? 1 : 0.65) + extra, () => { E.resume(g); tick(room); }); }
    else {
      const people = g.asks.filter(a => !a.done && !a.optional && !E.byId(g, a.who).bot);
      if (people.length) {
        const away = people.every(a => !seatOf(room, a.who).socket); let secs = Math.max(...people.map(a => (a.type === 'turn' ? Math.max(modeOf(room).cfg.turnFloor, g.t.left) : a.secs))); if (away) secs = Math.min(secs, OFFLINE_SECONDS);
        room.total = people[0].type === 'turn' ? modeOf(room).cfg.turnSeconds * 1000 : secs * 1000; room.deadline = Date.now() + wait(secs * 1000); if (people[0].type === 'turn') room.turnFrom = Date.now();
        later(room, secs * 1000 + 400, () => { useClock(room); for (const a of people) if (!a.done) auto(room, a, true); tick(room); });
      }
      g.asks.forEach((a, i) => { if (!a.done && !a.optional && E.byId(g, a.who).bot) later(room, ({ turn: 1300, roll: 700, defend: 2200, send: 2000, bet: 1500, lineup: 1500, place: 900 }[a.type] || 1200) + Math.random() * 700 + i * 60, () => { auto(room, a); tick(room); }); });
    }
  }
  sendState(room);
}
function auto(room, a, simple) {         // a computer player's answer, also used when somebody runs out of time
  const g = room.game, p = E.byId(g, a.who), err = E.answer(g, p.id, modeOf(room).B.answer(g, p, a, simple), a.id);
  if (err) { console.error('bot', a.type, a.why, err); for (const x of [{ do: 'draw' }, { do: 'stop' }, [], -1, a.able && a.able.slice(0, 1), a.opts && a.opts.slice(0, a.min).map(o => o.id)]) if (!E.answer(g, p.id, x, a.id)) break; }
  if (simple && !err) E.say(g, p.name + ' ran out of time.', 'time');
}

// ---------- rooms ----------
function addSeat(room, data, socket, bot) { const s = { id: 's' + crypto.randomBytes(4).toString('hex'), name: cleanName(room, data.name), token: bot ? null : String(data.token || '').slice(0, 64), bot: !!bot, socket: socket || null }; room.seats.push(s); return s; }
function addBot(room) { const free = BOT_NAMES.filter(n => !room.seats.some(s => s.name === n)); addSeat(room, { name: free[crypto.randomInt(free.length)] }, null, true); }
function start(room) { for (const s of [...room.seats, ...room.screens]) s.fed = 0; room.game = modeOf(room).E.newGame(room.seats); room.step = null; sendRoom(room); tick(room); }
function backToLobby(room) { clear(room); room.step = null; room.game = null; room.seats = room.seats.filter(s => s.bot && !s.token || s.socket); if (!humans(room).length) close(room); else sendRoom(room); }

io.on('connection', socket => {
  let room = null, seat = null, screen = null;
  const fail = m => socket.emit('oops', m);
  const attach = (r, s) => {
    if (s.socket && s.socket !== socket) { s.socket.emit('replaced'); s.socket.disconnect(true); }
    room = r; seat = s; s.socket = socket; s.fed = 0; clearTimeout(r.emptyTimer); clearTimeout(s.dropTimer);
    if (s.bot && r.game) { s.bot = false; const p = E.byId(r.game, s.id); p.bot = false; E.say(r.game, p.name + ' is back.'); return true; } return false;
  };
  const back = (r, s) => { const took = attach(r, s); sendRoom(r); if (r.game) { const p = r.paused; r.paused = false; tick(r, p || took); } };
  const on = (name, fn) => socket.on(name, d => { try { fn(d && typeof d === 'object' ? d : {}); } catch (e) { console.error(name, e); fail('Something went wrong. Try that again.'); } });
  const find = d => rooms[String(d.code || '').toUpperCase().trim()], mine = (r, d) => r && d.token && r.seats.find(s => s.token === String(d.token).slice(0, 64));

  const create = d => { const r = { code: newCode(), mode: cleanMode(d.mode), seats: [], screens: [], game: null, timers: [] }; rooms[r.code] = r; attach(r, addSeat(r, d, socket)); };
  on('create', d => { if (room || screen) return; create(d); sendRoom(room); });
  on('solo', d => { if (room || screen) return; create(d); for (let i = 0; i < 3; i++) addBot(room); start(room); });
  on('join', d => {
    if (room || screen) return; const r = find(d); if (!r) return fail('No table with that code. Check it and try again.');
    const old = mine(r, d); if (old) return back(r, old);
    if (r.game) return fail('That game has already started.'); if (r.seats.length >= modeOf(r).cfg.maxPlayers) return fail('That table is full.');
    attach(r, addSeat(r, d, socket)); sendRoom(r);
  });
  on('rejoin', d => { if (room || screen) return; const r = find(d), s = mine(r, d); if (!s) return socket.emit('rejoinFail'); back(r, s); });
  on('screen', d => {
    if (room || screen) return; const r = find(d); if (!r) return socket.emit('screenEnd', 'No table with that code. Check it and try again.'); if (r.screens.length >= 4) return socket.emit('screenEnd', 'That table already has four shared screens.');
    screen = { socket, fed: 0, room: r }; r.screens.push(screen); sendRoom(r); const v = r.game && screenView(r, screen); if (v) socket.emit('state', v);
  });
  on('addBot', () => { if (room && !room.game && room.seats.length < modeOf(room).cfg.maxPlayers) { addBot(room); sendRoom(room); } });
  on('removeBot', d => { if (room && !room.game) { room.seats = room.seats.filter(s => !(s.bot && s.id === d.id)); sendRoom(room); } });
  on('mode', d => { if (!room || room.game) return; const m = cleanMode(d.mode); if (room.seats.length > MODES[m].cfg.maxPlayers) return fail('That game is for ' + MODES[m].cfg.maxPlayers + ' players at most.'); room.mode = m; sendRoom(room); });
  on('start', () => { if (!room || room.game) return; if (room.seats.length < cfg.minPlayers) return fail('You need at least ' + cfg.minPlayers + ' players. Add a computer player.'); start(room); });
  on('again', () => { if (room && room.game && room.game.phase === 'over') backToLobby(room); });
  on('botify', d => { const s = room && room.game && seatOf(room, d.id); if (!s || s.bot || s.socket) return; s.bot = true; const p = E.byId(room.game, s.id); p.bot = true; E.say(room.game, 'A computer player takes over for ' + p.name + ' until they come back.'); tick(room, true); });
  on('act', d => {
    if (!room || !room.game) return; const g = room.game, a = E.askFor(g, seat.id); if (!a || (d.ask && d.ask !== a.id)) return sendState(room);
    const err = E.answer(g, seat.id, d.v, a.id); if (err) return fail(err); if (a.type === 'turn') useClock(room); tick(room);
  });
  on('change', () => { if (room && room.game && E.reopen(room.game, seat.id)) tick(room); });
  function gone(leaving) {
    if (!room || !seat || seat.socket !== socket) { room = seat = null; return; }
    const r = room, s = seat; room = seat = null; s.socket = null;
    if (!r.game) {
      const drop = () => { if (s.socket || r.game) return; r.seats = r.seats.filter(x => x !== s); if (!r.seats.some(x => !x.bot)) close(r); else sendRoom(r); };
      if (leaving) drop(); else { s.dropTimer = setTimeout(drop, LOBBY_GRACE_MS); sendRoom(r); } return;
    }
    if (leaving && !s.bot && r.game.phase !== 'over') { s.bot = true; E.byId(r.game, s.id).bot = true; E.say(r.game, s.name + ' left. A computer player takes over.'); }
    if (!humans(r).length) r.emptyTimer = setTimeout(() => close(r), EMPTY_ROOM_MS);
    tick(r, leaving);
  }
  on('leave', () => { gone(true); socket.emit('left'); });
  socket.on('disconnect', () => { if (screen) { const r = screen.room; r.screens = r.screens.filter(c => c !== screen); screen = null; if (rooms[r.code]) sendRoom(r); return; } gone(false); });
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => console.log('Grab ’Em v' + VERSION + ' on port ' + PORT));
