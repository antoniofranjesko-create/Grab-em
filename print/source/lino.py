"""Hand-cut print look: flat ink, paper and one spot colour. No gradients, glows, blurs or noise."""
import math, random
INK="#191613"; PAPER="#f2e8d3"; CHEESE="#efb21f"
CLAN={"Water":"#3b7ca6","Tree":"#5b8f43","Burrow":"#d2693a","No clan":"#9a8f86","Mystery":"#8a5aa8","Cheese":"#efb21f"}
def spl(P,closed=True,n=10):
    m=len(P);o=[]
    for i in range(m if closed else m-1):
        g=(lambda k:P[k%m]) if closed else (lambda k:P[max(0,min(m-1,k))])
        a,b,c,d=g(i-1),g(i),g(i+1),g(i+2)
        for k in range(n):
            t=k/n;o.append(tuple(.5*(2*b[j]+(c[j]-a[j])*t+(2*a[j]-5*b[j]+4*c[j]-d[j])*t*t+(3*b[j]-a[j]-3*c[j]+d[j])*t**3) for j in (0,1)))
    if not closed:o.append(P[-1])
    return o
def D(p,closed=True): return "M"+"L".join(f"{x:.1f} {y:.1f}" for x,y in p)+("Z" if closed else "")
def knife(P,closed=True,step=30,seed=1,smooth=True):
    """cut a curve the way a blade does: short straight facets of uneven length"""
    r=random.Random(seed); S=spl(P,closed,16) if smooth else P; o=[S[0]];acc=0;nx=step*r.uniform(.5,1.5)
    for i in range(1,len(S)):
        acc+=math.dist(S[i-1],S[i])
        if acc>=nx: o.append((S[i][0]+r.uniform(-1.6,1.6),S[i][1]+r.uniform(-1.6,1.6)));acc=0;nx=step*r.uniform(.45,1.55)
    if not closed:o.append(S[-1])
    return o
def cut(P,fill=INK,step=30,seed=1,smooth=True): return f'<path d="{D(knife(P,True,step,seed,smooth))}" fill="{fill}"/>'
def poly(P,fill=INK): return f'<path d="{D(P)}" fill="{fill}"/>'
def brush(P,w=10,col=INK,seed=1,a=.35,b=.25,step=26):
    """a stroke with pressure: swells in the middle, thin at the ends"""
    S=knife(P,False,step,seed); n=len(S); L=[];R=[]
    for i,(x,y) in enumerate(S):
        p=S[max(0,i-1)];q=S[min(n-1,i+1)];l=math.dist(p,q) or 1;t=i/max(1,n-1)
        k=w/2*(a+(1-a)*math.sin(math.pi*min(1,t*1.15+.04))) if t<.5 else w/2*(b+(1-b)*math.sin(math.pi*min(1,.04+t*.96)))
        ux,uy=-(q[1]-p[1])/l*k,(q[0]-p[0])/l*k; L.append((x+ux,y+uy));R.append((x-ux,y-uy))
    return f'<path d="{D(L+R[::-1])}" fill="{col}"/>'
def taper(P,w0,w1,col=INK,seed=1,step=30):
    S=knife(P,False,step,seed);n=len(S);L=[];R=[]
    for i,(x,y) in enumerate(S):
        p=S[max(0,i-1)];q=S[min(n-1,i+1)];l=math.dist(p,q) or 1;k=(w0+(w1-w0)*i/max(1,n-1))/2
        ux,uy=-(q[1]-p[1])/l*k,(q[0]-p[0])/l*k; L.append((x+ux,y+uy));R.append((x-ux,y-uy))
    return f'<path d="{D(L+R[::-1])}" fill="{col}"/>'
def nick(x,y,ang,l,w=9,col=PAPER):
    """one gouge mark: blunt where the tool goes in, sharp where it lifts"""
    c,s=math.cos(math.radians(ang)),math.sin(math.radians(ang))
    P=[(0,-w*.32),(l*.18,-w*.5),(l*.6,-w*.34),(l,0),(l*.55,w*.3),(l*.14,w*.5),(0,w*.28)]
    return poly([(x+a*c-b*s,y+a*s+b*c) for a,b in P],col)
