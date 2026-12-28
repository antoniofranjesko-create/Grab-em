import re
src=open('/home/claude/sim/v6.c').read()
CL=["Water","Tree","Burrow","No clan"]; JB=["Muscle","Guard","Thief","Trickster"]
A,D,B,T,P,H,N="WHEN ATTACKING","WHEN DEFENDING","ANY FIGHT","TRAP","WHEN PLAYED FACE UP","WHILE IN YOUR ARMY","NO ABILITY"
R="RESTRICTED"
TXT={
"Big Unit":(N,"Just very large."),
"Twin Fangs":(B,"If its two dice match, +6."),
"Bouncer":(D,"Enemy Thieves don’t roll."),
"Bin Lid":(D,"Attackers’ dice count as 5 at most."),
"Slugger":(A,"+3."),
"Undertow":(T,"The attackers’ highest die counts as 0."),
"Shoal Rat":(B,"+3 for each other Water rat fighting beside it."),
"Drencher":(B,"−1 from every enemy die (never below 1)."),
"Lookout":(P,"Look at the top 3 cards. Take one rat, put the rest back in the same order."),
"Plus One":(P,"Play another rat now."),
"Pickpocket":(A,"If you win, steal 1 extra cheese."),
"Slippery":(B,"If you lose the fight, this is the rat you lose, but it goes back to your hand."),
"Long Shot":(B,"If it rolls 4 or less, roll it again once."),
"Gambler":(B,"Before rolling, call this die’s number. If you’re right, double your side’s total."),
"Mind Reader":(D,"Before they roll, guess the attackers’ total. Within 1? Halve it."),
"Swooper":(A,"+5 if any defender is a Water rat."),
"Sniper":(A,"−4 from the defenders’ highest die (never below 1)."),
"Snare":(T,"Halve the attackers’ total."),
"Double Down":(D,"You may double down before rolling. Win: take 2 cheese from the attacker. Lose: they steal 1 extra."),
"Canopy Crew":(B,"+5 if it fights beside another Tree rat."),
"Copycat":(B,"Rolls the same dice as the rat beside it."),
"Sapper":(A,"Traps don’t go off."),
"Hoarder":(P,"Take 1 cheese from the bank."),
"Acrobat":(B,"Turn one of your side’s dice to its opposite side."),
"Digger":(B,"Re-roll one of your side’s dice once."),
"Stone Wall":(D,"+2 for each rat defending, itself included."),
"Landmine":(T,"Before rolling, the attacker discards their weakest fighter, unless it is alone."),
"Tunneller":(A,"The weakest defender sits this fight out, unless it is alone."),
"Berserker":(B,"Double its die. Triple it beside another Burrow rat."),
"Loaded Dice":(B,"Your side’s 1s count as 6."),
"Firecracker":(B,"Any of your side’s dice on its highest number rolls again. Add both."),
"Shrinker":(D,"Attackers’ D8s and D12s become D6s."),
"Medic":(B,"If you lose the fight, you don’t lose a rat."),
"Spy":(P,"Look at every face-down rat in one army. You may turn one of them face up."),
"Cheese Trap":(T,"The attacker gives you 1 cheese, win or lose."),
"Kamikaze":(B,"Discard it after its first fight, win or lose."),
"Kingslayer":(R,"Can only attack the player with the most cheese (or tied for most). Rolls one D6 when defending."),
"Coffee Rat":(A,"If you win, your attackers stay awake: they don’t turn sideways."),
"Getaway Driver":(A,"If you win with another Thief beside it, steal 1 extra cheese."),
"Miser":(D,"+1 for each cheese you have (up to +6)."),
"Doorman":(H,"Nobody can attack you with more than one rat."),
"Nip":(P,"Find Tuck in the deck or discard pile and take it. Reshuffle the deck. IN A FIGHT TOGETHER: Nip and Tuck roll a D12 each."),
"Tuck":(P,"Find Nip in the deck or discard pile and take it. Reshuffle the deck. IN A FIGHT TOGETHER: Nip and Tuck roll a D12 each."),
"Martyr":(B,"If you lose the fight, this is the rat you lose. Take 1 cheese from the bank."),
"Blind Mouse":(P,"Play any other Blind Mice from your hand too. IN A FIGHT TOGETHER: two +6, all three +14. All three may attack at once."),
"Hit and Run":(R,"Can’t defend."),
"General":(A,"You can attack with three rats, if he is one of them."),
"Ghost":(B,"+1 for each Tree rat in the discard pile (up to +6)."),
"Diva":(R,"Needs a crowd. Rolls 2 × D12 if your army has five or more rats. Otherwise rolls one D6."),
"Diplomat":(B,"+4 if your two fighters are from different clans."),
"Underdog":(B,"Double its die if you have the least cheese (or tied for least)."),
"Old Boiler":(R,"Can’t attack."),
"Loner":(B,"+3 if it fights alone."),
"Big Burrow":(H,"Your army can hold two more rats."),
"Vault Keeper":(H,"Nobody can steal more than 1 cheese from you at a time."),
"Grave Robber":(P,"Take any rat from the discard pile into your hand."),
"Drill Sergeant":(B,"+4 for each other Muscle rat beside it."),
"Shield Captain":(D,"Count the shield of the Guard beside it twice."),
}
RATS=[]
for m in re.finditer(r'X\((\w+),"([^"]+)",(\d+),(\d+),(\d+),(\d+),(\d+)\)',src):
    k,n,nd,f,sh,c,j=m.groups()
    if k=="PLAIN": continue
    RATS.append((n,CL[int(c)],JB[int(j)],int(nd),int(f),int(sh),*TXT[n]))
assert len(RATS)==58==len(TXT),(len(RATS),len(TXT))
MYST=[("Cheese Rain","Everyone takes 1 cheese."),
("Cat!","Everyone discards one of their own rats from their army."),
("Robin Hood","The player with the most cheese gives 1 to the player with the least. You break ties."),
("Free-for-All","Everyone secretly picks one rat from their army, then reveals and rolls its dice. No abilities, no shields. Highest steals 1 cheese from lowest. Re-roll ties."),
("Wanted","The player with the most cheese discards a random rat from their army. You break ties."),
("Open Season","Remove every Robbed marker."),
("Back from the Dead","Put any rat from the discard pile into your army, face up, if you have room."),
("Food Parcel","The player with the least cheese takes 1. You break ties."),
("Rat Swap","Everyone passes one rat from their army to the player on their left. It stays as it was: face up, face down or sideways."),
("High Stakes","Leave this on the table. The next successful attack steals 1 extra cheese. Then discard it."),
("Siesta","Turn every other player’s face-up rats sideways."),
("Recruitment Day","Everyone takes the next rat from the deck into their hand. Shuffle any other cards you turn up back in."),
("Double or Nothing","You may bet 1 cheese: pay it into the bank and roll a D6.<br/><b>4, 5 or 6:</b> take 2 cheese back from the bank.<br/><b>1, 2 or 3:</b> your bet is lost.")]
ATT={};DEF={}
for l in open('/home/claude/sim/cards_final.txt'):
    m=re.match(r'(.{15}) .*attack (\d+)\s+defend (\d+)',l)
    if m and not l.startswith('average'): ATT[m[1].strip()]=int(m[2]);DEF[m[1].strip()]=int(m[3])
WIN={}
for l in open('/home/claude/sim/u5.txt'):
    m=re.match(r'\s+(.{15}) win share when in army ([\d.]+)',l)
    if m: WIN[m[1].strip()]=float(m[2])
ATT["Old Boiler"]=None; DEF["Hit and Run"]=None
