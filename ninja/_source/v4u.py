# parcours complet au doigt : tous les magasins, toutes les actions, toute la maison
import json
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b=p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    c=b.new_context(viewport={'width':700,'height':480},has_touch=True);pg=c.new_page();er=[];pg.on('pageerror',lambda e:print('ERR',e,(e.stack or '')[:500]));pg.on('console',lambda m:print(m.type,m.text[:300]) if m.type in('error',) else 0);ev=pg.evaluate
    pg.goto('http://127.0.0.1:8124/');pg.wait_for_timeout(1000);ev("()=>{const s=__jeu.sauve;s.pts=1e7;s.vitV=3;s.rangs={1:'Rang Maître',2:'Rang Expert'};s.max=3;__jeu.lance(3,'village')}");pg.wait_for_function("Vil3.pret()&&document.getElementById('attente').hidden",timeout=60000)
    pan=lambda:pg.locator('#achat').inner_text().replace('\n',' / ') if pg.locator('#achat').is_visible() else '-'
    S=lambda:ev("JSON.stringify({pts:__jeu.sauve.pts,dec:Object.keys(__jeu.sauve.dec).length})")
    # tout acheter dans chaque nouveau magasin
    for id in ['skins','meubles']:
        ev("id=>{Vil3.va(id)}",id);pg.wait_for_timeout(900);t=pan()
        pg.locator('#achat button:not(.essai)').tap();pg.wait_for_timeout(700);n=ev("Vil3._().piece.obj.length");ok=0
        for i in range(n):
            ev("i=>{const q=Vil3._().piece.obj[i],P=Vil3._().P;P.x=q.x;P.z=q.z+.86;}",i);pg.wait_for_function("i=>{const q=__jeu.ici();return q&&q.q===Vil3._().piece.obj[i]}",arg=i,timeout=9000);pg.wait_for_timeout(60);t2=pan()
            if pg.locator('#achat button:not(.essai)').is_enabled():pg.locator('#achat button:not(.essai)').tap();pg.wait_for_timeout(120)
            e=ev("i=>__jeu.etat(Vil3._().piece.obj[i].o).e",i);ok+=e>0
        print(id,'|',t,'|',ok,'sur',n,'|',t2,'|',S())
        ev("Vil3.sort()");pg.wait_for_timeout(300)
    # chaque action dehors
    for i,(a,x,z) in enumerate(ev("Vil3.PTS.map(q=>[q.a,q.x,q.z])")):
        if a in('sortirV','partirB'):continue
        ev("([x,z])=>{document.getElementById('menu').hidden=true;Vil3.place(x,z,0)}",[x,z]);pg.wait_for_timeout(350);t=pan()
        if pg.locator('#achat button:not(.essai)').is_visible():
            pg.locator('#achat button:not(.essai)').tap();pg.wait_for_timeout(500)
        m=pg.locator('#menu').inner_text()[:90].replace('\n',' / ') if pg.locator('#menu').is_visible() else ''
        print(a,'|',t,'|',pg.locator('#annonce').inner_text().replace('\n',' / '),'|',m)
        if a=='bain':pg.wait_for_timeout(5600)
    # daruma, coffre, animal, grotte, château
    for js in ["()=>{const q=Vil3.DAR[3];document.getElementById('menu').hidden=true;Vil3.place(q[0],q[1]+.0,0);const P=Vil3._().P;}","()=>{const q=Vil3.COF[Vil3._().cdj[2]];Vil3.place(q[0],q[1]+1.1,0)}","()=>{const q=Vil3._().ani[2];Vil3.place(q.x,q.z+1.2,0)}"]:
        ev(js);pg.wait_for_timeout(500);print(pan());pg.locator('#achat button:not(.essai)').tap();pg.wait_for_timeout(500);print('  ',pg.locator('#annonce').inner_text().replace('\n',' / '),S())
    for id,x,z in [('grotte',0,-3),('chateau',0,-6.2)]:
        ev("id=>{document.getElementById('menu').hidden=true;Vil3.va(id)}",id);pg.wait_for_timeout(900);print(pan());pg.locator('#achat button:not(.essai)').tap();pg.wait_for_timeout(900);ev("([x,z])=>{const P=Vil3._().P;P.x=x;P.z=z;}",[x,z]);pg.wait_for_timeout(300);print(pan());pg.locator('#achat button:not(.essai)').tap();pg.wait_for_timeout(400);print('  ',pg.locator('#menu').inner_text()[:200].replace('\n',' / '));ev("()=>{document.getElementById('menu').hidden=true;Vil3.sort()}")
    # la maison, les deux étages
    ev("Vil3.va('maison')");pg.wait_for_timeout(900);pg.locator('#achat button:not(.essai)').tap();pg.wait_for_timeout(900);pg.screenshot(path='/tmp/h1.jpg',type='jpeg')
    def piece(sauf):
        for i,(a,x,z) in enumerate(ev("Vil3._().piece.pts.map(q=>[q.a,q.x,q.z])")):
            if a in sauf:continue
            ev("([x,z])=>{document.getElementById('menu').hidden=true;const P=Vil3._().P;P.x=x;P.z=z}",[x,z]);pg.wait_for_timeout(300);t=pan()
            if not pg.locator('#achat button:not(.essai)').is_visible():print('RIEN',a);continue
            pg.locator('#achat button:not(.essai)').tap();pg.wait_for_timeout(500);m=pg.locator('#menu').inner_text()[:80].replace('\n',' / ') if pg.locator('#menu').is_visible() else '';print('  ',a,'|',t,'|',m)
            if a=='zen':pg.wait_for_timeout(8800)
            if a=='mannequin':pg.wait_for_timeout(10200)
    piece(['monte']);ev("()=>{document.getElementById('menu').hidden=true;const P=Vil3._().P;P.x=8.1;P.z=4.6}");pg.wait_for_timeout(300);print(pan());pg.locator('#achat button:not(.essai)').tap();pg.wait_for_timeout(900);print('lieu',ev("Vil3.lieu()"));pg.screenshot(path='/tmp/h2.jpg',type='jpeg');piece(['descend'])
    ev("()=>{document.getElementById('menu').hidden=true;const P=Vil3._().P,l=Vil3._().piece.lit;P.x=l[0]+2.2;P.z=l[1]}");pg.wait_for_timeout(300);print(pan());j=ev("__jeu.sauve.jn");pg.locator('#achat button:not(.essai)').tap();pg.wait_for_timeout(4700);print('jour',j,ev("__jeu.sauve.jn"),ev("Vil3.lieu()"))
    ev("()=>{const P=Vil3._().P;P.x=5.7;P.z=5.5}");pg.wait_for_timeout(300);print(pan());pg.locator('#achat button:not(.essai)').tap();pg.wait_for_timeout(800);print('lieu',ev("Vil3.lieu()"));ev("()=>{const P=Vil3._().P;P.x=0;P.z=6.6}");pg.wait_for_timeout(300);print(pan());pg.locator('#achat button:not(.essai)').tap();pg.wait_for_timeout(800);print('lieu',repr(ev("Vil3.lieu()")),ev("Vil3.moi()"),S())
    print(ev("JSON.stringify(__jeu.sauve)")[:900]);b.close()
