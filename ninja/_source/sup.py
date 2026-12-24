from vue import *
R='''([n,s,k])=>new Promise(r=>{__jeu.lance(n);const f=()=>{if(!Jeu.pret())return setTimeout(f,50);__jeu.pause(true);for(let i=0;i<90;i++)Jeu.tic();const q=Jeu._(),L=q.L,x0=L.arenes[1].x0;q.foes.forEach(e=>{if(e.x<x0+1500){e.hp=0;e.st='mort';e.k=70}});L.arenes[0].st=2;q.h.x=x0+430;for(let i=0;i<150;i++){Jeu.tic();q.h.hp=6;q.h.inv=9;}
 if(s>=0){q.h.ki=3;q.h.st='sol';q.h.pr=48;Jeu._().foes.forEach((e,i)=>{e.x=q.h.x+[130,-120,220,-210][i%4];e.pr=[40,60,30,70][i%4];e.st='chasse';e.cool=90;});for(const t of Jeu.COMBO[s].s){if(t==='garde'){Jeu.tient('garde',1);Jeu.tic();Jeu.tient('garde',0);}else Jeu.appuie(t);for(let i=0;i<5;i++)Jeu.tic();}for(let i=0;i<k;i++)Jeu.tic();}else for(let i=0;i<k;i++){Jeu.tic();q.h.hp=6;q.h.inv=9}
 for(let i=0;i<70;i++)Jeu.dessine(document.getElementById('ecran'));r([L.arenes[1].mode&&L.arenes[1].mode.k,q.h.st,q.h.su,q.h.anim]);};f();})'''
if __name__=='__main__':
  with sync_playwright() as p:
    b=p.chromium.launch();c=b.new_context(viewport={'width':1024,'height':768},has_touch=True);pg=c.new_page();pg.on('pageerror',lambda e:print('ERR',str(e)[:300]));pg.goto(U);pg.wait_for_timeout(900)
    for i,a in enumerate([(3,0,24),(4,1,26),(5,2,22),(6,3,10),(2,-1,150),(3,-1,160),(4,-1,160),(5,-1,160)]):print(a,pg.evaluate(R,list(a)));pg.wait_for_timeout(60);pg.screenshot(path='s%d.jpg'%i,type='jpeg',quality=80)
    pg.evaluate("__jeu.aide(()=>{})");pg.wait_for_timeout(200);pg.screenshot(path='s8.jpg',type='jpeg',quality=80);b.close()
