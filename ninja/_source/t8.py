import os,sys,json
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b=p.chromium.launch();pg=b.new_page();er=[]
    pg.on('pageerror',lambda e:(er.append(1),print('ERR',str(e)[:300],(e.stack or '')[:300])) if len(er)<6 else 0);pg.goto('file://'+os.getcwd()+'/bot.html')
    if 'armes' in sys.argv:
        for w in range(17):print('arme',w,pg.evaluate("w=>{Jeu.S.perso=w%5;Jeu.S.eq={niv:3,arm:1,ar:w};const o=[];for(let k=0;k<2;k++){const q=joue(6,.6,.1,0,{coeur:1,garde:1,lame:0});o.push(q.f+' '+q.t+'s v'+q.v+' -'+q.ch);}return Persos.ARMES[w].n+' : '+o.join(' | ')}",w),flush=True)
        for f in ['ramen','gyoza','curry','sushi','maki','poisson','the','mochi','dango','dorayaki','onigiri','pomme','pasteque','dodo']:print(f,pg.evaluate("f=>{Jeu.S.perso=4;Jeu.S.eq={niv:3,rep:[f]};const v0=(Jeu.charge(4),Jeu.S.vies),h=Jeu._().h;const z=[h.max,h.pm,h.ki,h.el,h.rl,h.rv,h.rs,v0];const q=joue(4,.6,.1,0,{coeur:1,garde:1,lame:0});return JSON.stringify(z)+' '+q.f+' '+q.t+'s pts'+q.pts}",f),flush=True)
        # pouvoir de Ren
        print(pg.evaluate("()=>{Jeu.S.perso=4;Jeu.S.eq={niv:3};Jeu.charge(4);for(let i=0;i<500;i++){Jeu.tient('d',1);Jeu.tic();if(Jeu._().foes.some(e=>Math.abs(e.x-Jeu._().h.x)<400&&e.st==='chasse'))break;}const a=Jeu._().foes.map(e=>e.hp);Jeu._().h.ki=3;Jeu.tient('d',0);Jeu.appuie('pouvoir');let m=0;for(let i=0;i<150;i++){Jeu.tic();m=Math.max(m,Jeu._().tirs.filter(t=>t.k==='loup').length);}return JSON.stringify([a,Jeu._().foes.map(e=>e.hp),'loups',m,Jeu._().h.st])}"))
    if 'modes' in sys.argv:
        pg.evaluate("()=>{window.mode=(m,g,eq,rob,a,mm)=>{window.MODE=m;Jeu.S.genreV=g;Jeu.S.eq=eq;Jeu.S.robots=rob;const q=joue(6,a,mm,0,{coeur:0,garde:0,lame:0});window.MODE='';return [m,g,q.f,q.t+'s','tour '+Jeu.S.tour,'fautes '+Jeu.S.fautes,Jeu.classement().map(c=>c.perso+':'+c.txt).join(', ')].join(' ')}}")
        for g in ['echo','devinette','ordre','calcul','statues','']:
            for k in range(2):print(pg.evaluate("([g,k])=>{Jeu.S.perso=k*2;return mode('enigmes',g,{niv:3},null,.6,.1)}",[g,k]),flush=True)
        for k in range(3):print(pg.evaluate("k=>{Jeu.S.perso=k;return mode('cibles','',{niv:3},null,.6,.1)}",k),flush=True)
        for k in range(3):print(pg.evaluate("k=>{Jeu.S.perso=k;return mode('dojo','',{niv:3},null,.6,.1)}",k),flush=True)
        for k in range(1,5):print(pg.evaluate("k=>{Jeu.S.perso=0;return mode('duel','',{niv:3},[{perso:k,niv:2,ach:{}}],.6,.1)}",k),flush=True)
        print(pg.evaluate("()=>{Jeu.S.perso=0;return mode('duel','',{niv:3},[1,2,3,4].map(p=>({perso:p,niv:2,ach:{}})),.6,.1)}"),flush=True)
        print(pg.evaluate("()=>{Jeu.S.perso=0;return mode('champions','',{niv:3},[1,2,4].map(p=>({perso:p,niv:2,ach:{}})),.6,.1)}"),flush=True)
        print(pg.evaluate("()=>{Jeu.S.perso=0;return mode('champions','',{niv:3},null,.6,.1)}"),flush=True)
    b.close()
