# à plusieurs : village en 3D, achats, un 4e et un 5e qui arrivent en route, énigmes, cibles, duel, mission
import time
from playwright.sync_api import sync_playwright
A=['--autoplay-policy=no-user-gesture-required','--disable-features=WebRtcHideLocalIpsWithMdns','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']
B="window.__broker={host:'127.0.0.1',port:9123,path:'/',secure:false,debug:1,config:{iceServers:[]}};"
U='http://127.0.0.1:8124/';J=[]
with sync_playwright() as p:
    b=p.chromium.launch(args=A)
    def neuf(i):
        c=b.new_context(viewport={'width':560,'height':420},has_touch=True);c.add_init_script(B);pg=c.new_page();pg.on('pageerror',lambda e,i=i:print('ERR',i,str(e)[:300],(e.stack or '')[:300]));pg.on('console',lambda m,i=i:m.type=='error' and print('C',i,m.text[:200]));pg.goto(U);J.append(pg);pg.wait_for_timeout(500);pg.evaluate("i=>{__jeu.sauve.pts=90000;__jeu.sauve.xp=i*3000;__jeu.sauve.vitV=3;__jeu.sauve.sk=[3,2,1,4,5,9][i];__jeu.sauve.sks=[__jeu.sauve.sk]}",i);return pg
    def rejoint(i):
        q=J[i];q.get_by_role('button',name='À plusieurs').tap();q.get_by_role('button',name='Rejoindre').tap()
        for ch in code:q.get_by_role('button',name=ch,exact=True).tap()
        q.wait_for_function("__jeu.RES.mode===2",timeout=20000)
    for i in range(3):neuf(i)
    J[0].get_by_role('button',name='À plusieurs').tap();J[0].get_by_role('button',name='Créer la partie').tap();J[0].wait_for_function("__jeu.RES.mode===1",timeout=9000);code=J[0].evaluate("__jeu.RES.code")
    rejoint(1);rejoint(2);J[0].wait_for_timeout(300);print('joueurs',J[0].evaluate("__jeu.RES.joueurs.map(j=>j.perso)"))
    V="__jeu.ecran()==='village'&&document.getElementById('attente').hidden&&Vil3.pret()"
    J[0].get_by_role('button',name='Village').tap()
    for q in J:q.wait_for_function(V,timeout=60000)
    J[1].evaluate("()=>{const p=Vil3._().P;p.x=2;p.z=46}");J[2].evaluate("()=>{const p=Vil3._().P;p.x=-2;p.z=44}");J[0].wait_for_timeout(2500)
    pos=lambda:[q.evaluate("Vil3._().J.map(o=>[Math.round(o.x),Math.round(o.z),o.lieu,o.mesh.visible?1:0].join('/'))") for q in J]
    print('positions');[print('  ',l) for l in pos()];J[0].screenshot(path='/tmp/m0.jpg',type='jpeg')
    # un quatrième et un cinquième arrivent pendant la balade
    neuf(3);rejoint(3);neuf(4);rejoint(4);neuf(5);rejoint(5)
    for q in J:q.wait_for_function(V+"&&Vil3._().J.length===6",timeout=60000)
    J[0].wait_for_timeout(2500);print('à six',J[0].evaluate("__jeu.RES.joueurs.map(j=>j.perso)"));[print('  ',l) for l in pos()]
    # montures, compagnons, saison, fusée : tout le monde les voit
    J[1].evaluate("()=>{const s=__jeu.sauve;s.mons=['cheval'];s.mon='cheval';s.betes=['shiba'];s.bete='shiba';__jeu.change();}");J[2].evaluate("__jeu.prend({c:'sai',i:3,p:0})");J[3].evaluate("()=>{window.__f=0;const f=Vil3.fusee;Vil3.fusee=(a,b,c)=>{window.__f++;f(a,b,c);}}");J[0].evaluate("()=>{const f=Vil3.fusee;Vil3.fusee=(a,b,c)=>{window.__f=(window.__f||0)+1;f(a,b,c);}}")
    J[4].evaluate("()=>{Vil3.place(86,17.4,0)}");J[4].wait_for_timeout(500);J[4].locator('#achat button:not(.essai)').tap();J[4].wait_for_timeout(1500)
    print('monture',[q.evaluate("Vil3._().J.map(o=>(o.q.mon||'-')+(o.q.bete||'-')).join(' ')") for q in J][::2],'neige',[q.evaluate("Vil3._().U.neige.value") for q in J],'fusées',[J[i].evaluate("window.__f") for i in (0,3)])
    # l'invité 1 entre aux casques, achète ; l'invité 2 le rejoint
    for i in(1,2):J[i].evaluate("()=>{const p=Vil3._().P;Vil3.va('casques');}");J[i].wait_for_timeout(400);J[i].evaluate("Vil3.ouvre('casques')")
    J[1].evaluate("()=>{const q=Vil3._().piece.obj[5],p=Vil3._().P;p.x=q.x;p.z=q.z+1.2;}");J[1].wait_for_timeout(700);print(J[1].locator('#achat').inner_text().replace('\n',' / '));J[1].locator('#achat button:not(.essai)').tap();J[1].wait_for_timeout(2500)
    print('casque vu par tous',[q.evaluate("Vil3._().J.map(o=>o.q.cas||0).join('')") for q in J]);[print('  ',l) for l in pos()];J[2].screenshot(path='/tmp/m1.jpg',type='jpeg')
    # l'hôte lance les énigmes, l'invité 3 répond
    G="__jeu.ecran()==='jeu'&&document.getElementById('attente').hidden&&Jeu._().phase==='jeu'"
    J[0].evaluate("__jeu.enigmes(()=>{})");J[0].get_by_role('button',name='Cibles en ordre').tap()
    for q in J:q.wait_for_function(G,timeout=30000)
    print('énigme',[q.evaluate("Jeu._().L.enig[0].val.join(',')") for q in J])
    J[3].evaluate("()=>{window.__r=setInterval(()=>{const s=Jeu._(),h=s.h,L=s.L,e=L.enig[0];for(const k of 'gdhb')Jeu.tient(k,0);if(Jeu.S.suiv)return;const q=L.gongs[e.ord[e.pos]];if(!q)return;const dx=q.x-h.x,dp=q.pr-h.pr;if(Math.abs(dp)>10)Jeu.tient(dp>0?'b':'h',1);if(Math.abs(dx)>66||dx*h.dir<0)Jeu.tient(dx>0?'d':'g',1);else if(Math.abs(dp)<14&&Math.random()<.3)Jeu.appuie('taille');},60)}")
    J[0].wait_for_function("Jeu.S.tour>=2",timeout=60000);J[3].evaluate("clearInterval(window.__r)");J[0].wait_for_timeout(600)
    print('tours',[q.evaluate("[Jeu.S.tour,Jeu.S.fautes,Jeu._().L.enig[0].val.join(',')]") for q in J]);J[1].screenshot(path='/tmp/m2.jpg',type='jpeg')
    # cibles
    J[0].evaluate("__jeu.lance(6,'cibles')")
    for q in J:q.wait_for_function("Jeu.S.mode==='cibles'&&"+G,timeout=30000)
    for q in J[1:]:q.evaluate("()=>{window.__r=setInterval(()=>{const s=Jeu._(),h=s.h;for(const k of 'gdhb')Jeu.tient(k,0);let c=null,m=1e9;s.foes.forEach(e=>{if(e.st==='mort'||e.ty==='X')return;const d=Math.abs(e.x-h.x)+Math.abs(e.pr-h.pr);if(d<m){m=d;c=e;}});if(!c)return;const dx=c.x-h.x;if(Math.abs(c.pr-h.pr)>10)Jeu.tient(c.pr>h.pr?'b':'h',1);if(Math.abs(dx)>70||dx*h.dir<0)Jeu.tient(dx>0?'d':'g',1);else{if(c.y<h.y-60&&h.sol)Jeu.appuie('saut');Jeu.appuie('taille');}},60)}")
    J[0].wait_for_timeout(9000);print('cibles',[q.evaluate("Jeu._().H.map((h,i)=>Jeu.classement().find(c=>c.perso===h.perso).txt)") for q in J[:2]]);J[2].screenshot(path='/tmp/m3.jpg',type='jpeg')
    J[0].wait_for_function("!document.getElementById('menu').hidden",timeout=120000);J[0].wait_for_timeout(1200);J[0].screenshot(path='/tmp/m4.jpg',type='jpeg');J[1].screenshot(path='/tmp/m5.jpg',type='jpeg');[q.evaluate("clearInterval(window.__r)") for q in J]
    print('retour village');J[0].evaluate("__jeu.lance(6,'village')")
    for q in J:q.wait_for_function(V,timeout=30000)
    J[5].evaluate("__jeu.titre()");J[0].wait_for_timeout(1500);print('après un départ',[len(l) for l in pos()[:5]])
    J[0].evaluate("__jeu.lance(5)")
    for q in J[:5]:q.wait_for_function(G,timeout=30000)
    print('mission',[q.evaluate("[Jeu.S.n,Jeu._().H.length,Jeu._().H.map(h=>h.cas+':'+h.sk).join(' ')]") for q in J[:5]]);J[0].wait_for_timeout(1500);J[0].screenshot(path='/tmp/m6.jpg',type='jpeg');print('ok');b.close()
