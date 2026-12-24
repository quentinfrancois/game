from vue import *
import sys,time
A=['--autoplay-policy=no-user-gesture-required','--disable-features=WebRtcHideLocalIpsWithMdns']
B="window.__broker={host:'127.0.0.1',port:9123,path:'/',secure:false,debug:1,config:{iceServers:[]}};"
with sync_playwright() as p:
    b=p.chromium.launch(args=A);J=[]
    for i in range(4):
        c=b.new_context(viewport={'width':1024,'height':768},has_touch=True);c.add_init_script(B);pg=c.new_page();pg.on('pageerror',lambda e,i=i:print('ERR',i,str(e)[:300]));pg.on('console',lambda m,i=i:m.type=='error' and print('C',i,m.text[:200]));pg.goto(U);J.append(pg)
    J[0].wait_for_timeout(800);J[0].screenshot(path='m0.jpg',type='jpeg',quality=80)
    J[0].get_by_role('button',name='À plusieurs').tap();J[0].wait_for_timeout(500);J[0].screenshot(path='m1.jpg',type='jpeg',quality=80);J[0].get_by_role('button',name='Créer la partie').tap();J[0].wait_for_function("__jeu.RES.mode===1",timeout=9000)
    code=J[0].evaluate("__jeu.RES.code");print('code',code)
    for i in(1,2,3):
        J[i].get_by_role('button',name='À plusieurs').tap();J[i].get_by_role('button',name='Rejoindre').tap()
        for ch in code:J[i].get_by_role('button',name=ch,exact=True).tap()
        J[i].wait_for_function("__jeu.RES.mode===2",timeout=15000)
    J[0].wait_for_timeout(300);print('joueurs',J[0].evaluate("__jeu.RES.joueurs.map(j=>j.perso)"));J[0].screenshot(path='m2.jpg',type='jpeg',quality=80);J[2].screenshot(path='m3.jpg',type='jpeg',quality=80)
    J[0].get_by_role('button',name='Commencer à 4').tap()
    for q in J:q.wait_for_function("Jeu._().phase==='jeu'",timeout=25000)
    x=J[0].evaluate("Jeu._().H.map(a=>Math.round(a.x))");print('départ',x)
    # chaque invité avance puis attaque depuis son propre écran
    for i in(1,2,3):J[i].evaluate("Jeu.tient('d',1)")
    J[0].evaluate("Jeu.tient('d',1)");J[0].wait_for_timeout(1500)
    for q in J:q.evaluate("Jeu.tient('d',0)")
    J[0].wait_for_timeout(300);print('après',J[0].evaluate("Jeu._().H.map(a=>Math.round(a.x))"),'vu par le 4e',J[3].evaluate("Jeu._().H.map(a=>Math.round(a.x))"))
    for k in range(6):
        for i in range(4):J[i].evaluate("Jeu.appuie('taille')")
        J[0].wait_for_timeout(170)
    for i in range(4):J[i].screenshot(path='m%d.jpg'%(4+i),type='jpeg',quality=80)
    # latence : saut d'un invité
    print('latence saut (ms)',J[2].evaluate("()=>new Promise(r=>{const t=performance.now();Jeu.appuie('saut');const f=()=>Jeu._().h.y<322?r(Math.round(performance.now()-t)):performance.now()-t>3000?r('jamais'):requestAnimationFrame(f);f();})"))
    print('taille image réseau',J[0].evaluate("JSON.stringify(Jeu.instant()).length"))
    # pause depuis un invité
    J[1].locator('#pause').tap();J[0].wait_for_timeout(400);print('pause partout',[q.evaluate("!document.getElementById('menu').hidden") for q in J]);J[3].get_by_role('button',name='Reprendre').tap();J[0].wait_for_timeout(400);print('reprise',[q.evaluate("document.getElementById('menu').hidden") for q in J])
    # arène à 4
    J[0].evaluate("()=>{const s=Jeu._();s.foes.forEach(e=>{if(e.x<s.L.arenes[0].x0)e.hp=0,e.st='mort',e.k=70});s.H[0].x=s.L.arenes[0].x0+420;}");J[0].wait_for_timeout(1800)
    for k in range(5):
        for i in range(4):J[i].evaluate("Jeu.appuie('taille')")
        J[0].wait_for_timeout(200)
    for i in range(4):J[i].screenshot(path='m%d.jpg'%(8+i),type='jpeg',quality=80)
    print('positions',J[0].evaluate("Jeu._().H.map(a=>Math.round(a.x))"),J[2].evaluate("Jeu._().H.map(a=>Math.round(a.x))"),'ennemis',J[0].evaluate("Jeu._().foes.length"),J[2].evaluate("Jeu._().foes.length"))
    # un ami à terre, relevé
    J[0].evaluate("()=>{const s=Jeu._();const a=s.H[3];a.hp=1;s.foes.forEach(e=>e.hp=1)}")
    # départ d'un invité
    J[1].evaluate("__jeu.titre()");J[0].wait_for_timeout(900);print('après départ',[q.evaluate("Jeu._().H.length") for q in (J[0],J[2],J[3])],J[2].evaluate("Jeu._().H.indexOf(Jeu._().h)"))
    # fin du niveau
    J[0].evaluate("()=>{const s=Jeu._();for(let i=0;i<30000&&Jeu._().phase!=='gagne';i++){const q=Jeu._();q.H.forEach(a=>{a.hp=a.max;a.inv=9});if(q.bs){if(q.bs.st!=='entree'&&q.bs.st!=='mort'){q.bs.hp=1;q.bs.st='repos';q.bs.y=330;q.h.x=q.bs.x-90;q.h.dir=1;q.h.st=q.h.st==='sol'?'sol':'sol';if(i%25===0)Jeu.appuie('taille')}}else if(!q.arene){q.L.arenes.forEach(a=>a.st=2);q.h.x=q.L.boss.x0+260;}else q.foes.forEach(e=>{e.hp=0;e.st='mort';e.k=70});Jeu.tic();Jeu.instant();}}")
    J[0].wait_for_timeout(7000)
    for i in(0,2):print(i,J[i].locator('.carte').inner_text().replace('\n',' / ')[:230])
    J[2].screenshot(path='m12.jpg',type='jpeg',quality=80)
    J[0].get_by_role('button',name='Niveau 2').tap();J[2].wait_for_function("Jeu.S.n===2&&Jeu._().phase==='jeu'",timeout=20000);print('niveau 2 chez l’invité ok')
    J[0].evaluate("__jeu.titre()");J[2].wait_for_timeout(1500);print(J[2].locator('.carte').inner_text().replace('\n',' / ')[:120])
    b.close()
