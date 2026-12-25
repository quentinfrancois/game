# tout est-il accessible à pied ? portes, objets, sorties ; puis promenade au hasard
import json
from playwright.sync_api import sync_playwright
BFS="""(o)=>{const V=Vil3._(),lib=V.libre,pas=o.pas,R=.42,k=(a,b)=>a+','+b,vu=new Set(),f=[[Math.round(o.x/pas),Math.round(o.z/pas)]];vu.add(k(...f[0]));while(f.length){const [a,b]=f.pop();for(const [c,d] of [[1,0],[-1,0],[0,1],[0,-1]]){const u=a+c,v=b+d,q=k(u,v);if(vu.has(q)||!lib(u*pas,v*pas,R))continue;vu.add(q);f.push([u,v]);}}return [...vu].map(q=>q.split(',').map(n=>n*pas));}"""
with sync_playwright() as p:
    b=p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    c=b.new_context(viewport={'width':300,'height':220});pg=c.new_page();pg.on('pageerror',lambda e:print('ERR',e,(e.stack or '')[:400]));ev=pg.evaluate
    pg.goto('http://127.0.0.1:8124/');pg.wait_for_timeout(1000);ev("()=>{__jeu.sauve.decos=['lanterne','bonsai','sabres','paravent','aquarium','neko','armure','coffret'];__jeu.sauve.pts=1e6;__jeu.lance(3,'village')}");pg.wait_for_function("Vil3.pret()&&document.getElementById('attente').hidden",timeout=60000)
    z=ev(BFS,{'x':0,'z':52,'pas':.5});print('cases libres',len(z))
    portes=ev("Vil3.MAIS.map(m=>[m.id,m.porte[0],m.porte[1],m.sort[0]+m.n[0]*.8,m.sort[2]+m.n[1]*.8])")
    import math
    for id,x,y,sx,sy in portes+[['porte',0,63,0,58]]:
        d=min(math.hypot(a-x,c2-y) for a,c2 in z);e=min(math.hypot(a-sx,c2-sy) for a,c2 in z)
        if d>1.6 or e>.8:print('PORTE',id,round(d,1),round(e,1))
    for id,*_ in portes:
        if id in('dojo','arene','temple'):continue
        r=ev("""id=>{Vil3.va(id);Vil3.ouvre(id);const V=Vil3._(),P=V.P;return {n:V.piece.obj.map(q=>[q.x,q.z,q.deco?1:0]),W:V.piece.W,D:V.piece.D}}""",id);z=ev(BFS,{'x':0,'z':3.5,'pas':.25})
        # chaque objet doit pouvoir être choisi depuis une case libre
        mq=ev("""(z)=>{const V=Vil3._(),P=V.P,vus=new Set();for(const [x,y] of z){P.x=x;P.z=y;Vil3.tic(.0001);const i=__jeu.ici();if(i)vus.add(i.cle);}return [...vus]}""",z)
        att=ev("Vil3._().piece.obj.filter(q=>!q.deco).map(q=>q.cadeau?'cadeau':q.o.c+q.o.i)")+['sortie']+(['lit','armoire'] if id=='maison' else [])
        m=[a for a in att if a not in mq]
        print(id,len(z),'cases,',len(att),'choses',('MANQUE '+str(m)) if m else 'ok')
        ev("Vil3.sort()")
    # promenade au hasard : 4 minutes de jeu
    print(ev("""()=>{let imm=0,mx=0,d=0;const P=Vil3._().P;Vil3.va('sushi');let ox=P.x,oz=P.z,a=0;for(let i=0;i<14400;i++){if(i%50===0){a=Math.random()*7;Vil3.manette(Math.cos(a),Math.sin(a));}Vil3.tic(1/60);if(!isFinite(P.x+P.z))return 'NaN';if(i%120===119){const q=Math.hypot(P.x-ox,P.z-oz);d+=q;if(q<.05)imm++;ox=P.x;oz=P.z;}}Vil3.manette(0,0);return {parcouru:Math.round(d),immobile:imm+' sur 120'}}"""))
    b.close()
