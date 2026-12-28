import re,sys
import cards
from cards import *
from two import D2,claw,shd,none,EX
import water,tree,burrow,myst
A=dict(ART); [A.update(m.ART) for m in (water,tree,burrow,myst)]
TX={ # name: (label, text) where v0.7 changes the wording
"Kingslayer":("","Can only attack the player with the most cheese (or tied for most)."),
"Old Boiler":("","Can’t attack: fast asleep."),"Hit and Run":("","Can’t defend: already gone."),
"Twin Fangs":("Attacking.","If its two dice match, +4."),
"Coffee Rat":("Attacking.","If you win, you may attack once more this turn."),
"Blind Mouse":("Played face up.","Play any other Blind Mice from your hand too. <b>In a fight together:</b> two +8, all three +16. All three may attack at once."),
"Siesta":("","Nobody can attack you until your next turn."),
"Open Season":("","You may attack once more this turn, even after winning."),
"Back from the Dead":("","Put any rat from the discard pile into your army, face up, if you have room."),
"Double Down":("Defending.","You may double down before rolling. Win: take 2 cheese from the attacker. Lose: they steal 1 extra."),
"Nip":("Played face up.","Find Tuck in the deck or discard pile and take it. Reshuffle the deck. <b>In a fight together:</b> Nip and Tuck roll two D8s each."),
"Tuck":("Played face up.","Find Nip in the deck or discard pile and take it. Reshuffle the deck. <b>In a fight together:</b> Nip and Tuck roll two D8s each."),
"Shield Captain":("Defending.","+4 for each other Guard defending beside it."),
"Diva":("","Needs a crowd. If your army has fewer than four rats, it rolls one D6 instead."),
"Landmine":("Trap!","Before rolling, the attacker discards one of their fighters, unless it is alone."),
"Tunneller":("Attacking.","The defender with the smallest defence dice sits this fight out, unless it is alone."),
"Free-for-All":("","Everyone secretly picks one of their rats, then all roll attack dice. No abilities. Highest steals 1 cheese from lowest. Re-roll ties."),
"Double or Nothing":("","You may bet 1 cheese. Pay the bank, then roll a D6.<br><b>4, 5 or 6:</b> take 2 cheese back.<br><b>1, 2 or 3:</b> it’s gone."),
"Rat Swap":("","Everyone passes one rat from their army to the player on their left, just as it is, face up or face down."),
"Recruitment Day":("","Everyone takes the next rat from the deck. Shuffle other cards you turn up back in."),
"High Stakes":("","Leave this on the table. The next attacker to win a roll steals 1 extra cheese. Then discard it."),
"Cheese":("","Take 1 cheese from the bank. Then remove this card from the game."),
}
def make(name):
    if name in RD:
        _,clan,job,*_r,when,txt=RD[name]; w,t=TX.get(name,(WHEN[when],txt)); trap=when=="TRAP"
        t=t.replace("IN A FIGHT TOGETHER:","<b>In a fight together:</b>")
        if trap: t+=' <span class="n">Only works if this attack turned it face up.</span>'
        a,b,c,d=D2[name]
        top=f'<div class="bar">{claw()}<span>{"".join(die(b,0) for _ in range(a)) or none}</span></div><div class="bar r"><span>{"".join(die(d,0) for _ in range(c)) or none}</span>{shd()}</div>'
        ft=f'<div class="ft">{sym(clan,PAPER if trap else INK)}<span>{clan} · {job}</span></div>'
    else:
        clan="Cheese" if name=="Cheese" else "Mystery"; trap=False;top="";w,t=TX.get(name,("",MD.get(name)))
        ft=f'<div class="ft"><span>{"Cheese · play on your turn" if clan=="Cheese" else "Mystery · play on your turn"}</span></div>'
    w=f'<b class="w">{w}</b> ' if w else ""
    return f'<div class="card {"trap" if trap else ""}" style="--d:{DEEP[clan]}"><div class="art">{A[name]()}</div>{top}<div class="bd"><div class="ti {"lg" if len(name)>12 else ""}">{title(name)}</div><div class="tx">{w}{t}</div>{ft}</div></div>'
