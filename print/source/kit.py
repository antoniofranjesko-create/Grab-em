from draw import *
from lino import *
P,I=PAPER,INK
def g(x,y,s=1,r=0,b="",fx=1): return f'<g transform="translate({x} {y}) rotate({r}) scale({s*fx:.3f} {s})">{b}</g>'
def floor(y=650,c=P,seed=3): return cut([(-40,y+4),(200,y-6),(460,y+5),(700,y-5),(930,y+3),(930,830),(-40,830)],c,120,seed)
def ear(x,y,s=1,r=0,col=I,inn=P): return g(x,y,s,r,cut([(-30,20),(-44,-34),(-14,-78),(30,-70),(46,-24),(30,20)],col,26,4)+brush([(-10,4),(-18,-32),(8,-54)],14,inn,3,.3,.2))
def feet(x,y,col=I,n=3,l=24,d=1): return "".join(taper([(x,y),(x+d*l*math.cos(a),y+l*math.sin(a))],11,5,col,k+1,12) for k,a in enumerate([-.35+.42*i for i in range(n)]))
def Eye(x,y,r=18,kind="o",look=(.25,.1),w=P,k=I):
    if kind=="x": return brush([(x-r,y-r),(x+r,y+r)],r*.5,w,1,.6,.6)+brush([(x+r,y-r),(x-r,y+r)],r*.5,w,2,.6,.6)
    if kind=="-": return brush([(x-r,y-r*.2),(x,y+r*.5),(x+r,y-r*.2)],r*.55,w,1,.3,.3)
    if kind=="^": return brush([(x-r,y+r*.5),(x,y-r*.4),(x+r,y+r*.5)],r*.55,w,1,.3,.3)
    o=ring(x,y,r,w,3)+ring(x+look[0]*r,y+look[1]*r,r*(.42 if kind!="w" else .22),k,4)
    if kind=="a": o+=poly([(x-r*1.4,y-r*1.5),(x+r*1.3,y-r*.55),(x+r*1.2,y-r*1.6),(x-r*1.2,y-r*2)],k)+brush([(x-r*1.2,y-r*1.25),(x+r*1.2,y-r*.35)],r*.34,w,2,.4,.4)
    return o
def headp(eye="o",open=0,col=I,inn=P,nose=P,look=(.25,.1),teeth=True,wh=True,e=1,er=0):
    """head in profile, facing right, pivot at the neck (0,0)"""
    o=""
    if open:
        o+=g(30,22,1,open,cut([(-50,-20),(40,-14),(120,-6),(160,8),(130,34),(40,44),(-50,40)],col,24,5)+(poly([(122,-28),(140,-26),(140,6),(124,6)],inn) if teeth else ""))
    o+=cut([(-60,-30),(-20,-86),(40,-104),(110,-70),(190,-18),(212,10),(196,32),(120,42),(20,50),(-60,40)],col,28,3)+ear(-14,-82,e,er,col,inn)+ring(202,8,14,nose,2)+Eye(76,-46,17,eye,look,inn,col)
    if teeth: o+=poly([(158,30),(173,28),(172,66 if open else 54),(160,64 if open else 54)],inn)+poly([(177,28),(190,26),(187,62 if open else 50),(176,64 if open else 53)],inn)
    if wh: o+="".join(brush([(146,8+k*8),(86,2+k*20),(24,-4+k*32)],6,inn,k+2,.9,.15) for k in range(3))
    return o
def rat(x,y,s=1,r=0,fx=1,legs=((-150,0),(-96,0),(74,0),(124,0)),tail=((-190,-90),(-270,-70),(-330,-130),(-390,-110)),hd=(112,-190,0),hump=1,col=I,inn=P,marks=True,**k):
    """whole rat in profile, facing right, standing on y=0"""
    o=taper(list(tail),32,7,col,2)
    for i,(fxx,fy) in enumerate(legs):
        rx=-140 if i<2 else 78; o+=taper([(rx+(i%2)*26,-110),((rx+fxx)/2+(16 if i<2 else -8),(-110+fy)/2-6),(fxx,fy-8)],66 if i<2 else 52,24,col,i+1)+feet(fxx,fy-8,col)
    o+=cut([(-196,-70),(-222,-150*hump),(-170,-238*hump),(-50,-272*hump),(70,-250*hump),(146,-190),(140,-110),(60,-66),(-60,-52),(-150,-46)],col,34,4)
    if marks: o+=nicks([(-160,-190*hump,-24,64,12),(-110,-216*hump,-10,70,12),(-30,-222*hump,4,66,12),(-170,-130*hump,-14,56,11),(-90,-150*hump,-2,62,11),(0,-150*hump,8,54,11)],inn)
    o+=g(hd[0],hd[1],1,hd[2],headp(col=col,inn=inn,**k)); return g(x,y,s,r,o,fx)
