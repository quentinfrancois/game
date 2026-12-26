import sys,json
from playwright.sync_api import sync_playwright
import cv2,numpy as np
# python3 ilesvues.py sortie.jpg ile "js" "js" … : photos dans un monde ; "ile:xxx" change de monde
with sync_playwright() as p:
    b=p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    c=b.new_context(viewport={'width':1180,'height':820},has_touch=True);pg=c.new_page();E=[];pg.on('pageerror',lambda e:(E.append(1),print('ERR',e,(e.stack or '')[:700])) if len(E)<3 else 0);pg.on('console',lambda m:print(m.type,m.text[:500]) if m.type in('error','warning') and 'ReadPixels' not in m.text else 0)
    pg.goto('http://127.0.0.1:8124/');pg.wait_for_timeout(1000)
    pg.evaluate("()=>{const s=__jeu.sauve;s.pts=60000;s.perso=0;s.n=6;s.sv.aide=1;s.sv.vuMer=1;['sauvage','neige','volcan','palmiers','sables','chevaliers','esprits'].forEach(k=>s.sv.iles[k]=1);Object.assign(s,window.__pre||{});__jeu.lance(6,'village')}")
    pg.wait_for_function("document.getElementById('attente').hidden",timeout=60000);pg.evaluate("Vil3.heure(0)")
    l=[];t=1100
    for cmd in sys.argv[2:]:
        if cmd.startswith('t='):t=int(cmd[2:]);continue
        if cmd.startswith('ile:'):
            pg.evaluate("i=>{window.__t0=performance.now();__jeu.voyageI(i)}",cmd[4:]);pg.wait_for_function("Vil3.ile()===%s&&document.getElementById('attente').hidden"%json.dumps(cmd[4:]),timeout=90000);print(cmd,round(pg.evaluate("performance.now()-window.__t0")),'ms');continue
        if cmd!='-':pg.evaluate(cmd)
        pg.wait_for_timeout(t);pg.screenshot(path='/tmp/w.jpg',type='jpeg',quality=88);l.append(cv2.resize(cv2.imread('/tmp/w.jpg'),(885,615),interpolation=cv2.INTER_AREA))
        print(len(l)-1,json.dumps(pg.evaluate("()=>{const i=Vil3._().info;return [i.render.calls,i.render.triangles,Vil3.moi(),__jeu.ici()&&__jeu.ici().cle]}")))
    if len(l)%2:l.append(np.zeros_like(l[0]))
    cv2.imwrite(sys.argv[1],np.vstack([np.hstack(l[i:i+2]) for i in range(0,len(l),2)]));b.close()
