# survie à six : se voir, arbres, ennemis, boss, pouvoirs, constructions, bateaux, arrivée en route, départ du chef
import sys
from playwright.sync_api import sync_playwright
A=['--autoplay-policy=no-user-gesture-required','--disable-features=WebRtcHideLocalIpsWithMdns','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']
B="window.__broker={host:'127.0.0.1',port:9123,path:'/',secure:false,debug:1,config:{iceServers:[]}};"
U='http://127.0.0.1:8124/';J=[]
with sync_playwright() as p:
    b=p.chromium.launch(args=A)
    def neuf(i):
        c=b.new_context(viewport={'width':440,'height':330},has_touch=True);c.add_init_script(B);pg=c.new_page();pg.on('pageerror',lambda e,i=i:print('ERR',i,str(e)[:300],(e.stack or '')[:400]));pg.on('console',lambda m,i=i:m.type=='error' and print('C',i,m.text[:200]));pg.goto(U);J.append(pg);pg.wait_for_timeout(500);pg.evaluate("i=>{const s=__jeu.sauve;s.pts=1000;s.xp=i*3000;s.sv.aide=1;s.sv.vuMer=1;s.sk=[3,2,1,4,5,9][i];s.sks=[s.sk]}",i);return pg
    def rejoint(i):
        q=J[i];q.get_by_role('button',name='À plusieurs').tap();q.get_by_role('button',name='Rejoindre').tap()
        for ch in code:q.get_by_role('button',name=ch,exact=True).tap()
        q.wait_for_function("__jeu.RES.mode===2",timeout=20000)
    for i in range(3):neuf(i)
    J[0].get_by_role('button',name='À plusieurs').tap();J[0].get_by_role('button',name='Créer la partie').tap();J[0].wait_for_function("__jeu.RES.mode===1",timeout=9000);code=J[0].evaluate("__jeu.RES.code")
    rejoint(1);rejoint(2);J[0].wait_for_timeout(300)
    J[0].get_by_role('button',name='Survie').tap()
    SV=lambda i:"__jeu.ecran()==='village'&&Vil3.pret()&&Vil3.ile()==='%s'&&document.getElementById('attente').hidden"%i
    for q in J:q.wait_for_function(SV('sauvage'),timeout=60000)
    print('tous dans la nature',[q.evaluate("Vil3.ile()") for q in J])
    for i,q in enumerate(J):q.evaluate("i=>{const V=Vil3._();Vil3.vers(i*3-3,86,0)}",i)
    J[0].wait_for_timeout(2500);pos=lambda:[q.evaluate("Vil3._().J.map(o=>[Math.round(o.x),Math.round(o.z),o.lieu,o.mesh.visible?1:0].join('/')).join('  ')") for q in J];[print('  ',l) for l in pos()];J[0].screenshot(path='/tmp/n0.jpg',type='jpeg')
    # le joueur 1 coupe un arbre : tombé chez tous, récolte chez lui seulement
    n=J[1].evaluate("()=>{const V=Vil3._(),a=V.IL.arbres.find(a=>a.k==='chene'&&a.et===0&&V.libre(a.x,a.z+a.E.r+1.3,.42));Vil3.vers(a.x,a.z+a.E.r+1.3,0);V.P.inv=99;return a.i}");J[1].wait_for_timeout(900)
    for _ in range(9):J[1].evaluate("Vil3.coup('taille')");J[1].wait_for_timeout(700)
    J[1].wait_for_timeout(2500);print('arbre',n,[q.evaluate("n=>[Vil3._().IL.arbres[n].et,Vil3._().IL.arbres[n].pv.toFixed(1)]",n) for q in J],'bois',[q.evaluate("__jeu.sauve.sv.sac.bois||0") for q in J])
    # ennemis : les mêmes chez tous
    J[0].evaluate("()=>{for(let i=0;i<3;i++)0}")
    for q in J:q.evaluate("Vil3._().P.inv=1e9")
    J[0].wait_for_function("Vil3._().IL.enn.length>=2",timeout=60000);J[0].wait_for_timeout(700);print('ennemis',[q.evaluate("Vil3._().IL.enn.map(e=>e.id%1000+':'+Math.round(e.x)+','+Math.round(e.z)+','+(+e.pv).toFixed(1)).sort().join(' ')") for q in J])
    # l'invité 2 en tue un
    r=J[2].evaluate("""async()=>{const V=Vil3._(),P=V.P,e=V.IL.enn[0];if(!e)return 'rien';const id=e.id;let n=0;for(;n<30;n++){const q=V.IL.enn.find(q=>q.id===id);if(!q||q.et===4)break;P.x=q.x;P.z=q.z+1.6;V.cy(0);P.a=0;Vil3.coup('taille');await new Promise(r=>setTimeout(r,560));}window.__id=id;return id%1000+' en '+n+' coups'}""");J[0].wait_for_timeout(1500);print('tué par 2 :',r,[q.evaluate("i=>Vil3._().IL.enn.some(e=>e.id===i&&e.et!==4)",J[2].evaluate("window.__id")) for q in J],'points',[q.evaluate("__jeu.sauve.pts") for q in J])
    # construction et pouvoir
    J[1].evaluate("()=>{__jeu.sauve.sv.sac.bois=60;__jeu.sauve.sv.sac.pierre=20;Vil3.vers(-20,70,0)}");J[1].wait_for_timeout(700);J[1].evaluate("__jeu.sacI()");J[1].get_by_role('button',name='Construire').first.tap();J[1].wait_for_timeout(900);print('feu de camp',[q.evaluate("Vil3._().IL.bat.map(b=>b.k).join()") for q in J])
    a0=J[0].evaluate("Vil3._().IL.arbres.filter(a=>a.et>0).length");J[2].evaluate("()=>{const V=Vil3._(),a=V.IL.arbres.filter(a=>a.et===0&&a.k==='sapin')[30];Vil3.vers(a.x,a.z+3,0);V.P.en=3}");J[2].wait_for_timeout(900);J[2].evaluate("Vil3.coup('pouvoir')");J[2].wait_for_timeout(2600);print('pouvoir de 2 : arbres tombés',[q.evaluate("Vil3._().IL.arbres.filter(a=>a.et>0).length") for q in J],'avant',a0)
    # trois autres arrivent en route
    neuf(3);rejoint(3);neuf(4);rejoint(4);neuf(5);rejoint(5)
    for q in J[3:]:q.wait_for_function("__jeu.ecran()==='village'&&Vil3.pret()&&document.getElementById('attente').hidden",timeout=90000)
    J[3].wait_for_timeout(1500);print('arrivés',[q.evaluate("Vil3._().J.map(o=>o.lieu||'village').join(' ')") for q in J])
    for q in J[3:]:q.evaluate("__jeu.voyageI('sauvage')")
    for q in J:q.wait_for_function(SV('sauvage'),timeout=60000)
    J[3].wait_for_timeout(2500);print('nouveaux : arbres',[q.evaluate("Vil3._().IL.arbres.filter(a=>a.et>0).length") for q in J],'bâtis',[q.evaluate("Vil3._().IL.bat.length") for q in J],'ennemis',[q.evaluate("Vil3._().IL.enn.length") for q in J])
    # boss ensemble : quatre attaquent
    for i,q in enumerate(J):q.evaluate("i=>{const B=Vil3._().IL.D.boss;Vil3.vers(B.x+(i-2.5)*2,B.z+9,0);Vil3._().P.inv=1e9}",i)
    J[0].wait_for_function("Vil3._().IL.enn.some(e=>e.boss)",timeout=20000);J[0].wait_for_timeout(1500);J[4].screenshot(path='/tmp/n1.jpg',type='jpeg');print('boss',[q.evaluate("(()=>{const e=Vil3._().IL.enn.find(e=>e.boss);return e&&[Math.round(e.pv),e.pvm,Math.round(e.x),Math.round(e.z)]})()") for q in J])
    for q in J:q.evaluate("()=>{window.__r=setInterval(()=>{const V=Vil3._(),P=V.P,e=V.IL&&V.IL.enn.find(e=>e.boss);if(!e)return;const dx=e.x-P.x,dz=e.z-P.z,d=Math.hypot(dx,dz);V.cy(Math.atan2(dx,-dz));Vil3.manette(0,d>2.4?1:0);if(d<3.2)Vil3.coup(P.en>=2?'pouvoir':'taille');},90)}")
    J[0].wait_for_function("__jeu.sauve.sv.boss.sauvage",timeout=120000);J[0].wait_for_timeout(1500);[q.evaluate("()=>{clearInterval(window.__r);Vil3.manette(0,0)}") for q in J];print('boss vaincu chez',[q.evaluate("!!__jeu.sauve.sv.boss.sauvage") for q in J],'points',[q.evaluate("__jeu.sauve.pts") for q in J])
    # en mer : on se voit chacun sur son bateau
    for q in J[:4]:q.evaluate("__jeu.voyageI('mer')")
    for q in J[:4]:q.wait_for_function(SV('mer'),timeout=60000)
    for i,q in enumerate(J[:4]):q.evaluate("i=>{const P=Vil3._().P;P.x=-20+i*14;P.z=180+i*6;P.a=0;Vil3._().cy(0)}",i)
    J[0].wait_for_timeout(2600);print('mer');[print('  ',l) for l in pos()];J[1].screenshot(path='/tmp/n2.jpg',type='jpeg');print('bateaux vus',[q.evaluate("Vil3._().J.filter(o=>o.bat).length") for q in J])
    # le chef de l'île est parti : les ennemis continuent chez 4 et 5
    J[4].wait_for_function("Vil3._().IL.enn.length>0",timeout=60000);print('nouveau chef',[q.evaluate("Vil3._().IL.enn.length") for q in J[4:]])
    # deux joueurs sur une île, un sur une autre
    J[0].evaluate("__jeu.voyageI('neige')");J[1].evaluate("__jeu.voyageI('neige')");J[2].evaluate("__jeu.voyageI('volcan')");J[3].evaluate("__jeu.voyageI('')")
    for q,i in zip(J[:4],['neige','neige','volcan','']):q.wait_for_function(SV(i),timeout=60000)
    J[0].wait_for_timeout(2500);print('éparpillés');[print('  ',l) for l in pos()]
    # l'hôte lance une mission pour tout le monde
    J[0].evaluate("__jeu.lance(5)")
    for i,q in enumerate(J):
        q.wait_for_function("__jeu.ecran()==='jeu'&&document.getElementById('attente').hidden",timeout=60000)
    print('mission',[q.evaluate("[Jeu.S.n,Vil3.ile(),document.getElementById('jeu').className]") for q in J])
    J[0].wait_for_timeout(1500);J[2].evaluate("__jeu.titre()");J[0].evaluate("__jeu.lance(5,'village')")
    for i in (0,1,3,4,5):J[i].wait_for_function("__jeu.ecran()==='village'&&Vil3.pret()&&document.getElementById('attente').hidden",timeout=60000)
    J[0].wait_for_timeout(1500);print('village',[len(q.evaluate("Vil3._().J")) for q in (J[0],J[1],J[3],J[4],J[5])] if 0 else J[0].evaluate("Vil3._().J.length"));print('ok');b.close()
