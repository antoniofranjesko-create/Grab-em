"""Pictures for "Clans and bets": five new ones, and the existing ones in their new clan's colour. Run: python3 clans.py [check]"""
import io,re,sys,json,colorsys,subprocess
from kit import *
import lino
SCAV="#c9587f"; GRAVE="#8a5aa8"; CLANBG={"Water":"#3b7ca6","Tree":"#5b8f43","Burrow":"#d2693a","Grave":GRAVE,"Scavengers":SCAV,"Every clan":"#9a8f86"}
c=SCAV
def small_fry():
    b=floor(700)
    r=random.Random(5)
    for k,x in enumerate((262,318,372,520,574,626)):
        t=r.uniform(-9,9)+(x-445)*.05; h=r.uniform(250,330); b+=g(x,470,1,t,poly([(-26,40),(-24,-h),(24,-h-8),(27,40)],I)+poly([(-17,40),(-15,-h+10),(15,-h+4),(18,40)],lino.CHEESE)+poly([(4,40),(4,-h+8),(15,-h+6),(18,40)],"#d99a14"))
    b+=face(446,330,.74,-3,I,P,c,("w","w"),(0,-.2),32,"t")+g(382,424,.55,-70,paw(0,0,0,1,I,P,60,2))+g(512,424,.55,-110,paw(0,0,0,1,I,P,60,3))
    b+=cut([(214,408),(330,436),(446,444),(560,436),(676,408),(640,706),(446,716),(252,706)],I,60,3)+cut([(228,424),(330,450),(446,458),(560,450),(662,424),(628,692),(446,702),(264,692)],P,60,4)
    for x0,x1,x2,x3 in ((268,318,336,298),(372,420,424,384),(476,524,512,472),(580,628,600,556)): b+=poly([(x0,440),(x1,448),(x2+4,698),(x3+2,694)],c)
    b+=ring(446,574,62,I,3)+word(446,600,"S",84,P)
    return art(c,b)
def bin_diver():
    b=floor(690)+brush([(236,250),(200,180),(216,120)],9,P,2,.4,.4)+brush([(660,250),(700,190),(690,120)],9,P,3,.4,.4)
    b+=taper([(446,250),(520,170),(480,90),(560,40)],34,8,I,3)+taper([(372,330),(300,240),(250,196)],70,28,I,2)+feet(250,196,I,4,42,-1)+taper([(520,330),(600,250),(640,214)],70,28,I,4)+feet(640,214,I,4,42)
    b+=cut([(300,470),(312,330),(380,250),(450,232),(530,254),(590,336),(600,470)],I,34,4)+nicks([(360,330,70,66,13),(446,296,88,70,13),(530,336,108,66,13),(400,400,80,60,12),(496,400,98,60,12)])
    b+=cut([(230,400),(446,386),(664,400),(672,446),(446,462),(222,446)],I,60,2)+cut([(246,412),(446,400),(650,412),(654,434),(446,448),(240,434)],P,60,3)+poly([(250,446),(644,446),(612,706),(286,706)],I)
    for x0,x1 in ((306,330),(376,388),(446,446),(516,504),(588,564)): b+=poly([(x0-8,466),(x0+8,466),(x1+8,688),(x1-8,688)],P)
    b+=wedge(140,420,.55,-24)+wedge(760,360,.5,22)+g(150,250,.8,-30,brush([(-90,0),(80,0)],9,P,1,.8,.8)+"".join(brush([(x,-26),(x+8,26)],8,P,k,.6,.6) for k,x in enumerate((-50,-20,10,40)))+poly([(80,-34),(130,0),(80,34)],P)+poly([(-90,0),(-124,-28),(-116,0),(-124,28)],P))
    return art(c,b)
def leftovers():
    b=face(440,250,1.25,0,I,P,c,("w","w"),(.05,.6),30,"t")+floor(560,P,4)
    b+=ring(440,640,330,I,5,.34)+ring(440,634,306,P,6,.33)+ring(440,636,236,c,7,.3)+ring(440,634,226,P,8,.29)
    b+=g(440,626,1.12,-4,brush([(-190,0),(120,0)],15,I,1,.8,.8)+"".join(brush([(x+10,-l),(x-4,0),(x+10,l)],12,I,k,.5,.5) for k,(x,l) in enumerate(((-130,30),(-85,42),(-40,48),(5,46),(50,38))))+cut([(110,-46),(176,-34),(214,0),(176,34),(110,46),(96,0)],I,20,3)+ring(156,-10,11,P,2)+poly([(-186,0),(-244,-46),(-226,0),(-244,46)],I))
    b+=g(196,560,.9,60,paw(0,0,0,1,I,P,120,2))+g(690,556,.9,118,paw(0,0,0,1,I,P,120,3))+ring(620,690,9,I,1)+ring(240,700,8,I,2)+ring(660,640,7,I,3)
    return art(c,b)
def trolley_rat():
    b=floor(690)+rat(250,694,.86,0,1,eye="a",hd=(112,-206,-10))
    b+=brush([(392,430),(470,404),(520,640),(800,640)],20,I,2,1,1)
    for x,y,s,r in ((560,400,.72,-10),(690,388,.8,12),(620,330,.66,4),(770,420,.6,-8)): b+=wedge(x,y,s,r)
    b+=poly([(470,404),(846,404),(806,590),(506,590)],I)+poly([(486,420),(826,420),(792,574),(520,574)],P)
    for x in (540,600,660,720,780): b+=brush([(x,414),(660+(x-660)*.86,580)],10,I,x,1,1)
    for y in (464,512,552): b+=brush([(490,y),(818,y)],9,I,y,1,1)
    b+=ring(560,672,28,I,2)+ring(560,672,10,P,3)+ring(770,672,28,I,4)+ring(770,672,10,P,5)
    b+=brush([(40,330),(150,326)],10,P)+brush([(20,400),(110,398)],10,P)+brush([(50,260),(170,262)],9,P)
    return art(c,b)
