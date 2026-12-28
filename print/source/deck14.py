# Printable cards for rules v0.14. Every name, die and word comes from the live game's card file.
import json,subprocess,re
from two import *            # layout helpers: die, claw, shd, none, title, sym, sheet, bk, CSS, EX
from cards import DEEP,CSS,sheet,bk,title,sym,die
from deck8 import A as A8
from myst2 import ART2
from lino import INK,PAPER
V="0.14"; A=dict(A8); A.update(ART2)
D=json.loads(subprocess.check_output(['node','-e',"const c=require('/home/claude/grab-em/game/cards');console.log(JSON.stringify(c))"])); R,M=D['rats'],D['mystery']
dd=lambda x:"".join(die(x[1],0) for _ in range(x[0])) or none
def make(n):
    if n in R:
        r=R[n]; clan,job,trap=r['clan'],r['job'],bool(r.get('trap'))
        top=f'<div class="bar">{claw()}<span class="n{r["atk"][0]}">{dd(r["atk"])}</span></div><div class="bar r"><span class="n{r["def"][0]}">{dd(r["def"])}</span>{shd()}</div>'
        ft=f'<div class="ft">{sym(clan,PAPER if trap else INK)}<span>{clan} · {job}</span></div>'; w=f'<b class="w">{r["when"]}</b> ' if r['when'] else ""; t=r['text']
    else: clan,trap,top,w,t="Mystery",False,"","",M[n]['text']; ft='<div class="ft"><span>Mystery · play on your turn</span></div>'
    size="xs" if len(re.sub('<[^>]+>','',w+t))>122 else ""
    return f'<div class="card {"trap" if trap else ""}" style="--d:{DEEP[clan]}"><div class="art">{A[n]()}</div>{top}<div class="bd"><div class="ti {"lg" if len(n)>12 else ""}">{title(n)}</div><div class="tx {size}">{w}{t}</div>{ft}</div></div>'