def face(x,y,s=1,r=0,col=I,inn=P,nose=None,eyes=("o","o"),look=(0,.1),er=26,mouth="t",ears=True,esc=1,wide=1,wh=True,brow=False):
    o=""
    if ears: o+=ear(-96*wide,-128,1.15*esc,-28,col,inn)+g(96*wide,-128,1.15*esc,28,cut([(-30,20),(-46,-24),(-30,-70),(14,-78),(44,-34),(30,20)],col,26,4)+brush([(10,4),(18,-32),(-8,-54)],14,inn,3,.3,.2))
    o+=cut([(-124*wide,-50),(-92*wide,-138),(0,-166),(92*wide,-138),(124*wide,-50),(92*wide,40),(44,104),(0,118),(-44,104),(-92*wide,40)],col,32,5)
    o+=Eye(-50*wide,-46,er,eyes[0],look,inn,col)+Eye(50*wide,-46,er,eyes[1],look,inn,col)
    if brow: o+=poly([(-104*wide,-100),(-14,-62),(-16,-86),(-98*wide,-126)],inn)+poly([(104*wide,-100),(14,-62),(16,-86),(98*wide,-126)],inn)
    o+=cut([(-24,46),(0,38),(24,46),(12,70),(-12,70)],nose or inn,14,2)
    if wh: o+=whisk(-34,64,-1,inn,130,7,(-22,2,24))+whisk(34,64,1,inn,130,7,(-22,2,24))
    if mouth=="t": o+=poly([(-20,84),(-2,82),(-2,120),(-17,118)],inn)+poly([(2,82),(20,84),(17,118),(2,120)],inn)
    if mouth=="s": o+=brush([(-40,84),(0,100),(40,84)],9,inn,2,.3,.3)
    return g(x,y,s,r,o)
def d6(x,y,s=1,r=0,n=5,col=P,line=I):
    pos={1:[(0,0)],2:[(-.5,-.5),(.5,.5)],3:[(-.55,-.55),(0,0),(.55,.55)],4:[(-.5,-.5),(.5,-.5),(-.5,.5),(.5,.5)],5:[(-.55,-.55),(.55,-.55),(0,0),(-.55,.55),(.55,.55)],6:[(-.5,-.6),(-.5,0),(-.5,.6),(.5,-.6),(.5,0),(.5,.6)]}[n]
    q=[(-50,-47),(48,-51),(51,48),(-47,51)]
    return g(x,y,s,r,poly([(a*1.13,b*1.13) for a,b in q],line)+poly(q,col)+"".join(ring(a*50,b*50,9.5,line,i+1) for i,(a,b) in enumerate(pos)))
def rays(x,y,r0,r1,n,col=P,w=11,a0=0,a1=360,seed=1):
    r=random.Random(seed);o=""
    for k in range(n):
        a=math.radians(a0+(a1-a0)*k/n+r.uniform(-4,4)); q=r1*r.uniform(.82,1.12)
        o+=nick(x+r0*math.cos(a),y+r0*math.sin(a),math.degrees(a),q-r0,w,col)
    return o
def star(x,y,r,n=9,col=P,seed=1,inn=.5):
    q=random.Random(seed); return poly([(x+(r if k%2==0 else r*inn)*q.uniform(.86,1.14)*math.cos(math.pi*k/n),y+(r if k%2==0 else r*inn)*q.uniform(.86,1.14)*math.sin(math.pi*k/n)) for k in range(2*n)],col)
def zz(x,y,s,r=0,col=P): return g(x,y,s,r,poly([(-40,-50),(44,-54),(44,-30),(-6,24),(44,20),(46,48),(-46,52),(-46,28),(4,-26),(-40,-22)],col))
def drop(x,y,s=1,r=0,col=P): return g(x,y,s,r,cut([(0,-40),(12,-10),(20,10),(10,28),(-8,28),(-19,10),(-10,-12)],col,12,2))
def word(x,y,t,fs,col=I,r=0): return f'<text x="{x}" y="{y}" transform="rotate({r} {x} {y})" text-anchor="middle" font-family="Lon" font-weight="900" font-size="{fs}" fill="{col}">{t}</text>'
W_,T_,B_,M_=CLAN["Water"],CLAN["Tree"],CLAN["Burrow"],CLAN["Mystery"]
def sheet(names,out,cols=6):
    import base64
    from playwright.sync_api import sync_playwright
    f=base64.b64encode(open('/home/claude/art2/fontsource-londrina-solid/package/files/londrina-solid-latin-900-normal.woff2','rb').read()).decode()
    bar=f'<div style="position:absolute;left:0;top:10px;width:82px;height:35px;background:#19161388"></div><div style="position:absolute;right:0;top:10px;width:64px;height:35px;background:#19161388"></div>'
    c="".join(f'<div style="position:relative;width:220px;height:187px;overflow:hidden">{fn()}{bar}<b style="position:absolute;left:3px;bottom:0;font:11px sans-serif;background:#fff">{n}</b></div>' for n,fn in names.items())
    with sync_playwright() as p:
        b=p.chromium.launch(executable_path="/usr/bin/google-chrome");q=b.new_page(viewport=dict(width=cols*226,height=400),device_scale_factor=1.2);q.set_content(f'<style>@font-face{{font-family:Lon;font-weight:900;src:url(data:font/woff2;base64,{f})}}svg{{line-height:0;display:block}}</style><body style="margin:0;display:flex;flex-wrap:wrap;gap:6px">{c}');q.wait_for_timeout(200);q.screenshot(path=out,full_page=True);b.close()