def robbed(): return f'<div class="card" style="--d:#a5331e"><div class="art">{A["Robbed"]()}</div><div class="bd"><div class="ti">{title("Robbed!")}</div><div class="tx"><b>Roll one extra D6</b> when you defend or attack.<br>Pass this on when someone else is robbed. Put it back at the end of your turn.</div><div class="ft"><span>Marker</span></div></div></div>'
def ref():
    k=lambda s:f'<span class="k">{s}</span>'
    return f'''<div class="card ref"><div class="ti">{title("Your turn")}</div><div class="tx"><b>1 Draw</b> until you get a rat. Keep everything.<br><b>2 Play</b> one rat (two if your army has fewer than three). Also one Mystery or Cheese card if you like.<br><b>3 Attack</b> if you want.<br><b>Army empty?</b> Play two rats at once.</div><div class="ti">{title("A fight")}</div><div class="tx"><b>Send</b> 1 or 2 rats. Up to as many defend, or give up 1 cheese.<br><b>Highest wins.</b> Ties: defender. Loser discards a fighter.<br><b>Steal 1.</b> Attacker’s dice match: a pair steals 2, three the same steal 3.<br><b>Robbed?</b> Take the marker.</div><div class="lg2">{k(claw())} attack dice &nbsp; {k(shd())} defence dice</div></div>'''
