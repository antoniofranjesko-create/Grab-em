import io,re
from deck14 import *
from PIL import Image
N=["Doorman","Shrinker","Growth Spurt"]; slug=lambda n:re.sub(r'[^a-z0-9]+','-',n.lower()).strip('-')
open('web3.html','w').write('<meta charset="utf-8"><style>'+CSS3+'body{background:#fff}.x{width:440px;height:374px;overflow:hidden;line-height:0;margin:0}.x svg{width:100%;height:100%}</style>'+"".join(f'<div class="x" id="{slug(n)}">{A[n]()}</div>' for n in N))
with sync_playwright() as p:
    b=p.chromium.launch(executable_path="/usr/bin/google-chrome"); q=b.new_page(viewport=dict(width=500,height=1200)); q.goto("file:///home/claude/art2/web3.html"); q.wait_for_timeout(700); W=Image.new("RGB",(1340,374),"white")
    for i,n in enumerate(N):
        im=Image.open(io.BytesIO(q.locator("#"+slug(n)).screenshot())).convert("RGB"); im.save(f"/home/claude/grab-em/public/art/{slug(n)}.webp",quality=82,method=6); W.paste(im,(i*450,0))
    W.save("/tmp/art3.png"); b.close()
