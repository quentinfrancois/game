# survie, au doigt : partir, couper, casser, vendre, construire, pouvoirs, boss, coffres, bateau, retour
import json,sys,time
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b=p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    c=b.new_context(viewport={'width':900,'height':640},has_touch=True);pg=c.new_page();ev=pg.evaluate;W=pg.wait_for_timeout
    pg.on('pageerror',lambda e:print('ERR',e,(e.stack or '')[:600]));pg.on('console',lambda m:print(m.type,m.text[:300]) if m.type in('error','warning') and 'ReadPixels' not in m.text else 0)
    pg.goto('http://127.0.0.1:8124/');W(1000)
    arr=lambda i:(pg.wait_for_function("i=>Vil3.ile()===i&&document.getElementById('attente').hidden&&!Vil3._fondu",arg=i,timeout=60000),W(900))
    ann=lambda:ev("document.getElementById('annonce')?document.getElementById('annonce').innerText:''")
    pts=lambda:ev("__jeu.sauve.pts");sac=lambda:ev("JSON.stringify(Object.fromEntries(Object.entries(__jeu.sauve.sv.sac).filter(q=>q[1])))")
    def pad(a,n=1,t=420):
        for _ in range(n):pg.locator('.pad[data-a=%s]'%a).dispatch_event('pointerdown',{'pointerId':5,'pointerType':'touch'});W(60);pg.locator('.pad[data-a=%s]'%a).dispatch_event('pointerup',{'pointerId':5,'pointerType':'touch'});W(t)
    shot=lambda n:pg.screenshot(path='/tmp/a_%s.jpg'%n,type='jpeg')
    print('titre',ev("[...document.querySelectorAll('#menu button')].map(b=>b.innerText.replace(/\\n/g,' ')).join(' | ')"))
    pg.get_by_role('button',name='Survie').first.tap();arr('sauvage');print('arrivé',ev("[Vil3.moi(),document.getElementById('jeu').className]"),pts());shot('0')
    W(4200);print('aide',ev("document.getElementById('menu').hidden?'non':document.querySelector('#menu').innerText.slice(0,60)"));shot('1')
    if not ev("document.getElementById('menu').hidden"):pg.get_by_role('button',name='C’est parti').tap();W(300)
    # couper un arbre de chaque espèce, au bouton
    for k in ['chene','sapin','bouleau','cerisierN','baies']:
        ev("k=>{const V=Vil3._(),a=V.IL.arbres.find(a=>a.k===k&&a.et===0&&Math.hypot(a.x,a.z)>30&&V.libre(a.x,a.z+a.E.r+1.3,.42));window.__a=a;V.IL.enn.length=0;Vil3.vers(a.x,a.z+a.E.r+1.3,0)}",k);W(400);n=0;av=sac()
        while ev("window.__a.et===0") and n<14:pad('taille',1,520);n+=1;ev("()=>{Vil3._().P.inv=9}")
        if k=='chene':shot('2')
        W(2600);print(k,'coups',n,av,'->',sac(),'énergie',round(ev("Vil3.sv().en"),2))
    for k in ['roc','rocFer']:
        for arme in ['taille','poing']:
            ev("k=>{const V=Vil3._(),a=V.IL.arbres.find(a=>a.k===k&&a.et===0&&V.libre(a.x,a.z+a.E.r+1.2,.42));window.__a=a;V.IL.enn.length=0;Vil3.vers(a.x,a.z+a.E.r+1.2,0)}",k);W(400);n=0
            while ev("window.__a.et===0") and n<20:pad(arme,1,480);n+=1;ev("()=>{Vil3._().P.inv=9}")
            W(2300);print(k,arme,'coups',n,sac())
    shot('3')
    # pouvoirs
    for i in range(6):
        ev("i=>{__jeu.sauve.pou=i;__jeu.change&&__jeu.change();const V=Vil3._(),a=V.IL.arbres.filter(a=>a.et===0&&a.k!=='baies')[20+i*9];Vil3.vers(a.x,a.z+3,0);V.P.en=3;V.P.inv=30;V.IL.enn.length=0;window.__n=V.IL.arbres.filter(a=>a.et>0).length}",i);W(900);pad('pouvoir',1,350);shot('p%d'%i);W(1700);print('pouvoir',ev("Vil3._().J[0].q.pou"),'arbres coupés',ev("Vil3._().IL.arbres.filter(a=>a.et>0).length-window.__n"),'énergie',round(ev("Vil3.sv().en"),2))
    ev("()=>{Vil3._().P.en=.5}");pad('pouvoir',1,200);print('sans énergie :',ann())
    # garde, saut
    pg.locator('.pad[data-a=garde]').dispatch_event('pointerdown',{'pointerId':6,'pointerType':'touch'});W(400);print('garde',ev("[Vil3._().P.garde,!!Vil3._().J[0].act]"));shot('g');pg.locator('.pad[data-a=garde]').dispatch_event('pointerup',{'pointerId':6,'pointerType':'touch'});W(300);print('fin garde',ev("[Vil3._().P.garde,!!Vil3._().J[0].act]"))
    pad('saut',1,150);print('saut',ev("Vil3._().P.h.toFixed(2)"));W(900);print('sol',ev("Vil3._().P.h"))
    # sac et construction
    ev("()=>{Object.assign(__jeu.sauve.sv.sac,{bois:90,pierre:20,fruit:3});Vil3.vers(-20,70,0);Vil3._().P.pv=2;Vil3._().P.inv=0}");pg.locator('#sac').tap();W(400);shot('4');print('sac',ev("document.querySelector('#menu').innerText.replace(/\\n+/g,' / ').slice(0,420)"))
    pg.get_by_role('button',name='Manger un fruit').tap();W(300);print('cœurs',ev("Vil3.sv().pv"))
    for i in range(4):
        if i:pg.locator('#sac').tap();W(300)
        pg.get_by_role('button',name='Construire').nth(i).tap();W(700);ev("()=>{const P=Vil3._().P;P.x+=4}");W(200)
    W(300);print('bâti',ev("JSON.stringify([__jeu.sauve.sv.bati,Vil3._().IL.bat.length])"),sac());ev("()=>{Vil3.vers(-14,78,-.2)}");W(900);shot('5')
    # comptoir
    ev("()=>{const V=Vil3._(),q=V.IL.pts.find(q=>q.a==='comptoir');Vil3.vers(q.x,q.z+1,0)}");W(700);print('comptoir',pg.locator('#achat').inner_text().replace('\n',' / '));pg.locator('#achat button.fort').tap();W(500);shot('6');a=pts();print(ev("document.querySelector('#menu').innerText.replace(/\\n+/g,' / ').slice(0,700)"))
    if pg.get_by_role('button',name='Livrer').count():pg.get_by_role('button',name='Livrer').first.tap();W(300);print('livré',pts()-a);a=pts()
    pg.get_by_role('button',name='Vendre',exact=True).first.tap();W(300);print('vendu',pts()-a,sac());a=pts();pg.get_by_role('button',name='Tout vendre').tap();W(300);print('tout',pts()-a,sac());pg.get_by_role('button',name='Retour').tap();W(300)
    # coffre
    ev("()=>{const q=Vil3._().IL.cof[0];Vil3.vers(q.x,q.z+1.2,0)}");W(700);print('coffre',pg.locator('#achat').inner_text().replace('\n',' / '));a=pts();pg.locator('#achat button.fort').tap();W(700);print('gagné',pts()-a,ann().replace('\n',' / '));shot('7')
    # KO et retour
    ev("()=>{const P=Vil3._().P;P.inv=0;P.pv=1;__jeu.sauve.sv.sac.bois=10}");ev("()=>{const V=Vil3._();V.P.x+=6;V.IL.enn.length=0;}")
    t=0
    while ev("Vil3.sv().ko")==False and t<60:W(500);t+=1
    print('assommé après',t/2,'s',ann().replace('\n',' / '));shot('8');pg.wait_for_function("!Vil3.sv().ko",timeout=15000);W(800);print('relevé',ev("[Vil3.moi(),Vil3.sv().pv,__jeu.sauve.sv.sac.bois]"))
    # carte et retour au village
    ev("()=>{Vil3._().P.inv=30}");pg.locator('#carteB,#carte,#plan').first.tap() if pg.locator('#carteB,#carte,#plan').count() else ev("__jeu.carteIle()");W(500);shot('9');pg.get_by_role('button',name='Rentrer au village').tap();arr('');print('village',ev("[Vil3.moi(),document.getElementById('jeu').className]"));shot('10')
    b.close()