CSS2=CSS+EX+f'''.ref .ti{{font-size:14pt;padding-top:1.7mm}}.ref .tx{{font-size:7.35pt;line-height:1.13;padding-top:.3mm}}.lg2{{position:absolute;left:2.5mm;bottom:1.8mm;font:400 7.6pt/1 Lon;display:flex;align-items:center}}.k{{background:{INK};display:inline-flex;padding:.5mm;margin-right:.8mm}}.k .cl{{width:2.6mm;height:2.6mm}}
.rl{{padding:13mm 14mm}}.rl h1{{font:900 34pt/1 Lon;margin:0}}.rl h1 i{{font-style:normal;display:inline-block}}.rl .sub{{font-size:9.5pt;margin:1mm 0 4mm}}.cols{{columns:2;column-gap:9mm;font-size:9.3pt;line-height:1.27}}.cols h2{{font:900 14pt/1 Lon;margin:3.1mm 0 .8mm;color:#a5331e;break-after:avoid}}.cols h2:first-child{{margin-top:0}}.cols p{{margin:0 0 1.2mm}}.cols ol{{margin:0;padding-left:4.6mm}}.cols li{{margin-bottom:.7mm}}.cols .k{{padding:.5mm;vertical-align:-1mm;margin:0 .6mm 0 0}}'''
def rules():
    k=lambda s:f'<span class="k">{s}</span>'
    return f'''<div class="page rl"><h1>{title("Grab ’Em by the Whisker")}</h1><div class="sub">3 to 6 players · about 15 minutes · playtest version 0.8.1 · you also need six D6, four D8, four D12 and about 50 cheese tokens</div><div class="cols">
<h2>Goal</h2><p>Everyone starts with cheese. Steal more. The first player with <b>9 cheese</b> wins at once.</p>
<h2>Set-up</h2><ol><li>Put the cheese tokens in a pile: the bank. Everyone takes 5.</li><li>Shuffle all the rats, Mystery and Cheese cards together. Deal eight each. If you have fewer than three rats, swap your hand for eight new cards.</li><li>Everyone puts three rats into their army, face up or face down, and keeps the other five cards. “Played face up” abilities don’t work during set-up.</li></ol>
<h2>Reading a rat</h2><p>{k(claw())}<b>Attack dice:</b> what it rolls when it attacks.<br>{k(shd())}<b>Defence dice:</b> what it rolls when it defends.<br>A dash means it can’t do that at all.</p><p>At the bottom are its clan (Water, Tree, Burrow) and its job (Muscle, Guard, Thief, Trickster). They only matter when an ability names them.</p>
<h2>Your turn</h2><ol><li><b>Draw</b> until you get a rat. Keep every card you draw. There is no hand limit.</li><li><b>Play</b> one rat, face up or face down. If your army has fewer than three rats, play two. You may also play one Mystery or Cheese card, before or after.</li><li><b>Attack</b> if you want.</li></ol>
<h2>Your army</h2><p>Up to five rats. To add a sixth, discard one first. If you don’t want to add a rat, discard one from your hand instead.</p>
<h2>Empty army</h2><p>If you lose your last rat, <b>play two rats from your hand straight away</b>, face up or face down, even if it isn’t your turn. If you have fewer than two rats in hand, draw until you have enough. “Played face up” abilities don’t work. If you were attacking, stop: your new rats can’t attack this turn.</p>
<h2>Face down</h2><p>Any rat can be played face down. It can’t attack and its ability is off. When you are attacked, you choose whether to send it. If you do, turn it face up before the dice are rolled. It stays face up, so if it survives it can attack later. Traps only work this way. You can always look at your own.</p>
<h2>Attacking</h2><ol><li>Pick a player who has cheese. Send one or two face-up rats.</li><li>They either defend with up to that many of their own rats, face up or face down, or give up 1 cheese.</li><li>Both sides roll and add up. The attacker rolls attack dice, the defender rolls defence dice.</li><li>Highest total wins. Ties go to the defender.</li></ol>
<p><b>Attacker wins:</b> steal cheese (see below). The defender discards one fighter. The attacker can’t attack again this turn.</p><p><b>Defender wins:</b> the attacker discards one fighter. They may attack again, or stop.</p><p>Rats don’t get tired. A rat that attacked can still defend.</p>
<h2>How much you steal</h2><p>Usually 1. If the winning attacker has matching dice, they steal more: <b>a pair steals 2, three the same steal 3.</b> The type of dice doesn’t matter, so a 5 on a D6 and a 5 on a D12 are a pair. Count the numbers after any re-rolls and flips. You can’t steal more than they have.</p>
<h2>Giving up a cheese</h2><p>Instead of defending, you can hand over 1 cheese. Nobody rolls and you don’t lose a rat. If none of your rats can defend, this is what happens.</p>
<h2>Robbed marker</h2><p>There is only one. When you lose cheese to an attack, take it. While you have it, <b>roll one extra D6</b> every time you defend or attack. It leaves you when someone else is robbed, or at the end of your turn.</p>
<h2>Order in a fight</h2><p>Traps and guesses, roll, change dice (your own effects first, then the enemy’s), add bonuses, then double or halve. Round halves down.</p>
<h2>Running out</h2><p>If the deck runs out, shuffle the discards. Used Cheese cards leave the game.</p>
<h2>Optional: call it</h2><p>Before rolling, each side picks one of its dice and says a number out loud. If that die lands on that number, <b>it counts double</b>. Check it before any re-rolls. It still counts as its own number for pairs. Try one game with this and one without.</p>
<h2>While you test</h2><p>Write down: minutes in total · who led half-way and who won · how often people gave up a cheese · whether the extra Robbed die felt right on attacks · how often an army was emptied.</p></div></div>'''
if __name__=="__main__":
    order=sorted(RD,key=lambda n:(["Water","Tree","Burrow","No clan"].index(RD[n][1]),n))
    fronts=[make(n) for n in order for _ in range(3 if n=="Blind Mouse" else 1)]; nr=len(fronts)
    fronts+=[make(n) for n in MD]+[make("Cheese")]*4+[robbed()]*2+[ref()]*6
    print(nr,len(MD),len(fronts),"missing art:",[n for n in list(RD)+list(MD) if n not in A])
    H='<meta charset="utf-8"><style>'+CSS2+'</style>'; pg=[fronts[i:i+18] for i in range(0,len(fronts),18)]
    note=lambda k,x="":f"Grab ’Em by the Whisker v0.8.1 · sheet {k} of {len(pg)}{x} · print at 100% · cards 44 × 67 mm for 45 × 68 mm mini Euro sleeves"
    F=[sheet(p,note(k+1)) for k,p in enumerate(pg)]; B=sheet([bk() for _ in range(18)],"Card backs · print one for each card sheet")
    open("one.html","w").write(H+rules()+"".join(F)+B)
    open("two.html","w").write(H+rules()+'<div class="page"></div>'+"".join(f+B for f in F))
    open("chk.html","w").write(H+'<body><div id="v" style="display:inline-grid;grid-template-columns:repeat(9,44mm);gap:3mm;padding:3mm;background:#fff">'+"".join([make(n) for n in order]+[make(n) for n in MD]+[make("Cheese"),robbed(),ref()])+'</div>')
    with sync_playwright() as p:
        b=p.chromium.launch(executable_path="/usr/bin/google-chrome"); q=b.new_page(device_scale_factor=1.35,viewport=dict(width=1800,height=1000)); q.goto("file:///home/claude/art2/chk.html"); q.wait_for_timeout(600)
        print("overflow:",q.evaluate("[...document.querySelectorAll('.card')].filter(c=>{const t=[...c.querySelectorAll('.tx')].pop(),f=c.querySelector('.ft,.lg2');return t.getBoundingClientRect().bottom>f.getBoundingClientRect().top-1}).map(c=>c.querySelector('.ti').innerText)"),"wide:",q.evaluate("[...document.querySelectorAll('.ti')].filter(c=>c.scrollWidth>c.clientWidth).map(c=>c.innerText)"))
        q.locator("#v").screenshot(path="chk.png")
        for s,o in (("one","Grab Em by the Whisker v0.8.1 print and play"),("two","Grab Em by the Whisker v0.8.1 double-sided")):
            q.goto(f"file:///home/claude/art2/{s}.html"); q.wait_for_timeout(500)
            if s=="one": print("rules overflow",q.evaluate("(()=>{const c=document.querySelector('.cols');return [c.getBoundingClientRect().bottom,c.scrollWidth-c.clientWidth]})()"))
            q.pdf(path=o+".pdf",prefer_css_page_size=True,print_background=True)
        b.close()
