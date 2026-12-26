# îles paisibles : de nuit, longtemps, sur la place du boss : personne n'attaque ; à deux aussi ; coupe, lave, carte
import sys
from playwright.sync_api import sync_playwright
A=['--autoplay-policy=no-user-gesture-required','--disable-features=WebRtcHideLocalIpsWithMdns','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']
B="window.__broker={host:'127.0.0.1',port:9123,path:'/',secure:false,debug:1,config:{iceServers:[]}};"
J=[]
with sync_playwright() as p:
    b=p.chromium.launch(args=A)
    for i in range(2):
        c=b.new_context(viewport={'width':760,'height':540},has_touch=True);c.add_init_script(B);pg=c.new_page();pg.on('pageerror',lambda e,i=i:print('ERR',i,str(e)[:300],(e.stack or '')[:400]));pg.goto('http://127.0.0.1:8124/');J.append(pg);pg.wait_for_timeout(600);pg.evaluate("()=>{const s=__jeu.sauve;s.sv.aide=1;s.sv.vuMer=1;s.pts=1000}")
    J[0].get_by_role('button',name='À plusieurs').tap();J[0].get_by_role('button',name='Créer la partie').tap();J[0].wait_for_function("__jeu.RES.mode===1");code=J[0].evaluate("__jeu.RES.code");q=J[1];q.get_by_role('button',name='À plusieurs').tap();q.get_by_role('button',name='Rejoindre').tap()
    for ch in code:q.get_by_role('button',name=ch,exact=True).tap()
    q.wait_for_function("__jeu.RES.mode===2",timeout=20000);J[0].get_by_role('button',name='Survie').tap()
    arr=lambda q,i:(q.wait_for_function("i=>__jeu.ecran()==='village'&&Vil3.ile()===i&&document.getElementById('attente').hidden",arg=i,timeout=60000),q.wait_for_timeout(500))
    for q in J:arr(q,'sauvage')
    for ile in ['sauvage','palmiers','neige','volcan','sables','chevaliers','esprits']:
        if ile!='sauvage':
            for q in J:q.evaluate("i=>__jeu.voyageI(i)",ile)
            for q in J:arr(q,ile)
        for q in J:q.evaluate("()=>{Vil3.heure(1);const B=Vil3._().IL.D.boss;Vil3.vers(B.x,B.z+4,0)}")
        r=J[0].evaluate("""()=>{const V=Vil3._(),P=V.P,B=V.IL.D.boss;let mx=0,pv=P.pv;for(let k=0;k<6;k++){if(k)Vil3.vers(B.x+(k-3)*9,B.z+k*9,0);for(let i=0;i<3600;i++){Vil3.tic(1/60);mx=Math.max(mx,V.IL.enn.length);}}
          const a=V.IL.arbres.find(a=>a.et===0&&!a.E.m&&V.libre(a.x,a.z+a.E.r+1.3,.42));Vil3.vers(a.x,a.z+a.E.r+1.3,0);let n=0;while(a.et===0&&n<16){Vil3.coup('taille');n++;for(let i=0;i<40;i++)Vil3.tic(1/60);}
          return ['ennemis vus '+mx,'cœurs '+pv+' -> '+P.pv,'KO '+(P.ko>0),a.k+' coupé en '+n]}""")
        print(ile,r,'autre iPad :',J[1].evaluate("Vil3._().IL.enn.length"))
    q=J[1];q.evaluate("__jeu.voyageI('chevaliers')");arr(q,'chevaliers');q.evaluate("__jeu.carteIle()");q.wait_for_timeout(500);q.screenshot(path='/tmp/s0.jpg',type='jpeg');print(q.locator('#menu').inner_text().replace('\n',' / '));q.evaluate("document.querySelector('#menu .fort').click()")
    q=J[0];q.evaluate("__jeu.voyageI('volcan')");arr(q,'volcan');print('lave',q.evaluate("()=>{const V=Vil3._(),P=V.P,l=V.IL.laves.find(l=>l.l);const a=P.pv;P.inv=0;const m=l.l[Math.floor(l.l.length/2)];P.x=m[0];P.z=m[1];for(let i=0;i<30;i++)Vil3.tic(1/60);return a+' -> '+P.pv}"))
    q.evaluate("Vil3.vers(26,68,0)");q.evaluate("__jeu.sacI()");q.wait_for_timeout(300);q.get_by_role('button',name='Aide').tap();q.wait_for_timeout(400);print(q.locator('#menu').inner_text().replace('\n',' / '));q.screenshot(path='/tmp/s1.jpg',type='jpeg');b.close()