def street_sweeper():
    b=floor(670)+rat(290,674,.92,0,1,eye="-",hd=(112,-206,6),tail=((-190,-90),(-260,-110),(-300,-190),(-250,-240)))
    b+=g(392,392,.8,-14,cut([(-96,-16),(-60,-86),(20,-104),(96,-66),(120,-20)],P,24,3)+cut([(60,-30),(150,-36),(190,-10),(80,-2)],P,20,4)+brush([(-92,-22),(110,-26)],11,I,2,1,1))
    b+=brush([(430,300),(640,600)],22,I,3,1,1)+taper([(420,520),(490,470),(540,450)],46,24,I,3)+feet(540,452,I,3,30)
    b+=g(664,632,1,-28,poly([(-70,-34),(66,-36),(70,-8),(-74,-6)],I)+cut([(-74,-8),(70,-8),(104,84),(-100,92)],P,30,3)+"".join(brush([(x,-6),(x*1.45,84)],7,I,k,.7,.4) for k,x in enumerate((-56,-30,-4,22,48))))
    r=random.Random(6); b+="".join(ring(r.uniform(745,860),r.uniform(560,668),r.uniform(7,15),I if k%2 else lino.CHEESE,k) for k in range(9))+wedge(812,500,.46,24)+wedge(752,604,.34,-14)
    b+=brush([(700,470),(760,410),(830,420)],10,P,1,.3,.3)+brush([(740,520),(800,460),(860,470)],9,P,2,.3,.3)
    return art(c,b)
NEW={"small-fry":small_fry,"bin-diver":bin_diver,"leftovers":leftovers,"trolley-rat":trolley_rat,"street-sweeper":street_sweeper}
def shift(svg,to):
    """move the picture's own clan colour, and tints of it, to the new clan's colour"""
    f=lambda h:colorsys.rgb_to_hls(*[int(h[i:i+2],16)/255 for i in (1,3,5)]); cnt=re.findall(r'#[0-9a-f]{6}',svg); old=[h for h in lino.CLAN.values() if h in cnt and h!="#efb21f"]+([SCAV] if SCAV in cnt else []); bg=max(old,key=cnt.count) if old else to; base,new=f(bg),f(to)
    def one(m):
        h=m.group(0); x=f(h)
        if h==bg: return to
        if h in (INK,PAPER,"#efb21f","#d99a14"): return h
        d=min(abs(x[0]-base[0]),1-abs(x[0]-base[0]))
        if d>.05 or x[2]<.12: return h
        l=max(0,min(1,new[1]+(x[1]-base[1]))); s=max(0,min(1,new[2]*x[2]/max(.01,base[2]))); return "#"+"".join(f"{round(v*255):02x}" for v in colorsys.hls_to_rgb(new[0],l,s))
    return re.sub(r'#[0-9a-f]{6}',one,svg)
def main():
    from deck14 import A
    from playwright.sync_api import sync_playwright
    from PIL import Image
    slug=lambda n:re.sub(r'[^a-z0-9]+','-',n.lower().replace("’","")).strip('-')
    S={slug(n):f for n,f in A.items()}; R=json.loads(subprocess.check_output(['node','-e',"console.log(JSON.stringify(require('/home/claude/grab-em/game/clans/cards').rats))"]))
    out={r['art']:(NEW[r['art']]() if r['art'] in NEW else S[r['art']](),r['clan']) for r in R.values()}; font=open('/home/claude/art2/fontsource-londrina-solid/package/files/londrina-solid-latin-900-normal.woff2','rb').read(); import base64
    H='<meta charset="utf-8"><style>@font-face{font-family:Lon;font-weight:900;src:url(data:font/woff2;base64,'+base64.b64encode(font).decode()+')}body{background:#fff;margin:0}.x{width:440px;height:374px;overflow:hidden;line-height:0}.x svg{width:100%;height:100%}</style>'+"".join(f'<div class="x" id="a-{k}">{shift(s,CLANBG[cl])}</div>' for k,(s,cl) in out.items())
    open('clans.html','w').write(H); import os; os.makedirs('/home/claude/grab-em/public/art/c',exist_ok=True); n=len(out); W=Image.new("RGB",(10*222,((n+9)//10)*190),"white")
    with sync_playwright() as p:
        b=p.chromium.launch(executable_path="/usr/bin/google-chrome"); q=b.new_page(viewport=dict(width=500,height=1200)); q.goto("file:///home/claude/art2/clans.html"); q.wait_for_timeout(900)
        for i,k in enumerate(sorted(out,key=lambda k:(out[k][1],k))):
            im=Image.open(io.BytesIO(q.locator("#a-"+k).screenshot())).convert("RGB"); im.save(f"/home/claude/grab-em/public/art/c/{k}.webp",quality=82,method=6); W.paste(im.resize((220,187)),((i%10)*222,(i//10)*190))
        b.close()
    W.save("/tmp/clans.png"); print(n,"pictures")
if __name__=="__main__": main()
