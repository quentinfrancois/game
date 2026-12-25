# grand village : tout est-il accessible à pied ?
import json,math
from playwright.sync_api import sync_playwright
BFS="""(o)=>{const V=Vil3._(),lib=V.libre,pas=o.pas,R=.42,k=(a,b)=>(a+400)*2000+b+800,vu=new Map(),f=[[Math.round(o.x/pas),Math.round(o.z/pas)]];vu.set(k(...f[0]),f[0]);while(f.length){const [a,b]=f.pop();for(const [c,d] of [[1,0],[-1,0],[0,1],[0,-1]]){const u=a+c,v=b+d,q=k(u,v);if(vu.has(q)||!lib(u*pas,v*pas,R))continue;vu.set(q,[u,v]);f.push([u,v]);}}return [...vu.values()].map(q=>[q[0]*pas,q[1]*pas]);}"""
with sync_playwright() as p:
    b=p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    c=b.new_context(viewport={'width':300,'height':220});pg=c.new_page();pg.on('pageerror',lambda e:print('ERR',e,(e.stack or '')[:400]));ev=pg.evaluate
    pg.goto('http://127.0.0.1:8124/');pg.wait_for_timeout(1000);ev("()=>{__jeu.sauve.decos=Jeu.RAY.meubles.obj.map(o=>o.i);__jeu.sauve.arm=2;__jeu.sauve.pts=1e6;__jeu.lance(3,'village')}");pg.wait_for_function("Vil3.pret()&&document.getElementById('attente').hidden",timeout=60000)
    z=ev(BFS,{'x':0,'z':52,'pas':.5});print('cases libres',len(z))
    G={}
    for a,d in z:G.setdefault((int(a//4),int(d//4)),[]).append((a,d))
    def dist(x,y):
        m=99;i,j=int(x//4),int(y//4)
        for u in(-1,0,1):
            for v in(-1,0,1):
                for a,d in G.get((i+u,j+v),[]):m=min(m,math.hypot(a-x,d-y))
        return m
    portes=ev("Vil3.MAIS.map(m=>[m.id,m.porte[0],m.porte[1],m.sort[0]+m.n[0]*.8,m.sort[2]+m.n[1]*.8])")
    for id,x,y,sx,sy in portes+[['porte',0,63,0,58]]:
        d,e=dist(x,y),dist(sx,sy)
        if d>1.6 or e>.8:print('PORTE',id,round(d,1),round(e,1),x,y)
    for n,x,y,r in ev("Vil3.PTS.map(q=>[q.a,q.x,q.z,q.r]).concat(Vil3.DAR.map((q,i)=>['daruma'+i,q[0],q[1],1.9]),Vil3.COF.map((q,i)=>['coffre'+i,q[0],q[1],1.9]),Vil3._().ani.map(q=>['bete '+q.k+q.i,q.hx,q.hz,q.k==='grue'||q.k==='hibou'||q.k==='singe'?6:3]))"):
        d=dist(x,y)
        if d>r*.8:print('LOIN',n,x,y,round(d,1))
    for m in range(8):
        ev("(j)=>Vil3.jour(0,j)",m);id,x,y,sx,sy=ev("(()=>{const m=Vil3.MAIS.find(q=>q.id==='mystere');return [m.id,m.porte[0],m.porte[1],m.sort[0],m.sort[2]]})()")
        if dist(x,y)>1.6 or dist(sx,sy)>.8:print('MYSTERE',m,x,y,dist(x,y),dist(sx,sy))
    for k in ['fete','port','champs','onsen','mont','bambous','allee','sanct','place','jardin','armes','gout','chateau','autel','sommet']:
        r=ev("(k)=>{Vil3.va('@'+k);const P=Vil3._().P;return [P.x,P.z,Vil3._().zoneDe(P.x,P.z)]}",k);d=dist(r[0],r[1])
        if d>.8:print('VOYAGE',k,r,d)
    print('zones',ev("Vil3.ZONES.map(q=>q[0])"))
    for id,*_ in portes:
        if id in('dojo','arene','temple'):continue
        for pi in ([id,'etage'] if id=='maison' else [id]):
            ev("""o=>{if(o[0]!=='etage')Vil3.va(o[0]);if(o[0]==='mystere')Vil3.jour(0,3);Vil3.ouvre(o[0]);}""",[pi]);r=ev("[Vil3._().P.x,Vil3._().P.z]");z=ev(BFS,{'x':r[0],'z':r[1],'pas':.25})
            mq=ev("""(z)=>{const V=Vil3._(),P=V.P,vus=new Set();for(const [x,y] of z){P.x=x;P.z=y;Vil3.tic(.0001);const i=__jeu.ici();if(i)vus.add(i.cle);}return [...vus]}""",z)
            att=ev("Vil3._().piece.obj.filter(q=>!q.deco).map(q=>q.cadeau?'cadeau':q.o.c+q.o.i).concat(Vil3._().piece.pts.map((q,i)=>q.a+i),Vil3._().piece.lit?['lit','armoire']:[])")+([] if pi=='etage' else ['sortie'])
            m=[a for a in att if a not in mq]
            if m or len(z)<150 or 'voisin' not in pi:print(pi,len(z),'cases,',len(att),'choses',('MANQUE '+str(m)) if m else 'ok')
        ev("Vil3.sort()");r=ev("[Vil3._().P.x,Vil3._().P.z]")
        if dist(r[0],r[1])>.8:print('SORTIE',id,r,dist(*r))
    print(ev("""()=>{let imm=0,d=0,zs=new Set();const V=Vil3._(),P=V.P;let ox=P.x,oz=P.z,a=0;for(const s of ['sushi','@fete','@port','@mont','@bambous','@chateau','@champs','@jardin','@onsen','@sommet','@autel','@sanct']){Vil3.va(s);ox=P.x;oz=P.z;for(let i=0;i<7200;i++){if(i%70===0){a=Math.random()*7;Vil3.manette(Math.cos(a),Math.sin(a));}Vil3.tic(1/60);if(!isFinite(P.x+P.z))return 'NaN';if(!V.dansMonde(P.x,P.z))return 'dehors '+[s,P.x,P.z];zs.add(V.zoneDe(P.x,P.z));if(i%120===119){const q=Math.hypot(P.x-ox,P.z-oz);d+=q;if(q<.05)imm++;ox=P.x;oz=P.z;}}}Vil3.manette(0,0);return {parcouru:Math.round(d),immobile:imm+' sur 720',zones:[...zs]}}"""))
    b.close()