def inked(g,w=9,line=INK):
    import re
    return f'<g stroke="{line}" stroke-width="{w*2}" stroke-linejoin="round">{re.sub(r'fill="#[0-9a-f]+"',f'fill="{line}"',g)}</g>'+g
def nicks(rows,col=PAPER): return "".join(nick(*r,col=col) for r in rows)
def ring(x,y,r,col,seed=1,sq=1): return cut([(x+r*math.cos(a),y+r*sq*math.sin(a)) for a in [i*math.pi/4 for i in range(8)]],col,max(5,r*.3),seed)
def eye(x,y,r,look=(0,0),pr=.42,white=PAPER,seed=3): return ring(x,y,r,white,seed)+ring(x+look[0]*r,y+look[1]*r,r*pr,INK,seed+1)
def wedge(x,y,s=1,rot=0,col=CHEESE,line=INK,ghost=False):
    top=[(-112,22),(60,-78),(118,-52),(122,2)];side=[(-112,22),(122,2),(118,78),(-106,92)]
    if ghost:
        return f'<g transform="translate({x} {y}) rotate({rot}) scale({s})">'+"".join(f'<path d="{D(q)}" fill="none" stroke="{line}" stroke-width="9" stroke-dasharray="26 17" stroke-linejoin="round"/>' for q in (top,side))+'</g>'
    g=poly([(-112,22),(60,-78),(118,-52),(122,2),(118,78),(-106,92)],col)+brush([(-112,24),(10,14),(122,3)],10,line,4)+ring(-44,62,17,line,2,.8)+ring(38,48,22,line,5,.8)+ring(96,56,11,line,7)+ring(44,-30,15,line,8,.6)
    return f'<g transform="translate({x} {y}) rotate({rot}) scale({s})">{g}</g>'
def paw(x,y,rot=0,s=1,col=INK,claw=PAPER,arm=260,seed=1,line=None):
    """open paw, pressing down, pointing right"""
    g=taper([(-arm,24),(-arm*.5,-6),(-20,0)],100,70,col,seed)+cut([(-50,-38),(16,-50),(50,-30),(54,26),(16,48),(-50,38)],col,20,seed)
    cl=""
    for k,(dy,l,a) in enumerate(((-36,66,-20),(-13,86,-6),(13,84,7),(36,62,22))):
        c,q=math.cos(math.radians(a)),math.sin(math.radians(a)); ex,ey=34+l*c,dy+l*q
        f=taper([(20,dy),(34+l*.55*c,dy+l*.55*q-5),(ex,ey)],26,20,col,seed+k); g+=inked(f,5,line) if line else f
        cl+=poly([(ex-5,ey-9),(ex+28*c-5*q,ey+28*q+5),(ex-5,ey+9)],claw)
    if line: g=inked(taper([(-arm,24),(-arm*.5,-6),(-20,0)],100,70,col,seed)+cut([(-50,-38),(16,-50),(50,-30),(54,26),(16,48),(-50,38)],col,20,seed),6,line)+g[g.index("<g stroke"):]
    return f'<g transform="translate({x} {y}) rotate({rot}) scale({s})">{g}{cl}</g>'
def fist(x,y,rot=0,s=1,col=INK,cutc=PAPER,arm=300,seed=1):
    """a paw pinching something: thumb and finger meet at (0,0)"""
    g=taper([(-arm-110,40),(-arm*.5-110,20),(-110,10)],104,76,col,seed)+cut([(-150,-44),(-70,-62),(-24,-40),(-10,2),(-30,48),(-90,62),(-150,46)],col,24,seed)
    g+=taper([(-60,-46),(-18,-44),(6,-4)],32,20,col,2)+taper([(-70,48),(-22,40),(6,4)],34,20,col,3)
    g+=brush([(-104,-34),(-66,-30),(-52,-16)],8,cutc,1,.3,.2)+brush([(-108,-8),(-72,-6),(-58,6)],8,cutc,2,.3,.2)+brush([(-104,18),(-72,20),(-62,28)],8,cutc,3,.3,.2)
    g+=poly([(-4,-14),(22,0),(-2,6)],cutc)
    return f'<g transform="translate({x} {y}) rotate({rot}) scale({s})">{g}</g>'
