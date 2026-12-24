// Every number you may want to change after a playtest is here.
'use strict';
module.exports = {
  minPlayers: 3, maxPlayers: 6,
  startCheese: 5, winCheese: 9,
  openingHand: 8, openingArmy: 3,
  armyMax: 5, bigBurrowExtra: 2,
  attackers: 2,             // rats you may send (the General allows three)
  smallArmy: 3,             // with fewer rats than this, you play two
  refill: 2,                // rats played at once when your army is empty
  pairSteals: 2, tripleSteals: 3,
  robbedDieOnAttack: true,  // false: the Robbed die only helps you defend
  drawInsteadOfAttack: 1,
  bankCheeseCards: 4,
  // seconds
  setupSeconds: 120, turnSeconds: 60, turnFloor: 20, defendSeconds: 30, choiceSeconds: 30, rollSeconds: 12,
};
