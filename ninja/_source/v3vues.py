import sys,json
from playwright.sync_api import sync_playwright
import cv2,numpy as np
# python3 v3vues.py sortie.jpg "js" "js" … : une photo après chaque commande, assemblées par deux
P=__import__("os").environ.get("PTS","60000")
with sync_playwright() as p:
    b=p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    c=b.new_context(viewport={'width':1180,'height':820},has_touch=True);pg=c.new_page();pg.on('pageerror',lambda e:print('ERR',e,(e.stack or '')[:600]));pg.on('console',lambda m:print(m.type,m.text[:400]) if m.type in('error','warning') and 'ReadPixels' not in m.text else 0)
    pg.goto('http://127.0.0.1:8124/');pg.wait_for_timeout(1200)
    pg.evaluate("window.__P="+P);pg.evaluate("()=>{const s=__jeu.sauve;s.pts=+(__P);s.perso=5;s.n=6;Object.assign(s,window.__pre||{})}")
    pg.evaluate("__jeu.lance(6,'village')")
    pg.wait_for_function("document.getElementById('attente').hidden",timeout=60000);pg.wait_for_timeout(600)
    l=[]
    for i,cmd in enumerate(sys.argv[2:]):
        if cmd!='-':pg.evaluate(cmd)
        pg.wait_for_timeout(1500);pg.screenshot(path='/tmp/w.jpg',type='jpeg',quality=88);l.append(cv2.resize(cv2.imread('/tmp/w.jpg'),(885,615),interpolation=cv2.INTER_AREA))
        print(i,json.dumps(pg.evaluate("()=>{const i=Vil3._().info;return [i.render.calls,i.render.triangles,Vil3.moi(),__jeu.ici()&&__jeu.ici().cle]}")))
    if len(l)%2:l.append(np.zeros_like(l[0]))
    cv2.imwrite(sys.argv[1],np.vstack([np.hstack(l[i:i+2]) for i in range(0,len(l),2)]));b.close()
