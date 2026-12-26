// Every number you may want to change after a playtest is here.
'use strict';
module.exports = {
  minPlayers: 3, maxPlayers: 6,
  startCheese: 5, winCheese: 9,
  openingHand: 8, openingArmy: 3, lastBonus: 1,   // whoever plays last starts with one more rat, which makes up for going last
  fighters: 3,              // the most rats either side may send to a fight
  drawRats: 1,              // each turn you draw until you have this many new rats
  playRats: 1,              // how many rats you may play each turn
  smallArmy: 3, playSmall: 2, // with fewer rats than this, you may play this many
  refill: 3,                // rats played at once when your army is empty
  retreat: 1,               // 1: the attacker may go home after any duel
  attackAgain: 0,           // 1: an attacker who loses a fight may attack again
  mostPerTurn: 3,           // nobody takes more cheese than this in one turn, so nobody can win on turn one
  maxSteal: 2,              // a successful attack steals 1 cheese for each attacker still standing, up to this many
  lossDice: 1,              // extra D6s for your first defender for each rat you lost defending, until your next turn starts
  drawInsteadOfAttack: 1,
  undos: 5,                 // how many times a player may press Undo each turn
  photoFinish: 2,           // what the Photo Finish card adds to your attack total
  botTries: 30,             // practice fights a computer player imagines for each possible attack
  // seconds
  setupSeconds: 120, turnSeconds: 60, turnFloor: 20, defendSeconds: 30, choiceSeconds: 30, rollSeconds: 12,
};
