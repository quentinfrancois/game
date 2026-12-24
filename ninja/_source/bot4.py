from playwright.sync_api import sync_playwright
import os
with sync_playwright() as p:
    b=p.chromium.launch();pg=b.new_page();pg.on('pageerror',lambda e:print('ERR',e));pg.on('console',lambda m:print(m.text[:300]));pg.goto('file://'+os.getcwd()+'/bot.html')
    print('--- seul, chaque samouraï')
    for pe in range(4):print(['Akira','Kaito','Hana','Goro'][pe],[pg.evaluate("([n,pe])=>{Jeu.reseau(0);Jeu.S.perso=pe;let w=0,t=0;for(let k=0;k<8;k++){const q=joue(n,.6,.095,0,{coeur:Math.floor((n-1)/4.5),lame:n>7?1:0,garde:1});if(q.f==='gagne'){w++;t+=q.t}if(q.f==='bloqué')console.log(JSON.stringify(q));}Jeu.S.perso=0;return n+': '+Math.round(w/8*100)+'% '+(w?Math.round(t/w):0)+'s';}",[n,pe]) for n in (1,5,10,18)])
    print('--- à plusieurs')
    for n in (1,5,10,18,25,30):print(n,'à 2',pg.evaluate('n=>equipe(n,5,.5,.085,2)',n),'à 4',pg.evaluate('n=>equipe(n,5,.5,.085,4)',n),flush=True)
    b.close()