BG={"Water":"#3b7ba8","Tree":"#5a8f3d","Burrow":"#d2673a","Mystery":"#8a5aa8"}
def blank(c): return f'<div class="card" style="--d:{DEEP[c]}"><div class="art" style="background:{BG[c]}"></div>'+('' if c=="Mystery" else f'<div class="bar">{claw()}<span class="gap"></span></div><div class="bar r"><span class="gap"></span>{shd()}</div>')+f'<div class="bd"><div class="wl" style="margin-top:7.5mm"></div><div class="wl"></div><div class="wl"></div><div class="wl"></div><div class="ft">{"" if c=="Mystery" else sym(c,INK)}<span>{c} · your idea</span></div></div></div>'
k=lambda s:f'<span class="k">{s}</span>'
def ref(): return f'''<div class="card ref"><div class="ti">{title("Your turn")}</div><div class="tx"><b>1 Draw</b> until you get a rat.<br><b>2 Play</b> a rat (two if you have fewer than three) and one Mystery card.<br><b>3 Attack</b> once, or draw one more card.</div><div class="ti">{title("A fight")}</div><div class="tx"><b>Both stack 1 to 3 rats</b> in secret, or the defender gives up 1 cheese.<br><b>Front rats duel.</b> Ties: defender. Loser dies, winner stays.<br><b>Attacker</b> may go home after a duel.<br><b>Win:</b> steal 1, or 2 with two rats left.<br><b>Lost a rat defending?</b> Your first defender gets an extra D6.<br><b>No rats left?</b> Play three.</div><div class="lg2">{k(claw())} attack &nbsp; {k(shd())} defend</div></div>'''
def rules(): return f'''<div class="page rl"><h1>{title("Grab ’Em by the Whisker")}</h1><div class="sub">3 to 6 players, best with 4 or 5 · about 15 minutes · playtest version {V}</div><div class="cols">
<h2>You need</h2><p>The 75 cards, a How to Play card each, <b>four D6 and four D8 to share</b>, and <b>5 cheese tokens per player</b> (coins will do). Only two players fight at a time. Short of dice? The attacker rolls first, then the defender uses the same dice. Still short? Roll one again and add it.</p>
<h2>Goal</h2><p>Steal cheese from each other. The first player with <b>9 cheese</b> wins at once.</p>
<h2>Set-up</h2><ol><li>Everyone takes 5 cheese. Shuffle all the cards and deal eight each. Fewer than three rats? Swap your hand for eight new cards.</li><li>Choose who goes first. Everyone puts three rats in front of them, face up. This is your army. <b>Whoever plays last puts down four.</b></li><li>Keep the rest in your hand. “When played” powers don’t work during set-up.</li></ol>
<h2>Reading a rat</h2><p>{k(claw())}<b>Claws:</b> the dice it rolls to attack.<br>{k(shd())}<b>Shield:</b> the dice it rolls to defend.<br>A dash means it can’t. At the bottom are its clan (Water, Tree, Burrow) and its job (Muscle, Guard, Thief, Trickster).</p>
<h2>Your turn</h2><ol><li><b>Draw</b> until you get a rat. Keep every card. There is no hand limit.</li><li><b>Play</b> one rat if you like, or two if your army has fewer than three. You may also play one Mystery card.</li><li><b>Attack</b> once. Or draw one more card instead and end your turn.</li></ol>
<h2>Attacking</h2><ol><li>Name a player with cheese. Secretly pick one, two or three of your rats and put them in a face-down stack, first fighter on top.</li><li>The defender secretly does the same with their rats, <b>or gives up 1 cheese</b> and there is no fight.</li><li>Both turn up their top rat. The attacker rolls attack dice, the defender rolls defence dice. Add any bonuses.</li><li><b>The higher total wins. Ties go to the defender.</b> The loser is discarded. The winner stays and rolls again against the next rat.</li><li>After any duel the attacker may <b>go home</b>. The rats still alive are safe, but nothing is stolen.</li><li>The fight ends when one stack is empty. Rats still alive go back to their army.</li></ol>
<h2>How much you steal</h2><p>If the attackers win: <b>1 cheese, or 2 if two or more of them are still standing.</b> Some cards add 1. <b>Nobody gains more than 3 cheese in one turn.</b></p>
<h2>Losing rats</h2><p>Leave each rat you lose while defending next to your army. It is dead and counts as discarded, but <b>your first defender rolls an extra D6 for each one</b>. Clear them away when your next turn starts.</p>
<h2>No rats left?</h2><p>Put three rats from your hand into your army straight away, drawing if you are short. “When played” powers don’t work.</p>
<h2>When powers work</h2><p><b>Attacking, Defending, Fighting:</b> while it is the front rat.<br><b>Waiting:</b> while it is alive behind the front rat. Show it when it helps.<br><b>At home:</b> while it is in your army and not in the fight.<br><b>Dies:</b> when it loses its duel.<br><b>First, last, alone:</b> its place in the stack you sent.<br><b>In your line:</b> front or waiting. A <b>Combo</b> counts every rat you sent.</p>
<h2>Traps</h2><p>The black cards. A trap must <b>hide behind another rat</b>. It goes off when it steps up to the front, for its first duel only, attacking or defending. In first place it does nothing.</p>
<h2>Order in a duel</h2><p>Traps, then calls and guesses, then roll. Change your own dice, then the enemy’s effects, then add bonuses, then double or halve. Round halves down.</p>
<h2>Small print</h2><p>Took a card from the deck? Shuffle it. Taking a card from a hand: don’t look, unless the card says so. Deck empty? Shuffle the discards.</p>
<h2>While you test</h2><p>Write down: minutes in total · who led half-way and who won · how often people gave up a cheese or went home · which card felt too strong or useless · anything you had to look up twice.</p></div></div>'''
CSS3=CSS+EX+f'''.xs{{font-size:7.15pt;line-height:1.12}}.bar .n3 .die{{width:5.5mm;height:5.5mm}}.gap{{width:9mm}}.wl{{margin:0 2.5mm 3.6mm;border-bottom:.2mm solid {INK}55;height:1mm}}
.ref .ti{{font-size:14pt;padding-top:1.6mm}}.ref .tx{{font-size:7.05pt;line-height:1.13;padding-top:.3mm}}.lg2{{position:absolute;left:2.5mm;bottom:1.5mm;font:400 7.4pt/1 Lon;display:flex;align-items:center}}.k{{background:{INK};display:inline-flex;padding:.5mm;margin-right:.8mm}}.k .cl{{width:2.5mm;height:2.5mm}}
.rl{{padding:11mm 14mm}}.rl h1{{font:900 34pt/1 Lon;margin:0}}.rl h1 i{{font-style:normal;display:inline-block}}.rl .sub{{font-size:9.5pt;margin:1mm 0 3.5mm}}.cols{{columns:2;column-gap:9mm;font-size:10.3pt;line-height:1.28;height:252mm;column-fill:balance}}.cols h2{{font:900 15pt/1 Lon;margin:3.2mm 0 .8mm;color:#a5331e;break-after:avoid}}.cols h2:first-child{{margin-top:0}}.cols p{{margin:0 0 1mm}}.cols ol{{margin:0;padding-left:4.6mm}}.cols li{{margin-bottom:.55mm}}.cols .k{{padding:.5mm;vertical-align:-1mm;margin:0 .6mm 0 0}}'''
if __name__=="__main__":
    order=sorted(R,key=lambda n:(["Water","Tree","Burrow","No clan"].index(R[n]['clan']),n)); fronts=[make(n) for n in order for _ in range(3 if n=="Blind Mouse" else 1)]; nr=len(fronts)
    fronts+=[make(n) for n in M]+[ref()]*6; nb=(-len(fronts))%18; fronts+=[blank(c) for c in (["Water","Tree","Burrow"]*3+["Mystery"]*9)[:nb]]
    print("rats",nr,"mystery",len(M),"cards",nr+len(M),"cells",len(fronts),"blanks",nb)
    H='<meta charset="utf-8"><style>'+CSS3+'</style>'; pg=[fronts[i:i+18] for i in range(0,len(fronts),18)]
    F=[sheet(p,f"Grab ’Em by the Whisker {V} · sheet {i+1} of {len(pg)} · print at 100% · cards 44 × 67 mm, for 45 × 68 mm mini Euro sleeves") for i,p in enumerate(pg)]; B=sheet([bk() for _ in range(18)],"Card backs · one for each card sheet")
    open("one.html","w").write(H+rules()+"".join(F)+B); open("two.html","w").write(H+rules()+'<div class="page"></div>'+"".join(f+B for f in F))
    open("chk.html","w").write(H+'<body><div id="v" style="display:inline-grid;grid-template-columns:repeat(10,44mm);gap:3mm;padding:3mm;background:#fff">'+"".join([make(n) for n in order]+[make(n) for n in M]+[ref(),blank("Water"),blank("Mystery")])+'</div>')
    with sync_playwright() as p:
        b=p.chromium.launch(executable_path="/usr/bin/google-chrome"); q=b.new_page(device_scale_factor=1.7,viewport=dict(width=1850,height=1000)); q.goto("file:///home/claude/art2/chk.html"); q.wait_for_timeout(700)
        print("text too long:",q.evaluate("[...document.querySelectorAll('.card')].filter(c=>{const t=[...c.querySelectorAll('.tx')].pop(),f=c.querySelector('.ft,.lg2');return t&&t.getBoundingClientRect().bottom>f.getBoundingClientRect().top-1}).map(c=>c.querySelector('.ti').innerText+' '+Math.round([...c.querySelectorAll('.tx')].pop().getBoundingClientRect().bottom-c.querySelector('.ft,.lg2').getBoundingClientRect().top))"),"| title too wide:",q.evaluate("[...document.querySelectorAll('.ti')].filter(c=>c.scrollWidth>c.clientWidth).map(c=>c.innerText)"),"| dice bars touch:",q.evaluate("[...document.querySelectorAll('.card')].filter(c=>{const[a,b]=c.querySelectorAll('.bar');return a&&b&&a.getBoundingClientRect().right>b.getBoundingClientRect().left-2}).map(c=>c.querySelector('.ti').innerText)"))
        q.locator("#v").screenshot(path="chk.png")
        for s,o in (("one","Grab Em by the Whisker v0.14 print and play"),("two","Grab Em by the Whisker v0.14 double-sided")):
            q.goto(f"file:///home/claude/art2/{s}.html"); q.wait_for_timeout(600)
            if s=="one": print("rules page: spill",q.evaluate("(()=>{const c=document.querySelector('.cols');const L=[...c.children].map(x=>x.getBoundingClientRect());return [Math.round(Math.max(...L.map(r=>r.bottom))),'of',Math.round(c.closest('.page').getBoundingClientRect().bottom),'sideways',c.scrollWidth-c.clientWidth]})()"))
            q.pdf(path=o+".pdf",prefer_css_page_size=True,print_background=True)
        b.close()
