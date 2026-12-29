// "Clans and bets": 80 rat cards (78 different rats, 16 cards for each clan) and the bet cards. The text here is what players read.
// atk and def are [number of dice, sides]. a and d are what a rat is worth to computer players, attacking and defending.
// The other fields switch abilities on: two = counts twice for its clan, spoil = what the enemy loses while it waits (raid: only when attacking), ties = wins ties (1 attacking, 2 defending, 3 both),
// home = goes back to the army when beaten, low = re-rolls its 1s and 2s, drag = what the enemy loses when this rat defends, lid = enemy dice count as 5 at most (2 defending, 3 always),
// curse = what the rat that beat it loses, boom = when defending and beaten with a die of this number or less, takes the winner with it, pay = cheese when beaten, flip, fire, grab, plus, draw. `trap` still works in the code but no rat uses it: Koko took traps out on 29 Dec.
(function (root) {
const clans = {
  Water: { name: 'Backup', short: 'Backup.', row: 'With 2 Water rats, a rat from home replaces a beaten one: +3 to its total.', text: 'With 2 Water rats in your army, a rat from home replaces a beaten one. +3 to its total.', long: 'If you have 2 Water rats in your army when the fight starts: once a fight, when one of your rats is beaten, another rat from home may join at the back of the line. It gets +3 to its total. It can be any rat.' },
  Tree: { name: 'Chain', short: 'Chain.', row: '+3 to its total for each Tree rat behind it.', text: '+3 to its total for each Tree rat waiting behind it.', long: '+3 to its total for each Tree rat waiting behind it. Strong early in a fight.' },
  Burrow: { name: 'Dig', short: 'Dig.', row: 'You may add a D6, but a 1 makes the total 0. One dig for each Burrow rat sent.', text: 'You may add a D6 to its total. But a 1 makes the total 0. One dig a fight for each Burrow rat you sent.', long: 'After rolling, before the enemy rolls, you may roll another D6 and add it to the total. If you dig up a 1, the total is 0. You have one dig for the whole fight for each Burrow rat you sent: send two, and you can dig twice.' },
  Grave: { name: 'Revenge', short: 'Revenge.', row: '+3 to its total for each Grave rat already beaten.', text: '+3 to its total for each Grave rat of yours already beaten in this fight.', long: '+3 to its total for each of your Grave rats already beaten in this fight. Strong late in a fight.' },
  Scavengers: { name: 'Forage', short: 'Forage.', row: '1 cheese each round.', text: '1 cheese at the start of each round.', long: 'Each Scavenger in your army brings you 1 cheese at the start of a round. Only Doorman brings none.' },
};
const rats = {
  "Shoal Rat": {"clan":"Water","atk":[1,8],"def":[1,8],"mech":1,"when":"","text":"Counts as two Water rats.","art":"shoal-rat","a":-16,"d":23,"two":1},
  "Drencher": {"clan":"Water","atk":[2,6],"def":[2,6],"mech":1,"when":"Waiting.","text":"The enemy gets −1 to its total.","art":"drencher","a":8,"d":23,"spoil":1},
  "Undertow": {"clan":"Water","atk":[2,6],"def":[1,8],"mech":1,"when":"Defending.","text":"The enemy gets −2 to its total.","art":"undertow","a":-17,"d":0,"drag":2},
  "Slippery": {"clan":"Water","atk":[2,8],"def":[2,6],"mech":1,"when":"Beaten.","text":"It goes back to your army.","art":"slippery","a":30,"d":-2,"home":1},
  "Plus One": {"clan":"Water","atk":[1,8],"def":[2,6],"mech":1,"when":"When played.","text":"Play another rat free.","art":"plus-one","a":-47,"d":-5,"plus":1},
  "Pickpocket": {"clan":"Water","atk":[2,8],"def":[2,6],"mech":1,"when":"Attacking.","text":"If you win and it is still standing, steal 1 extra cheese.","art":"pickpocket","a":65,"d":2,"grab":1},
  "Twin Fangs": {"clan":"Water","atk":[2,8],"def":[2,6],"mech":1,"when":"Attacking.","text":"If its two dice match, +4 to its total.","art":"twin-fangs","a":59,"d":-1},
  "Coffee Rat": {"clan":"Water","atk":[2,8],"def":[2,6],"mech":1,"when":"Attacking.","text":"If you win and it is still standing, you may attack once more this turn.","art":"coffee-rat","a":40,"d":-10},
  "Bin Lid": {"clan":"Water","atk":[2,6],"def":[2,6],"mech":1,"when":"Defending.","text":"The enemy’s dice count as 5 at most.","art":"bin-lid","a":-10,"d":10,"lid":2},
  "Blind Mouse": {"clan":"Water","atk":[1,8],"def":[2,6],"mech":1,"when":"When played.","text":"Your other Blind Mice join free.","art":"blind-mouse","a":-59,"d":-7,"copies":3},
  "Big Unit": {"clan":"Water","atk":[2,8],"def":[2,6],"mech":1,"when":"","text":"Just very large.","art":"big-unit","a":40,"d":-3},
  "Dead Heat": {"clan":"Water","atk":[2,6],"def":[2,6],"mech":1,"when":"","text":"Wins ties, attacking and defending.","art":"photo-finish","a":-2,"d":21,"ties":3},
  "Lighthouse": {"clan":"Water","atk":[1,8],"def":[2,6],"mech":1,"when":"At home.","text":"You see the attackers and their order before you choose who defends.","art":"searchlight","a":-24,"d":14},
  "Second Wave": {"clan":"Water","atk":[1,8],"def":[2,6],"mech":1,"when":"Fighting.","text":"Re-roll its 1s and 2s once.","art":"do-over","a":-52,"d":27,"low":1},
  "Canopy Crew": {"clan":"Tree","atk":[1,6],"def":[1,6],"mech":1,"when":"Waiting.","text":"Counts as two Tree rats.","art":"canopy-crew","a":-19,"d":-39,"two":1},
  "Drill Sergeant": {"clan":"Tree","atk":[2,6],"def":[2,6],"mech":1,"when":"When played.","text":"Your next extra rat this round is free.","art":"drill-sergeant","a":3,"d":0},
  "Swooper": {"clan":"Tree","atk":[2,6],"def":[1,8],"mech":1,"when":"Attacking.","text":"Wins ties.","art":"swooper","a":-18,"d":-51,"ties":1},
  "Nip": {"clan":"Tree","atk":[2,6],"def":[2,6],"mech":1,"when":"When played.","text":"Find Tuck in the shared deck or your own pile and take it.","art":"nip","a":4,"d":-8},
  "Tuck": {"clan":"Tree","atk":[2,6],"def":[2,6],"mech":1,"when":"When played.","text":"Find Nip in the shared deck or your own pile and take it.","art":"tuck","a":-3,"d":-20},
  "Sniper": {"clan":"Tree","atk":[1,6],"def":[1,6],"mech":0,"when":"Attacking.","text":"While it waits, the enemy gets −2 to its total.","art":"sniper","a":57,"d":-81,"spoil":2,"raid":1},
  "Long Shot": {"clan":"Tree","atk":[2,6],"def":[1,8],"mech":1,"when":"Fighting.","text":"Re-roll its 1s and 2s once.","art":"long-shot","a":59,"d":-51,"low":1},
  "Acrobat": {"clan":"Tree","atk":[1,8],"def":[2,6],"mech":0,"when":"Fighting.","text":"You may turn one of its dice to the opposite side.","art":"acrobat","a":-54,"d":30,"flip":1},
  "Copycat": {"clan":"Tree","atk":[1,6],"def":[1,6],"mech":1,"when":"Fighting.","text":"It rolls the same dice as its enemy.","art":"copycat","a":15,"d":12},
  "Hit and Run": {"clan":"Tree","atk":[3,8],"def":[0,8],"mech":0,"when":"","text":"Can’t defend. <b>Attacking.</b> Wins ties.","art":"hit-and-run","a":185,"d":-60,"ties":1},
  "Diva": {"clan":"Tree","atk":[3,8],"def":[2,8],"mech":0,"when":"Fighting.","text":"She must go last. Anywhere else, or alone, she rolls one D6.","art":"diva","a":31,"d":-19},
  "Hammock": {"clan":"Tree","atk":[1,8],"def":[2,6],"mech":1,"when":"Waiting.","text":"The enemy gets −1 to its total.","art":"siesta","a":-14,"d":12,"spoil":1},
  "Switcheroo": {"clan":"Tree","atk":[1,8],"def":[1,8],"mech":1,"when":"Fighting.","text":"You may turn one of its dice to the opposite side.","art":"rat-swap","a":-3,"d":-17,"flip":1},
  "Open House": {"clan":"Tree","atk":[1,8],"def":[2,6],"mech":1,"when":"When played.","text":"Play another rat free.","art":"open-season","a":-54,"d":-1,"plus":1},
  "Recruiter": {"clan":"Tree","atk":[2,6],"def":[2,6],"mech":1,"when":"When played.","text":"Take the top card of the shared deck.","art":"recruitment-day","a":0,"d":-8},
  "Diplomat": {"clan":"Every clan","atk":[1,8],"def":[1,8],"mech":0,"when":"","text":"Counts as a rat of every clan.","art":"diplomat","a":2,"d":13},
  "Digger": {"clan":"Burrow","atk":[2,6],"def":[2,6],"mech":1,"when":"","text":"Re-roll the first 1 it digs up.","art":"digger","a":-7,"d":19},
  "Tunneller": {"clan":"Burrow","atk":[2,6],"def":[2,6],"mech":1,"when":"Attacking first.","text":"It digs past the first defender, who goes home, unless that is the only one.","art":"tunneller","a":41,"d":-13},
  "Firecracker": {"clan":"Burrow","atk":[1,8],"def":[2,6],"mech":1,"when":"Fighting.","text":"On its highest number, roll again and add both.","art":"firecracker","a":-59,"d":9,"fire":1},
  "Berserker": {"clan":"Burrow","atk":[1,6],"def":[1,6],"mech":0,"when":"Fighting.","text":"Double its die. Once it has won a duel, triple it.","art":"berserker","a":-10,"d":-10},
  "Gambler": {"clan":"Burrow","atk":[1,8],"def":[1,8],"mech":0,"when":"Fighting.","text":"Before rolling, call its number. Within 2? Double its total. Exactly right? Triple it.","art":"gambler","a":-24,"d":4},
  "Loaded Dice": {"clan":"Burrow","atk":[1,6],"def":[1,8],"mech":0,"when":"Fighting or waiting.","text":"Your side’s 1s count as 6.","art":"loaded-dice","a":-11,"d":-3},
  "Big Burrow": {"clan":"Burrow","atk":[2,8],"def":[2,6],"mech":1,"when":"Beaten.","text":"Put a rat from your hand into your army.","art":"big-burrow","a":33,"d":-3},
  "Shrinker": {"clan":"Burrow","atk":[1,6],"def":[1,8],"mech":1,"when":"Defending.","text":"Whatever the enemy’s dice, it rolls just one D6.","art":"shrinker","a":-72,"d":58},
  "Sapper": {"clan":"Burrow","atk":[2,8],"def":[2,6],"mech":1,"when":"","text":"Nothing fancy. It just digs.","art":"sapper","a":32,"d":4},
  "Landmine": {"clan":"Burrow","atk":[1,8],"def":[2,6],"mech":0,"when":"Defending.","text":"Beaten with a 1 or 2 on its dice? The rat that beat it is beaten too.","art":"landmine","a":-81,"d":50,"boom":2},
  "Cheese Trap": {"clan":"Burrow","atk":[1,6],"def":[1,8],"mech":1,"when":"Beaten.","text":"Take 1 cheese from the other player.","art":"cheese-trap","a":-7,"d":17,"pay":1},
  "Hoarder": {"clan":"Burrow","atk":[2,6],"def":[2,6],"mech":1,"when":"When played.","text":"Draw two cards from your pile.","art":"hoarder","a":-14,"d":1,"draw":2},
  "Blackout": {"clan":"Burrow","atk":[1,8],"def":[2,6],"mech":1,"when":"Fighting.","text":"The enemy’s dice count as 5 at most.","art":"blackout","a":-43,"d":43,"lid":3},
  "High Roller": {"clan":"Burrow","atk":[2,6],"def":[2,6],"mech":1,"when":"Fighting.","text":"On its highest number, roll again and add both.","art":"high-stakes","a":0,"d":8,"fire":1},
  "Growth Spurt": {"clan":"Burrow","atk":[1,8],"def":[2,6],"mech":1,"when":"Fighting.","text":"+4 to its total once it has won a duel.","art":"growth-spurt","a":-28,"d":41},
  "Most Wanted": {"clan":"Burrow","atk":[2,6],"def":[2,6],"mech":1,"when":"Attacking.","text":"If you win and it is still standing, steal 1 extra cheese.","art":"wanted","a":16,"d":9,"grab":1},
  "Ghost": {"clan":"Grave","atk":[2,6],"def":[1,8],"mech":0,"when":"Beaten.","text":"The rat that beat it gets −4 to its total for the rest of the fight.","art":"ghost","a":4,"d":5,"curse":4},
  "Martyr": {"clan":"Grave","atk":[2,6],"def":[2,6],"mech":1,"when":"Beaten.","text":"Counts as two Grave rats.","art":"martyr","a":-15,"d":15,"two":1},
  "Kamikaze": {"clan":"Grave","atk":[3,8],"def":[3,8],"mech":0,"when":"Fighting.","text":"It is beaten after its first duel, win or lose. Medic can’t save it.","art":"kamikaze","a":-30,"d":3},
  "Medic": {"clan":"Grave","atk":[2,6],"def":[2,6],"mech":0,"when":"Waiting.","text":"Once a fight, if the rat in front of it is beaten, that rat goes to the back of the line instead.","art":"medic","a":31,"d":11},
  "Grave Robber": {"clan":"Grave","atk":[2,8],"def":[2,6],"mech":1,"when":"Fighting.","text":"Rats it beats become yours to keep.","art":"grave-robber","a":28,"d":-17},
  "Underdog": {"clan":"Grave","atk":[1,8],"def":[2,6],"mech":1,"when":"","text":"Its Revenge counts double.","art":"underdog","a":-25,"d":13},
  "Kingslayer": {"clan":"Grave","atk":[2,8],"def":[2,6],"mech":1,"when":"Attacking.","text":"It can only attack a player with the most cheese.","art":"kingslayer","a":29,"d":-17},
  "Snare": {"clan":"Grave","atk":[2,6],"def":[2,6],"mech":1,"when":"Beaten.","text":"The rat that beat it gets −2 to its total for the rest of the fight.","art":"snare","a":3,"d":31,"curse":2},
  "Mind Reader": {"clan":"Grave","atk":[1,8],"def":[2,6],"mech":1,"when":"Defending.","text":"Before they roll, guess the enemy’s total. Within 1? Halve it.","art":"mind-reader","a":-76,"d":21},
  "Slugger": {"clan":"Grave","atk":[2,8],"def":[2,6],"mech":1,"when":"Beaten.","text":"It goes back to your army.","art":"slugger","a":30,"d":-22,"home":1},
  "Getaway Driver": {"clan":"Grave","atk":[2,8],"def":[2,8],"mech":0,"when":"Attacking.","text":"If you win before it has to fight, steal 1 extra cheese.","art":"getaway-driver","a":35,"d":39},
  "Double Down": {"clan":"Grave","atk":[2,8],"def":[2,6],"mech":1,"when":"Defending.","text":"You may double down before the fight. Win: take 2 cheese from them. Lose: they steal 1 extra.","art":"double-down","a":37,"d":-22},
  "Zombie": {"clan":"Grave","atk":[2,6],"def":[2,6],"mech":1,"when":"Beaten.","text":"It goes back to your army.","art":"back-from-the-dead","a":-14,"d":-16,"home":1},
  "Brawler": {"clan":"Grave","atk":[2,8],"def":[2,6],"mech":1,"when":"","text":"Nothing fancy. It just hits things.","art":"free-for-all","a":30,"d":-23},
  "Night Shift": {"clan":"Grave","atk":[2,6],"def":[2,6],"mech":1,"when":"Defending.","text":"Wins ties.","art":"night-raid","a":-40,"d":-4,"ties":2},
  "Nine Lives": {"clan":"Grave","atk":[2,8],"def":[2,6],"mech":0,"when":"Beaten.","text":"Once a fight, it goes to the back of the line instead.","art":"cat","a":98,"d":-10},
  "General": {"clan":"Scavengers","atk":[1,8],"def":[2,6],"mech":1,"when":"At home.","text":"Your first attacker gets +3 to its total.","art":"general","a":98,"d":-30},
  "Shield Captain": {"clan":"Scavengers","atk":[1,8],"def":[2,6],"mech":1,"when":"At home.","text":"Your first defender gets +3 to its total.","art":"shield-captain","a":-31,"d":68},
  "Old Boiler": {"clan":"Scavengers","atk":[0,6],"def":[2,6],"mech":1,"when":"At home.","text":"Your last defender, or your only one, adds an extra D6 to its total. It can’t attack: fast asleep.","art":"old-boiler","a":-44,"d":51},
  "Vault Keeper": {"clan":"Scavengers","atk":[1,8],"def":[2,6],"mech":1,"when":"At home.","text":"Rivals steal 1 less cheese from you.","art":"vault-keeper","a":-30,"d":18},
  "Doorman": {"clan":"Scavengers","atk":[1,6],"def":[1,6],"mech":0,"when":"At home.","text":"Fights against you are two rats a side at most. It brings no cheese.","art":"doorman","a":-33,"d":-42},
  "Lookout": {"clan":"Scavengers","atk":[2,8],"def":[2,6],"mech":1,"when":"When played.","text":"Look at the top 3 cards of the shared deck and take one.","art":"lookout","a":-6,"d":-63},
  "Stone Wall": {"clan":"Scavengers","atk":[2,8],"def":[2,8],"mech":1,"when":"Defending alone.","text":"+4 to its total.","art":"stone-wall","a":-9,"d":-3},
  "Loner": {"clan":"Scavengers","atk":[2,6],"def":[2,8],"mech":1,"when":"","text":"Wins ties, attacking and defending.","art":"loner","a":-58,"d":19,"ties":3},
  "Bouncer": {"clan":"Scavengers","atk":[2,6],"def":[2,8],"mech":1,"when":"Defending.","text":"Wins ties.","art":"bouncer","a":-69,"d":16,"ties":2},
  "Miser": {"clan":"Scavengers","atk":[2,8],"def":[2,8],"mech":1,"when":"","text":"Counts as two Scavengers.","art":"miser","a":-13,"d":4,"two":1},
  "Spy": {"clan":"Scavengers","atk":[2,8],"def":[2,8],"mech":1,"when":"When played.","text":"Take a random card from a rival’s hand. It is yours to keep.","art":"spy","a":11,"d":-3},
  "Small Fry": {"clan":"Scavengers","atk":[1,6],"def":[1,6],"mech":1,"when":"In your army.","text":"Your rats that use only D6 get +1 to their totals.","art":"small-fry","a":-10,"d":-27},
  "Bin Diver": {"clan":"Scavengers","atk":[2,8],"def":[2,6],"mech":1,"when":"Waiting.","text":"The enemy gets −1 to its total.","art":"bin-diver","a":29,"d":-28,"spoil":1},
  "Leftovers": {"clan":"Scavengers","atk":[2,8],"def":[2,6],"mech":1,"when":"When played.","text":"Draw two cards from your pile.","art":"leftovers","a":-8,"d":-49,"draw":2},
  "Trolley Rat": {"clan":"Scavengers","atk":[2,8],"def":[2,8],"mech":1,"when":"Attacking.","text":"If you win and it is still standing, steal 1 extra cheese.","art":"trolley-rat","a":30,"d":-3,"grab":1},
  "Street Sweeper": {"clan":"Scavengers","atk":[2,8],"def":[2,8],"mech":1,"when":"Beaten.","text":"It goes back to your army.","art":"street-sweeper","a":-11,"d":-14,"home":1}
};
// Bet cards: what must happen in the fight, and what a cheese on it wins. The number at the end is how often it came true in 6,658 computer fights.
// The checks are in bets.js.
const bets = [
  { t: 'The defender’s 3rd rat fights', p: 1 },                         // 53%
  { t: 'The attacker wins the 2nd duel', p: 1 },                        // 52%
  { t: '4 duels or more', p: 1 },                                       // 49%
  { t: 'A backup rat joins', p: 1 },                                    // 48%
  { t: 'A total of exactly 9', p: 1 },                                  // 47%
  { t: 'Four rats or more are beaten', p: 1 },                          // 47%
  { t: 'A total of exactly 7', p: 1 },                                  // 46%
  { t: 'A total of exactly 11', p: 1 },                                 // 44%
  { t: 'The attacker wins the 1st duel by 3 or more', p: 1 },           // 43%
  { t: 'A total of 15 or more', p: 1 },                                 // 43%
  { t: 'Somebody rolls an 8', p: 1 },                                   // 43%
  { t: 'The defender wins the 1st duel', p: 1 },                        // 42%
  { t: 'The attacker wins the 3rd duel', p: 1 },                        // 41%
  { t: 'A duel won by exactly 1', p: 1 },                               // 40%
  { t: 'One rat wins 3 duels in a row', p: 1 },                         // 38%
  { t: 'A duel won by 9 or more', p: 1 },                               // 38%
  { t: 'The attacker’s 3rd rat fights', p: 1 },                         // 36%
  { t: 'The defender wins the 2nd duel', p: 1 },                        // 35%
  { t: 'The attacker’s 1st rat totals 13 or more', p: 2 },              // 34%
  { t: 'The defender’s 1st rat totals 11 or more', p: 2 },              // 33%
  { t: 'A total of exactly 13', p: 2 },                                 // 32%
  { t: 'The attacker steals 5 or more by winning', p: 2 },              // 30%
  { t: 'The attacker’s 2nd rat totals 10 or more', p: 2 },              // 30%
  { t: 'The defender’s 3rd rat totals 8 or more', p: 2 },               // 30%
  { t: 'The defender wins the 3rd duel', p: 2 },                        // 29%
  { t: 'A total of 2 or less', p: 2 },                                  // 29%
  { t: '5 duels or more', p: 2 },                                       // 27%
  { t: 'The defender’s 2nd rat totals 10 or more', p: 2 },              // 26%
  { t: 'Whoever loses the 1st duel wins the fight', p: 2 },             // 25%
  { t: 'Both sides lose two rats or more', p: 2 },                      // 24%
  { t: 'The attacker wins without losing a rat', p: 3 },                // 23%
  { t: 'A tie', p: 3 },                                                 // 21%
  { t: 'Exactly 3 duels', p: 3 },                                       // 21%
  { t: 'A total of exactly 15', p: 3 },                                 // 21%
  { t: 'Both fighting rats roll a 1 in the same duel', p: 3 },          // 20%
  { t: 'A total of 17 or more', p: 3 },                                 // 20%
  { t: 'The attacker goes home early', p: 4 },                          // 15%
  { t: 'The defender holds without losing a rat', p: 5 },               // 14%
  { t: 'A duel won by 12 or more', p: 5 },                              // 13%
  { t: 'The defender gives up', p: 5 },                                 // 11%
];
const data = { rats, clans, bets };
if (typeof module !== 'undefined') module.exports = data; else root.CLANS = data;
})(this);
