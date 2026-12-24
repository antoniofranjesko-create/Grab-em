// The deck: 58 different rats, 13 Mystery cards and the Cheese card. Text here is what players read.
(function (root) {
const rats = {
  "Big Unit": {
  "clan": "Water",
  "job": "Muscle",
  "atk": [
2,
8
],
  "when": "",
  "text": "Just very large.",
  "trap": false,
  "played": false,
  "a": 59,
  "d": 55,
  "art": "big-unit",
  "def": [
1,
8
]
},
  "Twin Fangs": {
  "clan": "Water",
  "job": "Muscle",
  "atk": [
2,
6
],
  "when": "Attacking.",
  "text": "If its two dice match, +4.",
  "trap": false,
  "played": false,
  "a": 50,
  "d": 67,
  "art": "twin-fangs",
  "def": [
1,
12
]
},
  "Bouncer": {
  "clan": "Water",
  "job": "Guard",
  "atk": [
1,
6
],
  "when": "Defending.",
  "text": "Enemy Thieves don’t roll.",
  "trap": false,
  "played": false,
  "a": 20,
  "d": 86,
  "art": "bouncer",
  "def": [
2,
8
]
},
  "Bin Lid": {
  "clan": "Water",
  "job": "Guard",
  "atk": [
1,
6
],
  "when": "Defending.",
  "text": "Attackers’ dice count as 5 at most.",
  "trap": false,
  "played": false,
  "a": 20,
  "d": 82,
  "art": "bin-lid",
  "def": [
2,
6
]
},
  "Slugger": {
  "clan": "Water",
  "job": "Muscle",
  "atk": [
1,
8
],
  "when": "Attacking.",
  "text": "+3.",
  "trap": false,
  "played": false,
  "a": 49,
  "d": 47,
  "art": "slugger",
  "def": [
1,
6
]
},
  "Undertow": {
  "clan": "Water",
  "job": "Trickster",
  "atk": [
1,
6
],
  "when": "Trap!",
  "text": "The attackers’ highest die counts as 0. Only works if this attack turned it face up.",
  "trap": true,
  "played": false,
  "a": 21,
  "d": 94,
  "art": "undertow",
  "def": [
1,
12
]
},
  "Shoal Rat": {
  "clan": "Water",
  "job": "Muscle",
  "atk": [
1,
8
],
  "when": "Any fight.",
  "text": "+3 for each other Water rat fighting beside it.",
  "trap": false,
  "played": false,
  "a": 30,
  "d": 58,
  "art": "shoal-rat",
  "def": [
1,
8
]
},
  "Drencher": {
  "clan": "Water",
  "job": "Trickster",
  "atk": [
1,
8
],
  "when": "Any fight.",
  "text": "−1 from every enemy die (never below 1).",
  "trap": false,
  "played": false,
  "a": 37,
  "d": 75,
  "art": "drencher",
  "def": [
1,
12
]
},
  "Lookout": {
  "clan": "Water",
  "job": "Thief",
  "atk": [
1,
6
],
  "when": "Played face up.",
  "text": "Look at the top 3 cards. Take one rat, put the rest back in the same order.",
  "trap": false,
  "played": true,
  "a": 20,
  "d": 67,
  "art": "lookout",
  "def": [
1,
12
]
},
  "Plus One": {
  "clan": "Water",
  "job": "Thief",
  "atk": [
1,
6
],
  "when": "Played face up.",
  "text": "Play another rat now.",
  "trap": false,
  "played": true,
  "a": 20,
  "d": 67,
  "art": "plus-one",
  "def": [
1,
12
]
},
  "Pickpocket": {
  "clan": "Water",
  "job": "Thief",
  "atk": [
1,
8
],
  "when": "Attacking.",
  "text": "If you win, steal 1 extra cheese.",
  "trap": false,
  "played": false,
  "a": 27,
  "d": 55,
  "art": "pickpocket",
  "def": [
1,
8
]
},
  "Slippery": {
  "clan": "Water",
  "job": "Thief",
  "atk": [
1,
8
],
  "when": "Any fight.",
  "text": "If you lose the fight, this is the rat you lose, but it goes back to your hand.",
  "trap": false,
  "played": false,
  "a": 27,
  "d": 73,
  "art": "slippery",
  "def": [
2,
6
]
},
  "Long Shot": {
  "clan": "Tree",
  "job": "Muscle",
  "atk": [
1,
12
],
  "when": "Any fight.",
  "text": "If it rolls 4 or less, roll it again once.",
  "trap": false,
  "played": false,
  "a": 51,
  "d": 65,
  "art": "long-shot",
  "def": [
1,
8
]
},
  "Gambler": {
  "clan": "Tree",
  "job": "Trickster",
  "atk": [
1,
8
],
  "when": "Any fight.",
  "text": "Before rolling, call this die’s number. If you’re right, double your side’s total.",
  "trap": false,
  "played": false,
  "a": 32,
  "d": 69,
  "art": "gambler",
  "def": [
1,
12
]
},
  "Mind Reader": {
  "clan": "Tree",
  "job": "Trickster",
  "atk": [
1,
8
],
  "when": "Defending.",
  "text": "Before they roll, guess the attackers’ total. Within 1? Halve it.",
  "trap": false,
  "played": false,
  "a": 27,
  "d": 77,
  "art": "mind-reader",
  "def": [
1,
12
]
},
  "Swooper": {
  "clan": "Tree",
  "job": "Muscle",
  "atk": [
1,
8
],
  "when": "Attacking.",
  "text": "+5 if any defender is a Water rat.",
  "trap": false,
  "played": false,
  "a": 42,
  "d": 56,
  "art": "swooper",
  "def": [
1,
8
]
},
  "Sniper": {
  "clan": "Tree",
  "job": "Muscle",
  "atk": [
1,
8
],
  "when": "Attacking.",
  "text": "−4 from the defenders’ highest die (never below 1).",
  "trap": false,
  "played": false,
  "a": 52,
  "d": 48,
  "art": "sniper",
  "def": [
1,
6
]
},
  "Snare": {
  "clan": "Tree",
  "job": "Trickster",
  "atk": [
1,
6
],
  "when": "Trap!",
  "text": "Halve the attackers’ total. Only works if this attack turned it face up.",
  "trap": true,
  "played": false,
  "a": 21,
  "d": 90,
  "art": "snare",
  "def": [
1,
12
]
},
  "Double Down": {
  "clan": "Tree",
  "job": "Guard",
  "atk": [
1,
8
],
  "when": "Defending.",
  "text": "You may double down before rolling. Win: take 2 cheese from the attacker. Lose: they steal 1 extra.",
  "trap": false,
  "played": false,
  "a": 28,
  "d": 73,
  "art": "double-down",
  "def": [
2,
6
]
},
  "Canopy Crew": {
  "clan": "Tree",
  "job": "Muscle",
  "atk": [
1,
8
],
  "when": "Any fight.",
  "text": "+5 if it fights beside another Tree rat.",
  "trap": false,
  "played": false,
  "a": 32,
  "d": 60,
  "art": "canopy-crew",
  "def": [
1,
8
]
},
  "Copycat": {
  "clan": "Tree",
  "job": "Trickster",
  "atk": [
1,
8
],
  "when": "Any fight.",
  "text": "Rolls the same dice as the rat beside it.",
  "trap": false,
  "played": false,
  "a": 28,
  "d": 65,
  "art": "copycat",
  "def": [
1,
12
]
},
  "Sapper": {
  "clan": "Tree",
  "job": "Thief",
  "atk": [
1,
8
],
  "when": "Attacking.",
  "text": "Traps don’t go off.",
  "trap": false,
  "played": false,
  "a": 28,
  "d": 67,
  "art": "sapper",
  "def": [
1,
12
]
},
  "Hoarder": {
  "clan": "Tree",
  "job": "Thief",
  "atk": [
1,
6
],
  "when": "Played face up.",
  "text": "Take 1 cheese from the bank.",
  "trap": false,
  "played": true,
  "a": 20,
  "d": 68,
  "art": "hoarder",
  "def": [
1,
12
]
},
  "Acrobat": {
  "clan": "Tree",
  "job": "Trickster",
  "atk": [
1,
8
],
  "when": "Any fight.",
  "text": "Turn one of your side’s dice to its opposite side.",
  "trap": false,
  "played": false,
  "a": 44,
  "d": 78,
  "art": "acrobat",
  "def": [
1,
8
]
},
  "Digger": {
  "clan": "Burrow",
  "job": "Trickster",
  "atk": [
1,
8
],
  "when": "Any fight.",
  "text": "Re-roll one of your side’s dice once.",
  "trap": false,
  "played": false,
  "a": 36,
  "d": 79,
  "art": "digger",
  "def": [
1,
12
]
},
  "Stone Wall": {
  "clan": "Burrow",
  "job": "Guard",
  "atk": [
1,
6
],
  "when": "Defending.",
  "text": "+2 for each rat defending, itself included.",
  "trap": false,
  "played": false,
  "a": 20,
  "d": 87,
  "art": "stone-wall",
  "def": [
2,
6
]
},
  "Landmine": {
  "clan": "Burrow",
  "job": "Trickster",
  "atk": [
1,
6
],
  "when": "Trap!",
  "text": "Before rolling, the attacker discards one of their fighters, unless it is alone. Only works if this attack turned it face up.",
  "trap": true,
  "played": false,
  "a": 21,
  "d": 78,
  "art": "landmine",
  "def": [
1,
12
]
},
  "Tunneller": {
  "clan": "Burrow",
  "job": "Thief",
  "atk": [
1,
8
],
  "when": "Attacking.",
  "text": "The defender with the smallest defence dice sits this fight out, unless it is alone.",
  "trap": false,
  "played": false,
  "a": 44,
  "d": 56,
  "art": "tunneller",
  "def": [
1,
8
]
},
  "Berserker": {
  "clan": "Burrow",
  "job": "Muscle",
  "atk": [
1,
6
],
  "when": "Any fight.",
  "text": "Double its die. Triple it beside another Burrow rat.",
  "trap": false,
  "played": false,
  "a": 48,
  "d": 72,
  "art": "berserker",
  "def": [
1,
6
]
},
  "Loaded Dice": {
  "clan": "Burrow",
  "job": "Trickster",
  "atk": [
1,
8
],
  "when": "Any fight.",
  "text": "Your side’s 1s count as 6.",
  "trap": false,
  "played": false,
  "a": 33,
  "d": 85,
  "art": "loaded-dice",
  "def": [
2,
6
]
},
  "Firecracker": {
  "clan": "Burrow",
  "job": "Muscle",
  "atk": [
1,
8
],
  "when": "Any fight.",
  "text": "Any of your side’s dice on its highest number rolls again. Add both.",
  "trap": false,
  "played": false,
  "a": 32,
  "d": 69,
  "art": "firecracker",
  "def": [
1,
12
]
},
  "Shrinker": {
  "clan": "Burrow",
  "job": "Guard",
  "atk": [
1,
6
],
  "when": "Defending.",
  "text": "Attackers’ D8s and D12s become D6s.",
  "trap": false,
  "played": false,
  "a": 20,
  "d": 83,
  "art": "shrinker",
  "def": [
2,
6
]
},
  "Medic": {
  "clan": "Burrow",
  "job": "Guard",
  "atk": [
1,
8
],
  "when": "Any fight.",
  "text": "If you lose the fight, you don’t lose a rat.",
  "trap": false,
  "played": false,
  "a": 27,
  "d": 74,
  "art": "medic",
  "def": [
2,
6
]
},
  "Spy": {
  "clan": "Burrow",
  "job": "Thief",
  "atk": [
1,
8
],
  "when": "Played face up.",
  "text": "Look at every face-down rat in one army. You may turn one of them face up.",
  "trap": false,
  "played": true,
  "a": 27,
  "d": 68,
  "art": "spy",
  "def": [
1,
12
]
},
  "Cheese Trap": {
  "clan": "Burrow",
  "job": "Trickster",
  "atk": [
1,
6
],
  "when": "Trap!",
  "text": "The attacker gives you 1 cheese, win or lose. Only works if this attack turned it face up.",
  "trap": true,
  "played": false,
  "a": 20,
  "d": 67,
  "art": "cheese-trap",
  "def": [
1,
12
]
},
  "Kamikaze": {
  "clan": "Burrow",
  "job": "Muscle",
  "atk": [
2,
12
],
  "when": "Any fight.",
  "text": "Discard it after its first fight, win or lose.",
  "trap": false,
  "played": false,
  "a": 75,
  "d": 68,
  "art": "kamikaze",
  "def": [
1,
12
]
},
  "Kingslayer": {
  "clan": "Water",
  "job": "Muscle",
  "atk": [
2,
8
],
  "when": "",
  "text": "Can only attack the player with the most cheese (or tied for most).",
  "trap": false,
  "played": false,
  "a": 58,
  "d": 47,
  "art": "kingslayer",
  "def": [
1,
6
]
},
  "Coffee Rat": {
  "clan": "Water",
  "job": "Thief",
  "atk": [
1,
8
],
  "when": "Attacking.",
  "text": "If you win, you may attack once more this turn.",
  "trap": false,
  "played": false,
  "a": 27,
  "d": 67,
  "art": "coffee-rat",
  "def": [
1,
12
]
},
  "Getaway Driver": {
  "clan": "Water",
  "job": "Thief",
  "atk": [
1,
8
],
  "when": "Attacking.",
  "text": "If you win with another Thief beside it, steal 1 extra cheese.",
  "trap": false,
  "played": false,
  "a": 27,
  "d": 67,
  "art": "getaway-driver",
  "def": [
1,
12
]
},
  "Miser": {
  "clan": "Water",
  "job": "Guard",
  "atk": [
1,
8
],
  "when": "Defending.",
  "text": "+1 for each cheese you have (up to +6).",
  "trap": false,
  "played": false,
  "a": 27,
  "d": 76,
  "art": "miser",
  "def": [
1,
8
]
},
  "Doorman": {
  "clan": "Water",
  "job": "Guard",
  "atk": [
1,
6
],
  "when": "While in your army.",
  "text": "Nobody can attack you with more than one rat.",
  "trap": false,
  "played": false,
  "a": 20,
  "d": 73,
  "art": "doorman",
  "def": [
2,
6
]
},
  "Nip": {
  "clan": "Water",
  "job": "Thief",
  "atk": [
1,
6
],
  "when": "Played face up.",
  "text": "Find Tuck in the deck or discard pile and take it. Reshuffle the deck. <b>In a fight together:</b> Nip and Tuck roll two D8s each.",
  "trap": false,
  "played": true,
  "a": 21,
  "d": 55,
  "art": "nip",
  "def": [
1,
8
]
},
  "Martyr": {
  "clan": "Water",
  "job": "Guard",
  "atk": [
1,
6
],
  "when": "Any fight.",
  "text": "If you lose the fight, this is the rat you lose. Take 1 cheese from the bank.",
  "trap": false,
  "played": false,
  "a": 20,
  "d": 73,
  "art": "martyr",
  "def": [
2,
6
]
},
  "Blind Mouse": {
  "clan": "No clan",
  "job": "Trickster",
  "atk": [
1,
8
],
  "when": "Played face up.",
  "text": "Play any other Blind Mice from your hand too. <b>In a fight together:</b> two +8, all three +16. All three may attack at once.",
  "trap": false,
  "played": true,
  "a": 28,
  "d": 67,
  "art": "blind-mouse",
  "def": [
1,
12
]
},
  "Hit and Run": {
  "clan": "Tree",
  "job": "Thief",
  "atk": [
2,
8
],
  "when": "",
  "text": "Can’t defend: already gone.",
  "trap": false,
  "played": false,
  "a": 57,
  "d": 16,
  "art": "hit-and-run",
  "def": [
0,
8
]
},
  "General": {
  "clan": "Tree",
  "job": "Muscle",
  "atk": [
1,
8
],
  "when": "Attacking.",
  "text": "You can attack with three rats, if he is one of them.",
  "trap": false,
  "played": false,
  "a": 28,
  "d": 68,
  "art": "general",
  "def": [
1,
12
]
},
  "Ghost": {
  "clan": "Tree",
  "job": "Trickster",
  "atk": [
1,
6
],
  "when": "Any fight.",
  "text": "+1 for each Tree rat in the discard pile (up to +6).",
  "trap": false,
  "played": false,
  "a": 35,
  "d": 70,
  "art": "ghost",
  "def": [
1,
8
]
},
  "Diva": {
  "clan": "Tree",
  "job": "Muscle",
  "atk": [
2,
12
],
  "when": "",
  "text": "Needs a crowd. If your army has fewer than four rats, it rolls one D6 instead.",
  "trap": false,
  "played": false,
  "a": 57,
  "d": 61,
  "art": "diva",
  "def": [
1,
12
]
},
  "Diplomat": {
  "clan": "Tree",
  "job": "Trickster",
  "atk": [
1,
8
],
  "when": "Any fight.",
  "text": "+4 if your two fighters are from different clans.",
  "trap": false,
  "played": false,
  "a": 34,
  "d": 72,
  "art": "diplomat",
  "def": [
1,
12
]
},
  "Tuck": {
  "clan": "Tree",
  "job": "Thief",
  "atk": [
1,
6
],
  "when": "Played face up.",
  "text": "Find Nip in the deck or discard pile and take it. Reshuffle the deck. <b>In a fight together:</b> Nip and Tuck roll two D8s each.",
  "trap": false,
  "played": true,
  "a": 20,
  "d": 56,
  "art": "tuck",
  "def": [
1,
8
]
},
  "Underdog": {
  "clan": "Tree",
  "job": "Muscle",
  "atk": [
1,
8
],
  "when": "Any fight.",
  "text": "Double its die if you have the least cheese (or tied for least).",
  "trap": false,
  "played": false,
  "a": 41,
  "d": 66,
  "art": "underdog",
  "def": [
1,
8
]
},
  "Old Boiler": {
  "clan": "Burrow",
  "job": "Guard",
  "atk": [
0,
6
],
  "when": "",
  "text": "Can’t attack: fast asleep.",
  "trap": false,
  "played": false,
  "a": 4,
  "d": 89,
  "art": "old-boiler",
  "def": [
3,
6
]
},
  "Loner": {
  "clan": "Burrow",
  "job": "Muscle",
  "atk": [
1,
12
],
  "when": "Any fight.",
  "text": "+3 if it fights alone.",
  "trap": false,
  "played": false,
  "a": 53,
  "d": 69,
  "art": "loner",
  "def": [
1,
8
]
},
  "Big Burrow": {
  "clan": "Burrow",
  "job": "Guard",
  "atk": [
1,
6
],
  "when": "While in your army.",
  "text": "Your army can hold two more rats.",
  "trap": false,
  "played": false,
  "a": 21,
  "d": 67,
  "art": "big-burrow",
  "def": [
1,
12
]
},
  "Vault Keeper": {
  "clan": "Burrow",
  "job": "Guard",
  "atk": [
1,
6
],
  "when": "While in your army.",
  "text": "Nobody can steal more than 1 cheese from you at a time.",
  "trap": false,
  "played": false,
  "a": 21,
  "d": 82,
  "art": "vault-keeper",
  "def": [
2,
8
]
},
  "Grave Robber": {
  "clan": "Burrow",
  "job": "Thief",
  "atk": [
1,
6
],
  "when": "Played face up.",
  "text": "Take any rat from the discard pile into your hand.",
  "trap": false,
  "played": true,
  "a": 20,
  "d": 67,
  "art": "grave-robber",
  "def": [
1,
12
]
},
  "Drill Sergeant": {
  "clan": "Burrow",
  "job": "Muscle",
  "atk": [
1,
8
],
  "when": "Any fight.",
  "text": "+4 for each other Muscle rat beside it.",
  "trap": false,
  "played": false,
  "a": 31,
  "d": 59,
  "art": "drill-sergeant",
  "def": [
1,
8
]
},
  "Shield Captain": {
  "clan": "Burrow",
  "job": "Guard",
  "atk": [
1,
8
],
  "when": "Defending.",
  "text": "+4 for each other Guard defending beside it.",
  "trap": false,
  "played": false,
  "a": 27,
  "d": 75,
  "art": "shield-captain",
  "def": [
2,
6
]
}
};
const mystery = {
 "Cheese Rain": {
  "text": "Everyone takes 1 cheese.",
  "art": "cheese-rain"
 },
 "Cat!": {
  "text": "Everyone discards one of their own rats from their army.",
  "art": "cat"
 },
 "Robin Hood": {
  "text": "The player with the most cheese gives 1 to the player with the least. You break ties.",
  "art": "robin-hood"
 },
 "Free-for-All": {
  "text": "Everyone secretly picks one of their rats, then all roll attack dice. No abilities. Highest steals 1 cheese from lowest. Re-roll ties.",
  "art": "free-for-all"
 },
 "Wanted": {
  "text": "The player with the most cheese discards a random rat from their army. You break ties.",
  "art": "wanted"
 },
 "Open Season": {
  "text": "You may attack once more this turn, even after winning.",
  "art": "open-season"
 },
 "Back from the Dead": {
  "text": "Put any rat from the discard pile into your army, face up, if you have room.",
  "art": "back-from-the-dead"
 },
 "Food Parcel": {
  "text": "The player with the least cheese takes 1. You break ties.",
  "art": "food-parcel"
 },
 "Rat Swap": {
  "text": "Everyone passes one rat from their army to the player on their left, just as it is, face up or face down.",
  "art": "rat-swap"
 },
 "High Stakes": {
  "text": "Leave this on the table. The next attacker to win a roll steals 1 extra cheese. Then discard it.",
  "art": "high-stakes"
 },
 "Siesta": {
  "text": "Nobody can attack you until your next turn.",
  "art": "siesta"
 },
 "Recruitment Day": {
  "text": "Everyone takes the next rat from the deck. Shuffle other cards you turn up back in.",
  "art": "recruitment-day"
 },
 "Double or Nothing": {
  "text": "You may bet 1 cheese. Pay the bank, then roll a D6.<br><b>4, 5 or 6:</b> take 2 cheese back.<br><b>1, 2 or 3:</b> it’s gone.",
  "art": "double-or-nothing"
 },
 "Cheese": {
  "text": "Take 1 cheese from the bank. Then remove this card from the game.",
  "art": "cheese"
 }
};
const data = { rats, mystery };
if (typeof module !== 'undefined') module.exports = data; else root.CARDS = data;
})(this);
