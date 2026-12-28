import sys,random
sys.path.insert(0,'/home/claude/sim')
from data6 import RATS,MYST
from draw import ART,back
from lino import *
from playwright.sync_api import sync_playwright
RD={r[0]:r for r in RATS}; MD=dict(MYST)
DEEP={"Water":"#24587a","Tree":"#3d6a2a","Burrow":"#a3451b","No clan":"#5f574f","Mystery":"#68408a","Cheese":"#8a5d00"}
WHEN={"WHEN ATTACKING":"Attacking.","WHEN DEFENDING":"Defending.","ANY FIGHT":"Any fight.","TRAP":"Trap!","WHEN PLAYED FACE UP":"Played face up.","WHILE IN YOUR ARMY":"While in your army.","RESTRICTED":"","NO ABILITY":""}
def die(f,k):
    P={6:[(-40,-37),(38,-41),(41,38),(-37,41)],8:[(2,-52),(50,2),(-1,51),(-51,-3)],12:[(1,-51),(50,-13),(30,45),(-32,43),(-49,-16)]}[f]
    return f'<svg class="die" viewBox="-58 -58 116 116">{poly([(x*1.16,y*1.16) for x,y in P],INK)}{poly(P,PAPER)}<text x="0" y="{17 if f!=12 else 20}" text-anchor="middle" font-family="Lon" font-weight="900" font-size="{54 if f==6 else 48}" fill="{INK}">{f}</text></svg>'
def shield(n):
    P=[(-40,-46),(2,-40),(41,-47),(42,6),(24,36),(0,53),(-26,34),(-42,4)]
    return f'<svg class="sh" viewBox="-58 -58 116 122">{poly([(x*1.17,y*1.15) for x,y in P],INK)}{poly(P,PAPER)}<text x="0" y="17" text-anchor="middle" font-family="Lon" font-weight="900" font-size="58" fill="{INK}">{n}</text></svg>'
SY={"Water":[(2,-50),(20,-18),(34,14),(22,42),(-4,50),(-28,38),(-33,10),(-16,-20)],"Tree":[(0,-52),(30,-6),(16,-8),(38,30),(9,28),(8,52),(-9,51),(-8,28),(-39,31),(-16,-8),(-30,-5)],"Burrow":[(-50,44),(-44,-2),(-20,-34),(12,-38),(40,-10),(50,43),(24,44),(18,14),(0,4),(-18,16),(-24,45)],"No clan":[(-36,-6),(36,-9),(37,8),(-35,10)]}
sym=lambda c,col:f'<svg class="sy" viewBox="-54 -56 108 112">{poly(SY[c],col)}</svg>'
def title(t):
    r=random.Random(t); return "".join(f'<i style="transform:rotate({r.uniform(-2.6,2.6):.1f}deg) translateY({r.uniform(-.22,.22):.2f}mm)">{ch if ch!=" " else "&nbsp;"}</i>' for ch in t)
def card(name,pic=None):
    if name in RD:
        _,clan,job,nd,f,sh,when,txt=RD[name]; trap=when=="TRAP"
        txt=txt.replace("IN A FIGHT TOGETHER:","<b>In a fight together:</b>")
        if when=="ANY FIGHT" and False: pass
        w=f'<b class="w">{WHEN[when]}</b> ' if WHEN[when] else ""
        if trap: txt+=' <span class="n">Only works if this attack turned it face up.</span>'
        top=f'<div class="dice">{"".join(die(f,k) for k in range(nd))}</div>{shield(sh)}'
        ft=f'<div class="ft">{sym(clan,PAPER if trap else INK)}<span>{clan} · {job}</span></div>'
    else:
        clan="Cheese" if name=="Cheese" else "Mystery"; trap=False; top=""; w="" 
        txt=("Take 1 cheese from the bank. Remove this card from the game." if name=="Cheese" else {"Double or Nothing":"You may bet 1 cheese. Pay the bank, then roll a D6.<br><b>4, 5 or 6:</b> take 2 cheese back.<br><b>1, 2 or 3:</b> it’s gone."}.get(name,MD.get(name)))+" <b>Then draw again.</b>"
        ft=f'<div class="ft"><span>{"Lucky find" if clan=="Cheese" else "Mystery · do this now"}</span></div>'
    return f'<div class="card {"trap" if trap else ""}" style="--d:{DEEP[clan]}"><div class="art">{ART[name]()}</div>{top}<div class="bd"><div class="ti {"lg" if len(name)>12 else ""}">{title(name)}</div><div class="tx">{w}{txt}</div>{ft}</div></div>'
