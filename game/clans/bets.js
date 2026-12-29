// How each bet card is checked. A check without a card in cards.js is simply not used.
// r = { won, fled, gave, sent: [a, d], lost: [a, d], ties, traps, backup, stole, duels: [{ a, b (totals), win, pa, pb (place in line), da, db (dice), blast }] }
'use strict';
const { bets } = require('./cards');
const any = (r, f) => r.duels.some(d => !d.blast && f(d)), tot = f => r => any(r, d => f(d.a) || f(d.b)), gap = f => r => any(r, d => f(Math.abs(d.a - d.b))), nth = (i, w) => r => !!r.duels[i] && !r.duels[i].blast && r.duels[i].win === w;
const rat = (side, place, n) => r => any(r, d => (side ? d.pb : d.pa) === place && (side ? d.b : d.a) >= n), pair = L => new Set(L).size < L.length;
function streak(r) { let m = 0, n = 0, last = null; for (const d of r.duels) { const k = d.blast ? null : (d.win ? 'a' + d.pa : 'b' + d.pb); n = k && k === last ? n + 1 : k ? 1 : 0; last = k; m = Math.max(m, n); } return m; }
const CHECK = {
  'The attacker wins the 1st duel': nth(0, true), 'The defender wins the 1st duel': nth(0, false),
  'The attacker wins the 2nd duel': nth(1, true), 'The defender wins the 2nd duel': nth(1, false),
  'The attacker wins the 3rd duel': nth(2, true), 'The defender wins the 3rd duel': nth(2, false),
  'The attacker wins without losing a rat': r => r.won && !r.gave && !r.lost[0], 'The defender holds without losing a rat': r => !r.won && !r.lost[1],
  'Whoever loses the 1st duel wins the fight': r => !!r.duels[0] && !r.duels[0].blast && !r.gave && !r.fled && r.duels[0].win !== r.won,
  'Both sides lose a rat': r => r.lost[0] > 0 && r.lost[1] > 0, 'Four rats or more are beaten': r => r.lost[0] + r.lost[1] >= 4,
  'Exactly 3 duels': r => r.duels.length === 3, '4 duels or more': r => r.duels.length >= 4, '5 duels or more': r => r.duels.length >= 5,
  'The attacker’s 2nd rat fights': r => r.duels.some(d => d.pa === 1), 'The attacker’s 3rd rat fights': r => r.duels.some(d => d.pa === 2), 'The defender’s 3rd rat fights': r => r.duels.some(d => d.pb === 2),
  'The attacker’s 1st rat totals 13 or more': rat(0, 0, 13), 'The attacker’s 2nd rat totals 10 or more': rat(0, 1, 10), 'The defender’s 1st rat totals 11 or more': rat(1, 0, 11), 'The defender’s 2nd rat totals 10 or more': rat(1, 1, 10), 'The defender’s 3rd rat totals 8 or more': rat(1, 2, 8),
  'A total of exactly 7': tot(n => n === 7), 'A total of exactly 9': tot(n => n === 9), 'A total of exactly 11': tot(n => n === 11), 'A total of exactly 13': tot(n => n === 13), 'A total of exactly 15': tot(n => n === 15),
  'A total of 15 or more': tot(n => n >= 15), 'A total of 17 or more': tot(n => n >= 17), 'A total of 20 or more': tot(n => n >= 20), 'A total of 2 or less': tot(n => n <= 2), 'A total of 0': tot(n => n === 0),
  'The attacker wins the 1st duel by 3 or more': r => !!r.duels[0] && !r.duels[0].blast && r.duels[0].win && r.duels[0].a - r.duels[0].b >= 3, 'Both sides lose two rats or more': r => r.lost[0] > 1 && r.lost[1] > 1, 'A duel won by 9 or more': gap(n => n >= 9),
  'A tie': r => r.ties > 0, 'A duel won by exactly 1': gap(n => n === 1), 'A duel won by 8 or more': gap(n => n >= 8), 'A duel won by 12 or more': gap(n => n >= 12),
  'One rat wins 2 duels in a row': r => streak(r) >= 2, 'One rat wins 3 duels in a row': r => streak(r) >= 3,
  'A rat rolls the same number on two dice': r => any(r, d => pair(d.da) || pair(d.db)), 'Somebody rolls an 8': r => any(r, d => [...d.da, ...d.db].includes(8)), 'Both fighting rats roll a 1 in the same duel': r => any(r, d => d.da.includes(1) && d.db.includes(1)),
  'A trap goes off': r => r.traps > 0, 'A backup rat joins': r => r.backup > 0, 'The attacker goes home early': r => r.fled, 'The defender gives up': r => r.gave, 'The attacker steals 5 or more by winning': r => r.won && !r.gave && r.stole >= 5,
};
// These can only be known when the fight is over. All others are true for good the moment they happen.
const LATE = new Set(['The attacker wins without losing a rat', 'The defender holds without losing a rat', 'Whoever loses the 1st duel wins the fight', 'Exactly 3 duels', 'The attacker goes home early', 'The defender gives up', 'The attacker steals 5 or more by winning']);
const names = Object.keys(CHECK);
module.exports = { CHECK, names, LATE, early: (i, r) => !LATE.has(bets[i].t) && !!CHECK[bets[i].t](r), won: (i, r) => !!CHECK[bets[i].t](r) };
for (const b of bets) if (!CHECK[b.t]) throw new Error('no check for bet: ' + b.t);
