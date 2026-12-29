// "Clans and bets": 80 rat cards (78 different rats, 16 cards for each clan) and the bet cards. The text here is what players read.
// atk and def are [number of dice, sides]. a and d are what a rat is worth to computer players, attacking and defending.
// The other fields switch abilities on: two = counts twice for its clan, spoil = what the enemy loses while it waits, ties = wins ties (1 attacking, 2 defending, 3 both),
// home = goes back to the army when beaten, low = re-rolls its 1s and 2s, flip, fire, grab, plus, draw, trap.
(function (root) {
const clans = {
  Water: { name: 'Backup', short: 'Backup.', text: 'With 2 Water rats in your army, one rat from home can replace a beaten one, with +3.', long: 'If you have 2 Water rats in your army when the fight starts: once a fight, when one of your rats is beaten, another rat from home may join at the back of the line. It gets +3. It can be any rat.' },
  Tree: { name: 'Chain', short: 'Chain.', text: '+3 for each Tree rat waiting behind it.', long: '+3 for each Tree rat waiting behind it. Strong early in a fight.' },
  Burrow: { name: 'Dig', short: 'Dig.', text: 'You may add a D6 for each other Burrow rat you sent. But a 1 makes the total 0.', long: 'After rolling, before the enemy rolls, you may roll another D6 and add it. One dig for each other Burrow rat you sent. If you dig up a 1, the total is 0.' },
  Grave: { name: 'Revenge', short: 'Revenge.', text: '+3 for each Grave rat of yours already beaten in this fight.', long: '+3 for each of your Grave rats already beaten in this fight. Strong late in a fight.' },
  Scavengers: { name: 'Forage', short: 'Forage.', text: '1 cheese at the start of each round.', long: 'Every Scavenger in your army brings you 1 cheese at the start of a round.' },
};
const rats = {
  "Shoal Rat": {"clan":"Water","atk":[2,6],"def":[1,8],"mech":1,"when":"","text":"Counts as two Water rats.","art":"shoal-rat","a":26,"d":34,"two":1},
  "Drencher": {"clan":"Water","atk":[2,6],"def":[2,6],"mech":1,"when":"Waiting.","text":"The enemy gets −1.","art":"drencher","a":24,"d":19,"spoil":1},
  "Undertow": {"clan":"Water","atk":[1,6],"def":[1,8],"mech":1,"when":"Trap!","text":"Hide it behind another rat. When it steps up, its first enemy’s highest die counts as 0.","art":"undertow","a":-35,"d":-4,"trap":"zero"},
  "Slippery": {"clan":"Water","atk":[2,8],"def":[2,6],"mech":1,"when":"Beaten.","text":"It goes back to your army.","art":"slippery","a":34,"d":-9,"home":1},
  "Plus One": {"clan":"Water","atk":[2,6],"def":[2,6],"mech":1,"when":"When played.","text":"Play another rat free.","art":"plus-one","a":-6,"d":-5,"plus":1},
  "Pickpocket": {"clan":"Water","atk":[2,8],"def":[2,6],"mech":1,"when":"Attacking.","text":"If you win and it is still standing, steal 1 extra cheese.","art":"pickpocket","a":69,"d":5,"grab":1},
  "Twin Fangs": {"clan":"Water","atk":[2,8],"def":[2,6],"mech":1,"when":"Attacking.","text":"If its two dice match, +4.","art":"twin-fangs","a":61,"d":15},
  "Coffee Rat": {"clan":"Water","atk":[2,8],"def":[2,6],"mech":1,"when":"Attacking.","text":"If you win and it is still standing, you may attack once more this turn.","art":"coffee-rat","a":41,"d":13},
  "Bin Lid": {"clan":"Water","atk":[2,6],"def":[2,6],"mech":1,"when":"Defending.","text":"The enemy’s dice count as 5 at most.","art":"bin-lid","a":-5,"d":22},
  "Blind Mouse": {"clan":"Water","atk":[1,8],"def":[2,6],"mech":1,"when":"When played.","text":"Your other Blind Mice join free.","art":"blind-mouse","a":-49,"d":-2,"copies":3},
  "Big Unit": {"clan":"Water","atk":[2,8],"def":[2,8],"mech":1,"when":"","text":"Just very large.","art":"big-unit","a":43,"d":60},
  "Dead Heat": {"clan":"Water","atk":[2,6],"def":[2,6],"mech":1,"when":"","text":"Wins ties, attacking and defending.","art":"photo-finish","a":14,"d":10,"ties":3},
  "Lighthouse": {"clan":"Water","atk":[1,8],"def":[2,6],"mech":1,"when":"At home.","text":"You see the attackers and their order before you choose who defends.","art":"searchlight","a":-7,"d":15},
  "Second Wave": {"clan":"Water","atk":[2,6],"def":[1,8],"mech":1,"when":"Fighting.","text":"Re-roll its 1s and 2s once.","art":"do-over","a":23,"d":-26,"low":1},
  "Canopy Crew": {"clan":"Tree","atk":[1,6],"def":[1,6],"mech":1,"when":"Waiting.","text":"Counts as two Tree rats.","art":"canopy-crew","a":-23,"d":-37,"two":1},
  "Drill Sergeant": {"clan":"Tree","atk":[2,6],"def":[1,8],"mech":1,"when":"When played.","text":"Your next extra rat this round is free.","art":"drill-sergeant","a":19,"d":-66},
  "Swooper": {"clan":"Tree","atk":[2,6],"def":[1,8],"mech":1,"when":"Attacking.","text":"Wins ties.","art":"swooper","a":19,"d":-59,"ties":1},
  "Nip": {"clan":"Tree","atk":[2,6],"def":[1,8],"mech":1,"when":"When played.","text":"Find Tuck in the shared deck or your own pile and take it.","art":"nip","a":-2,"d":-58},
  "Tuck": {"clan":"Tree","atk":[2,6],"def":[2,6],"mech":1,"when":"When played.","text":"Find Nip in the shared deck or your own pile and take it.","art":"tuck","a":-7,"d":7},
  "Sniper": {"clan":"Tree","atk":[1,6],"def":[1,6],"mech":0,"when":"Waiting.","text":"The enemy gets −2.","art":"sniper","a":44,"d":7,"spoil":2},
  "Long Shot": {"clan":"Tree","atk":[2,6],"def":[1,8],"mech":1,"when":"Fighting.","text":"Re-roll its 1s and 2s once.","art":"long-shot","a":64,"d":-55,"low":1},
  "Acrobat": {"clan":"Tree","atk":[1,8],"def":[2,6],"mech":0,"when":"Fighting.","text":"You may turn one of its dice to the opposite side.","art":"acrobat","a":-40,"d":49,"flip":1},
  "Copycat": {"clan":"Tree","atk":[1,6],"def":[1,6],"mech":1,"when":"Fighting.","text":"It rolls the same dice as its enemy.","art":"copycat","a":3,"d":9},
  "Hit and Run": {"clan":"Tree","atk":[3,8],"def":[0,8],"mech":0,"when":"","text":"Can’t defend. <b>Attacking.</b> Wins ties.","art":"hit-and-run","a":193,"d":-60,"ties":1},
  "Diva": {"clan":"Tree","atk":[3,8],"def":[2,8],"mech":0,"when":"Fighting.","text":"She must go last. Anywhere else, or alone, she rolls one D6.","art":"diva","a":25,"d":-36},
  "Hammock": {"clan":"Tree","atk":[1,8],"def":[2,6],"mech":1,"when":"Waiting.","text":"The enemy gets −1.","art":"siesta","a":-10,"d":25,"spoil":1},
  "Switcheroo": {"clan":"Tree","atk":[1,8],"def":[2,6],"mech":1,"when":"Fighting.","text":"You may turn one of its dice to the opposite side.","art":"rat-swap","a":-13,"d":110,"flip":1},
  "Open House": {"clan":"Tree","atk":[1,8],"def":[2,6],"mech":1,"when":"When played.","text":"Play another rat free.","art":"open-season","a":-55,"d":-4,"plus":1},
  "Recruiter": {"clan":"Tree","atk":[2,6],"def":[1,8],"mech":1,"when":"When played.","text":"Take the top card of the shared deck.","art":"recruitment-day","a":6,"d":-55},
  "Diplomat": {"clan":"Every clan","atk":[1,8],"def":[1,8],"mech":0,"when":"","text":"Counts as a rat of every clan.","art":"diplomat","a":11,"d":12},
  "Digger": {"clan":"Burrow","atk":[1,8],"def":[2,6],"mech":1,"when":"","text":"Re-roll the first 1 it digs up.","art":"digger","a":-57,"d":-3},
  "Tunneller": {"clan":"Burrow","atk":[2,6],"def":[2,6],"mech":1,"when":"Attacking first.","text":"It digs past the first defender, who goes home, unless that is the only one.","art":"tunneller","a":26,"d":-7},
  "Firecracker": {"clan":"Burrow","atk":[1,8],"def":[2,6],"mech":1,"when":"Fighting.","text":"On its highest number, roll again and add both.","art":"firecracker","a":-29,"d":25,"fire":1},
  "Berserker": {"clan":"Burrow","atk":[1,6],"def":[1,6],"mech":0,"when":"Fighting.","text":"Double its die. Once it has won a duel, triple it.","art":"berserker","a":-14,"d":-6},
  "Gambler": {"clan":"Burrow","atk":[1,8],"def":[1,8],"mech":0,"when":"Fighting.","text":"Before rolling, call its number. Within 1? Double its total. Exactly right? Triple it.","art":"gambler","a":-48,"d":-25},
  "Loaded Dice": {"clan":"Burrow","atk":[1,6],"def":[1,8],"mech":0,"when":"Fighting or waiting.","text":"Your side’s 1s count as 6.","art":"loaded-dice","a":-6,"d":-22},
  "Big Burrow": {"clan":"Burrow","atk":[2,8],"def":[2,6],"mech":1,"when":"Beaten.","text":"Put a rat from your hand into your army.","art":"big-burrow","a":33,"d":-9},
  "Shrinker": {"clan":"Burrow","atk":[1,6],"def":[1,8],"mech":0,"when":"Defending.","text":"Whatever the enemy’s dice, it rolls just one D6.","art":"shrinker","a":-83,"d":27},
  "Sapper": {"clan":"Burrow","atk":[2,8],"def":[2,6],"mech":1,"when":"In your line.","text":"Enemy traps don’t go off.","art":"sapper","a":45,"d":-20},
  "Landmine": {"clan":"Burrow","atk":[2,6],"def":[1,8],"mech":0,"when":"Trap!","text":"Hide it behind another rat. When it steps up, both rats are beaten before anyone rolls.","art":"landmine","a":-31,"d":-6,"trap":"boom"},
  "Cheese Trap": {"clan":"Burrow","atk":[1,8],"def":[2,6],"mech":1,"when":"Trap!","text":"Hide it behind another rat. When it steps up, the other player gives you 1 cheese.","art":"cheese-trap","a":-8,"d":50,"trap":"pay"},
  "Hoarder": {"clan":"Burrow","atk":[2,6],"def":[2,6],"mech":1,"when":"When played.","text":"Draw two cards from your pile.","art":"hoarder","a":-4,"d":-15,"draw":2},
  "Blackout": {"clan":"Burrow","atk":[1,6],"def":[2,6],"mech":0,"when":"Trap!","text":"Hide it behind another rat. When it steps up, its first enemy’s highest die counts as 0.","art":"blackout","a":-51,"d":32,"trap":"zero"},
  "High Roller": {"clan":"Burrow","atk":[1,8],"def":[2,6],"mech":1,"when":"Fighting.","text":"On its highest number, roll again and add both.","art":"high-stakes","a":-65,"d":15,"fire":1},
  "Growth Spurt": {"clan":"Burrow","atk":[1,8],"def":[2,6],"mech":1,"when":"Fighting.","text":"+4 once it has won a duel.","art":"growth-spurt","a":-42,"d":14},
  "Most Wanted": {"clan":"Burrow","atk":[2,6],"def":[2,6],"mech":1,"when":"Attacking.","text":"If you win and it is still standing, steal 1 extra cheese.","art":"wanted","a":12,"d":-16,"grab":1},
  "Ghost": {"clan":"Grave","atk":[2,6],"def":[1,8],"mech":0,"when":"Beaten.","text":"It haunts the rat that beat it: −4 for the rest of the fight.","art":"ghost","a":16,"d":-9},
  "Martyr": {"clan":"Grave","atk":[2,6],"def":[2,6],"mech":1,"when":"Beaten.","text":"Counts as two Grave rats.","art":"martyr","a":-11,"d":-23,"two":1},
  "Kamikaze": {"clan":"Grave","atk":[3,8],"def":[3,8],"mech":0,"when":"Fighting.","text":"It is beaten after its first duel, win or lose. Medic can’t save it.","art":"kamikaze","a":-47,"d":1},
  "Medic": {"clan":"Grave","atk":[2,6],"def":[2,6],"mech":0,"when":"Waiting.","text":"Once a fight, if the rat in front of it is beaten, that rat goes to the back of the line instead.","art":"medic","a":23,"d":23},
  "Grave Robber": {"clan":"Grave","atk":[2,8],"def":[2,6],"mech":1,"when":"Fighting.","text":"Rats it beats become yours to keep.","art":"grave-robber","a":37,"d":-24},
  "Underdog": {"clan":"Grave","atk":[2,6],"def":[2,6],"mech":1,"when":"","text":"Its Revenge counts double.","art":"underdog","a":18,"d":24},
  "Kingslayer": {"clan":"Grave","atk":[2,8],"def":[2,6],"mech":1,"when":"Attacking.","text":"It can only attack a player with the most cheese.","art":"kingslayer","a":37,"d":-29},
  "Snare": {"clan":"Grave","atk":[2,6],"def":[2,6],"mech":0,"when":"Trap!","text":"Hide it behind another rat. When it steps up, its first enemy’s total is halved.","art":"snare","a":6,"d":26,"trap":"half"},
  "Mind Reader": {"clan":"Grave","atk":[1,8],"def":[2,6],"mech":1,"when":"Defending.","text":"Before they roll, guess the enemy’s total. Within 2? Halve it.","art":"mind-reader","a":-79,"d":68},
  "Slugger": {"clan":"Grave","atk":[2,8],"def":[2,6],"mech":1,"when":"Beaten.","text":"It goes back to your army.","art":"slugger","a":51,"d":-1,"home":1},
  "Getaway Driver": {"clan":"Grave","atk":[2,8],"def":[2,8],"mech":0,"when":"Attacking.","text":"If you win before it has to fight, steal 1 extra cheese.","art":"getaway-driver","a":26,"d":36},
  "Double Down": {"clan":"Grave","atk":[2,8],"def":[2,6],"mech":1,"when":"Defending.","text":"You may double down before the fight. Win: take 2 cheese from them. Lose: they steal 1 extra.","art":"double-down","a":28,"d":-3},
  "Zombie": {"clan":"Grave","atk":[2,6],"def":[2,6],"mech":1,"when":"Beaten.","text":"It goes back to your army.","art":"back-from-the-dead","a":-21,"d":-24,"home":1},
  "Brawler": {"clan":"Grave","atk":[2,8],"def":[2,6],"mech":1,"when":"","text":"Nothing fancy. It just hits things.","art":"free-for-all","a":47,"d":-4},
  "Night Shift": {"clan":"Grave","atk":[2,6],"def":[2,8],"mech":1,"when":"Defending.","text":"Wins ties.","art":"night-raid","a":-26,"d":42,"ties":2},
  "Nine Lives": {"clan":"Grave","atk":[2,6],"def":[1,8],"mech":0,"when":"Beaten.","text":"Once a fight, it goes to the back of the line instead.","art":"cat","a":2,"d":-70},
  "General": {"clan":"Scavengers","atk":[1,8],"def":[1,8],"mech":1,"when":"At home.","text":"Your first attacker gets +3.","art":"general","a":114,"d":-42},
  "Shield Captain": {"clan":"Scavengers","atk":[1,8],"def":[2,6],"mech":1,"when":"At home.","text":"Your first defender gets +3.","art":"shield-captain","a":-25,"d":68},
  "Old Boiler": {"clan":"Scavengers","atk":[0,6],"def":[2,6],"mech":1,"when":"At home.","text":"Your last defender, or your only one, rolls an extra D6. It can’t attack: fast asleep.","art":"old-boiler","a":-35,"d":41},
  "Vault Keeper": {"clan":"Scavengers","atk":[1,8],"def":[2,6],"mech":1,"when":"At home.","text":"Rivals steal 2 less cheese from you.","art":"vault-keeper","a":-28,"d":71},
  "Doorman": {"clan":"Scavengers","atk":[1,6],"def":[1,6],"mech":1,"when":"At home.","text":"Fights against you are two rats a side at most.","art":"doorman","a":-33,"d":-51},
  "Lookout": {"clan":"Scavengers","atk":[2,8],"def":[2,8],"mech":1,"when":"When played.","text":"Look at the top 3 cards of the shared deck and take one.","art":"lookout","a":-4,"d":-1},
  "Stone Wall": {"clan":"Scavengers","atk":[2,8],"def":[2,8],"mech":1,"when":"Defending alone.","text":"+4.","art":"stone-wall","a":0,"d":0},
  "Loner": {"clan":"Scavengers","atk":[2,6],"def":[2,8],"mech":1,"when":"","text":"Wins ties, attacking and defending.","art":"loner","a":-34,"d":23,"ties":3},
  "Bouncer": {"clan":"Scavengers","atk":[1,8],"def":[2,8],"mech":1,"when":"Defending.","text":"Wins ties.","art":"bouncer","a":-89,"d":25,"ties":2},
  "Miser": {"clan":"Scavengers","atk":[2,8],"def":[2,8],"mech":1,"when":"","text":"Counts as two Scavengers.","art":"miser","a":12,"d":21,"two":1},
  "Spy": {"clan":"Scavengers","atk":[2,8],"def":[2,8],"mech":1,"when":"When played.","text":"Take a random card from a rival’s hand. It is yours to keep.","art":"spy","a":2,"d":12},
  "Small Fry": {"clan":"Scavengers","atk":[1,6],"def":[1,6],"mech":1,"when":"In your army.","text":"If all your other rats use only D6, all your rats get +3.","art":"small-fry","a":-28,"d":-40},
  "Bin Diver": {"clan":"Scavengers","atk":[2,6],"def":[2,6],"mech":1,"when":"Waiting.","text":"The enemy gets −1.","art":"bin-diver","a":-21,"d":-22,"spoil":1},
  "Leftovers": {"clan":"Scavengers","atk":[2,6],"def":[2,6],"mech":1,"when":"When played.","text":"Draw two cards from your pile.","art":"leftovers","a":-68,"d":-58,"draw":2},
  "Trolley Rat": {"clan":"Scavengers","atk":[2,6],"def":[2,6],"mech":1,"when":"Attacking.","text":"If you win and it is still standing, steal 1 extra cheese.","art":"trolley-rat","a":-19,"d":-62,"grab":1},
  "Street Sweeper": {"clan":"Scavengers","atk":[2,8],"def":[2,6],"mech":1,"when":"Beaten.","text":"It goes back to your army.","art":"street-sweeper","a":0,"d":-50,"home":1}
};
// Bet cards: what must happen in the fight, and what a cheese on it wins. The number at the end is how often it came true in 6,658 computer fights.
// The checks are in bets.js.
const bets = [
  { t: 'The attacker wins the 1st duel', p: 1 },                      // 58%
  { t: 'The attacker wins the 2nd duel', p: 1 },                      // 48%
  { t: 'The defender’s 3rd rat fights', p: 1 },                       // 47%
  { t: 'A duel won by 8 or more', p: 1 },                             // 46%
  { t: 'Both sides lose a rat', p: 1 },                               // 44%
  { t: 'A total of exactly 7', p: 1 },                                // 43%
  { t: 'A total of exactly 9', p: 1 },                                // 43%
  { t: '4 duels or more', p: 1 },                                     // 42%
  { t: 'The defender wins the 1st duel', p: 1 },                      // 41%
  { t: 'Four rats or more are beaten', p: 1 },                        // 39%
  { t: 'A backup rat joins', p: 1 },                                  // 39%
  { t: 'A total of exactly 11', p: 1 },                               // 38%
  { t: 'Somebody rolls an 8', p: 1 },                                 // 38%
  { t: 'The attacker wins the 3rd duel', p: 1 },                      // 37%
  { t: 'A duel won by exactly 1', p: 1 },                             // 37%
  { t: 'One rat wins 3 duels in a row', p: 1 },                       // 37%
  { t: 'A total of 15 or more', p: 1 },                               // 35%
  { t: 'A total of 2 or less', p: 1 },                                // 34%
  { t: 'The defender wins the 2nd duel', p: 1 },                      // 33%
  { t: 'The attacker’s 3rd rat fights', p: 2 },                       // 30%
  { t: 'The attacker’s 1st rat totals 13 or more', p: 2 },            // 30%
  { t: 'The defender’s 1st rat totals 11 or more', p: 2 },            // 29%
  { t: 'The attacker steals 5 or more by winning', p: 2 },            // 28%
  { t: 'A total of exactly 13', p: 2 },                               // 27%
  { t: 'The defender wins the 3rd duel', p: 2 },                      // 26%
  { t: 'The attacker wins without losing a rat', p: 2 },              // 23%
  { t: 'Exactly 3 duels', p: 2 },                                     // 22%
  { t: 'The attacker’s 2nd rat totals 10 or more', p: 2 },            // 22%
  { t: 'The defender’s 3rd rat totals 8 or more', p: 2 },             // 22%
  { t: '5 duels or more', p: 3 },                                     // 21%
  { t: 'The defender holds without losing a rat', p: 3 },             // 20%
  { t: 'Whoever loses the 1st duel wins the fight', p: 3 },           // 19%
  { t: 'A tie', p: 3 },                                               // 19%
  { t: 'A trap goes off', p: 3 },                                     // 19%
  { t: 'The attacker goes home early', p: 3 },                        // 19%
  { t: 'The defender’s 2nd rat totals 10 or more', p: 3 },            // 18%
  { t: 'A total of exactly 15', p: 4 },                               // 17%
  { t: 'The defender gives up', p: 4 },                               // 16%
  { t: 'A total of 17 or more', p: 4 },                               // 15%
  { t: 'Both fighting rats roll a 1 in the same duel', p: 4 },        // 15%
  { t: 'A duel won by 12 or more', p: 4 },                            // 12%
];
const data = { rats, clans, bets };
if (typeof module !== 'undefined') module.exports = data; else root.CLANS = data;
})(this);
