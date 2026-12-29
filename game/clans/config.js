// "Clans and bets": every number you may want to change after a playtest is here.
'use strict';
module.exports = {
  minPlayers: 3, maxPlayers: 8,
  rounds: { 3: 6, 4: 5, 5: 4, 6: 3, 7: 3, 8: 2 },
  startCheese: { 3: 15 }, startUsual: 12, lastExtra: 0,       // extra cheese for the last player: seats are even without it
  deal: { 7: 8, 8: 8 }, dealUsual: 9,                         // the cards that are yours from the start
  handFirst: 9,             // round 1: everybody holds all the cards they were dealt
  hand: 6,                  // from round 2: cards drawn from your own pile. New rats only ever come from paying (or from an ability)
  free: 3,                  // your army is filled up to this many rats for free
  cap: 6,                   // the most rats in an army
  ratPrice: 1, cardPrice: 1,
  fighters: 3,
  stealBase: 2,             // a won attack steals this, and 1 more for each attacker still standing
  giveUp: 5,                // what the attacker steals if the defender gives up
  bonus: 3,                 // Chain, Revenge and Backup
  backupNeeds: 2,           // Water rats in the army
  betCards: 2, bet: 1,
  undos: 5, botTries: 24,
  // seconds
  setupSeconds: 120, roundSeconds: 45, turnSeconds: 45, turnFloor: 20, defendSeconds: 45, betSeconds: 25, choiceSeconds: 30, rollSeconds: 12,
  // milliseconds added when a shared screen is connected, so its fight show can finish
  showDuel: 1100, showEnd: 1000,
};
