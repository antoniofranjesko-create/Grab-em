import re
from cards import *
import cards
D2={}
for l in open('/home/claude/sim/cards_v8.txt'):
    m=re.match(r'(.{15}) A (\d)D(\d+) D (\d)D(\d+)',l)
    if m: D2[m[1].strip()]=tuple(map(int,m.groups()[1:]))
def claw(): return f'<svg class="cl" viewBox="-50 -50 100 100">{"".join(poly([(x-9,-40),(x+10,-42),(x+2,0),(x-14,42),(x-8,0)],PAPER) for x in (-24,4,32))}</svg>'
def shd(): return f'<svg class="cl" viewBox="-50 -50 100 100">{poly([(-36,-38),(2,-33),(37,-39),(37,6),(20,30),(0,43),(-22,29),(-38,4)],PAPER)}</svg>'
none=f'<svg class="die" viewBox="-58 -58 116 116">{poly([(-34,-8),(35,-11),(36,9),(-35,11)],PAPER)}</svg>'
def card2(name,txt=None):
    a,b,c,d=D2[name]; h=card(name)
    if txt is not None: h=re.sub(r'<div class="tx">.*?</div>',f'<div class="tx">{txt}</div>',h)
    bar=f'<div class="bar">{claw()}<span>{"".join(die(b,0) for _ in range(a)) or none}</span></div><div class="bar r"><span>{"".join(die(d,0) for _ in range(c)) or none}</span>{shd()}</div>'
    h=re.sub(r'<div class="dice">.*?</div>','',h); h=re.sub(r'<svg class="sh".*?</svg>',bar,h,flags=re.S)
    return h
EX=f'''.bar{{position:absolute;left:0;top:1.6mm;height:7.2mm;background:{INK};display:flex;align-items:center;padding:0 1mm 0 1.4mm;gap:.5mm;clip-path:polygon(0 3%,97% 0,100% 96%,0 100%)}}.bar.r{{left:auto;right:0;padding:0 1.4mm 0 1mm;clip-path:polygon(3% 0,100% 4%,100% 100%,0 95%)}}.bar span{{display:flex}}.bar .die{{width:6.3mm;height:6.3mm}}.cl{{width:3.8mm;height:3.8mm}}'''
if __name__=="__main__":
    cs=[card2("Big Unit"),card2("Kingslayer","Can only attack the player with the most cheese (or tied for most)."),card2("Old Boiler","Asleep on duty."),card2("Nip",'<b class="w">Played face up.</b> Find Tuck in the deck or discard pile and take it. Reshuffle the deck. <b>In a fight together:</b> Nip and Tuck roll 2 D8s each.'),card2("Tuck",'<b class="w">Played face up.</b> Find Nip in the deck or discard pile and take it. Reshuffle the deck. <b>In a fight together:</b> Nip and Tuck roll 2 D8s each.'),card2("Landmine")]
    open("t.html","w").write('<meta charset="utf-8"><style>'+CSS+EX+'</style><body style="background:#fff"><div id="v" style="display:inline-grid;grid-template-columns:repeat(3,44mm);gap:4mm;padding:4mm;background:#fff">'+"".join(cs)+'</div>')
    with sync_playwright() as p:
        b=p.chromium.launch(executable_path="/usr/bin/google-chrome"); g=b.new_page(device_scale_factor=2.6,viewport=dict(width=900,height=1000)); g.goto("file:///home/claude/art2/t.html"); g.wait_for_timeout(400); g.locator("#v").screenshot(path="Attack and defence dice mock-up.png")
        print(g.evaluate("[...document.querySelectorAll('.card')].filter(c=>c.querySelector('.tx').getBoundingClientRect().bottom>c.querySelector('.ft').getBoundingClientRect().top-1).map(c=>c.querySelector('.ti').innerText)")); b.close()