P="/home/claude/art2/"
CSS=f'''@font-face{{font-family:Lon;font-weight:900;src:url(file://{P}fontsource-londrina-solid/package/files/londrina-solid-latin-900-normal.woff2)}}@font-face{{font-family:Lon;font-weight:400;src:url(file://{P}fontsource-londrina-solid/package/files/londrina-solid-latin-400-normal.woff2)}}
@font-face{{font-family:Atk;font-weight:400;src:url(file://{P}fontsource-atkinson-hyperlegible/package/files/atkinson-hyperlegible-latin-400-normal.woff2)}}@font-face{{font-family:Atk;font-weight:700;src:url(file://{P}fontsource-atkinson-hyperlegible/package/files/atkinson-hyperlegible-latin-700-normal.woff2)}}
@page{{size:A4;margin:0}}*{{box-sizing:border-box;-webkit-print-color-adjust:exact}}body{{margin:0;color:{INK};font-family:Atk}}
.card{{position:relative;width:44mm;height:67mm;background:{PAPER};overflow:hidden}}.art{{height:37.4mm;line-height:0}}
.bd{{position:absolute;left:0;right:0;top:36.9mm;bottom:0;background:{PAPER}}}.trap .bd{{background:{INK}}}.dice{{position:absolute;left:1.6mm;top:1.6mm;display:flex;gap:.2mm}}.die{{width:7.8mm;height:7.8mm}}.sh{{position:absolute;right:1.6mm;top:1.5mm;width:7.8mm;height:8.2mm}}
.ti{{font:900 17.5pt/1 Lon;padding:1.5mm 2.4mm 0;white-space:nowrap}}.ti i{{font-style:normal;display:inline-block}}.ti.lg{{font-size:15.5pt;padding-top:1.8mm}}
.tx{{padding:.7mm 2.5mm 0;font-size:8pt;line-height:1.14}}.w{{color:var(--d)}}.n{{font-size:7pt}}
.ft{{position:absolute;left:2.5mm;bottom:1.5mm;display:flex;align-items:center;gap:1mm;font:400 7.6pt/1 Lon;letter-spacing:.02em}}.sy{{width:2.9mm;height:3mm}}
.trap{{background:{INK};color:{PAPER}}}.trap .w{{color:#f0935f}}
.page{{position:relative;width:210mm;height:297mm;overflow:hidden;page-break-after:always}}.grid{{position:absolute;left:4.5mm;top:16.5mm;display:grid;grid-template-columns:repeat(3,67mm);grid-auto-rows:44mm}}
.rot{{position:relative;width:67mm;height:44mm;overflow:hidden}}.rot>div{{position:absolute;left:11.5mm;top:-11.5mm;transform:rotate(-90deg)}}.bk{{width:44mm;height:67mm;line-height:0}}
u{{position:absolute;background:#000}}.pn{{position:absolute;bottom:5mm;width:100%;text-align:center;font-size:7.5pt;color:#777}}'''
def sheet(cells,note,rows=6):
    m="".join(f'<u style="left:{4.5+k*67-.05}mm;top:{y}mm;width:.15mm;height:4mm"></u>' for k in range(4) for y in (11,17+rows*44))+"".join(f'<u style="top:{16.5+k*44-.05}mm;left:{x}mm;height:.15mm;width:3mm"></u>' for k in range(rows+1) for x in (.8,206.2))
    return f'<div class="page">{m}<div class="grid">{"".join(f"<div class=rot>{c}</div>" for c in cells)}</div><div class="pn">{note}</div></div>'
bk=lambda:f'<div class="bk">{back()}</div>'
if __name__=="__main__":
    names=list(ART); H='<meta charset="utf-8"><style>'+CSS+'</style>'
    open("s.html","w").write(H+sheet([card(n) for n in names]+[bk() for _ in range(10)],"Grab ’Em by the Whisker · art samples v2 · print at 100% · cards are 44 × 67 mm, for 45 × 68 mm mini Euro sleeves"))
    open("v.html","w").write(H+'<body style="background:#fff"><div id="v" style="display:inline-grid;grid-template-columns:repeat(3,44mm);gap:4mm;padding:4mm;background:#fff">'+"".join(card(n) for n in names)+bk()+'</div>')
    with sync_playwright() as p:
        b=p.chromium.launch(executable_path="/usr/bin/google-chrome"); g=b.new_page(device_scale_factor=2.6,viewport=dict(width=900,height=1000))
        g.goto("file:///home/claude/art2/v.html"); g.wait_for_timeout(400)
        print("text too long:",g.evaluate("[...document.querySelectorAll('.card')].filter(c=>c.querySelector('.tx').getBoundingClientRect().bottom>c.querySelector('.ft').getBoundingClientRect().top-1).map(c=>c.querySelector('.ti').innerText)"),"title too wide:",g.evaluate("[...document.querySelectorAll('.ti')].filter(c=>c.scrollWidth>c.clientWidth).map(c=>c.innerText)"))
        g.locator("#v").screenshot(path="view.png")
        g.goto("file:///home/claude/art2/s.html"); g.wait_for_timeout(400); g.pdf(path="s.pdf",prefer_css_page_size=True,print_background=True); b.close()
