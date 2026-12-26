from playwright.sync_api import sync_playwright
import os,sys
with sync_playwright() as p:
    b=p.chromium.launch();pg=b.new_page();er=[]
    pg.on('pageerror',lambda e:er.append(str(e)[:300]+(e.stack or '')[:200]) if len(er)<6 else 0);pg.on('console',lambda m:print(m.text[:300]));pg.goto('file://'+os.getcwd()+'/bot.html')
    print('--- 29 armes, niveau 8, Toru, avec un compagnon et une trainée')
    B=['','shiba','renard','tanuki','singe','hibou','dragonnet','kitsune']
    for w in range(29):
        r=pg.evaluate("([w,bt])=>{Jeu.S.perso=w%6;Jeu.S.eq={ar:w,niv:4,arm:1,bete:bt,tra:w%7,pou:w%6,sk:w%11};const q=joue(8,.6,.1,0,{coeur:2,lame:1,garde:1});return [q.f,q.t,q.v,q.ch,q.f==='bloqué'?JSON.stringify([q.x,q.W,q.st,q.y,q.ph,q.fo]):'']}",[w,B[w%8]]);print(w,B[w%8],r,flush=True)
        if er:print('ERR',er);er.clear()
    print('--- les six pouvoirs');
    for k in range(6):print(k,pg.evaluate("(k)=>{Jeu.S.perso=0;Jeu.S.eq={pou:k,niv:3};Jeu.charge(6);for(let i=0;i<100;i++)Jeu.tic();const s=Jeu._();let n=0;for(let z=0;z<4;z++){const s=Jeu._();s.h.ki=3;s.h.inv=999;Jeu.appuie('pouvoir');for(let i=0;i<110;i++){Jeu.tic();if(s.h.st==='super')n++;}}return [n,s.h.su,Jeu._().foes.filter(e=>e.st==='mort').length,Jeu.stat().tues]}",k))
    if er:print('ERR',er)
    b.close()
