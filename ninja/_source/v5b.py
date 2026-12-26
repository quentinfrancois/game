# îles : tout est-il accessible à pied ? marche au hasard sans blocage
import math,sys
from playwright.sync_api import sync_playwright
BFS="""(o)=>{const V=Vil3._(),lib=V.libre,pas=o.pas,R=.42,k=(a,b)=>(a+800)*4000+b+1600,vu=new Map(),f=[[Math.round(o.x/pas),Math.round(o.z/pas)]];vu.set(k(...f[0]),f[0]);while(f.length){const [a,b]=f.pop();for(const [c,d] of [[1,0],[-1,0],[0,1],[0,-1]]){const u=a+c,v=b+d,q=k(u,v);if(vu.has(q)||!lib(u*pas,v*pas,R))continue;vu.set(q,[u,v]);f.push([u,v]);}}return [...vu.values()].map(q=>[q[0]*pas,q[1]*pas]);}"""
with sync_playwright() as p:
    b=p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    c=b.new_context(viewport={'width':300,'height':220});pg=c.new_page();pg.on('pageerror',lambda e:print('ERR',e,(e.stack or '')[:500]));ev=pg.evaluate
    pg.goto('http://127.0.0.1:8124/');pg.wait_for_timeout(1000);ev("()=>{const s=__jeu.sauve;s.pts=1e6;s.sv.aide=1;s.sv.vuMer=1;__jeu.lance(3,'village')}");pg.wait_for_function("Vil3.pret()&&document.getElementById('attente').hidden",timeout=60000)
    for ile in sys.argv[1:] or ['sauvage','palmiers','neige','volcan','sables','chevaliers','esprits']:
        ev("i=>{__jeu.voyageI(i)}",ile);pg.wait_for_function("i=>Vil3.ile()===i&&document.getElementById('attente').hidden",arg=ile,timeout=60000)
        r=ev("[Vil3._().P.x,Vil3._().P.z]");z=ev(BFS,{'x':r[0],'z':r[1],'pas':.5});G={}
        for a,d in z:G.setdefault((int(a//4),int(d//4)),[]).append((a,d))
        def dist(x,y):
            m=99;i,j=int(x//4),int(y//4)
            for u in(-1,0,1):
                for v in(-1,0,1):
                    for a,d in G.get((i+u,j+v),[]):m=min(m,math.hypot(a-x,d-y))
            return m
        pb=[]
        q=ev("()=>{const V=Vil3._(),I=V.IL;return {pts:I.pts.map(q=>[q.a||'?',q.x,q.z,q.r]),cof:I.cof.map(q=>[q.x,q.z]),boss:[I.D.boss.x,I.D.boss.z],gens:V.gens.map(q=>[q.k,q.x,q.z,!!q.pts]),ani:V.ani.map(q=>[q.k,q.hx,q.hz]),arb:I.arbres.map(a=>[a.k,a.x,a.z,a.E.r]),arrivee:I.D.arrivee,ens:I.surs}}")
        for n,x,y,r in q['pts']:
            d=dist(x,y)
            if d>r*.75:pb.append(('LOIN',n,x,y,round(d,1)))
        for x,y in q['cof']:
            if dist(x,y)>1.7:pb.append(('COFFRE',round(x),round(y),round(dist(x,y),1)))
        if dist(*q['boss'])>1:pb.append(('BOSS',q['boss'],dist(*q['boss'])))
        for n,x,y,mv in q['gens']:
            if dist(x,y)>1.5:pb.append(('GENS',n,round(x,1),round(y,1),mv,round(dist(x,y),1)))
        for n,x,y in q['ani']:
            if dist(x,y)>3:pb.append(('BETE',n,x,y))
        lo=[a for a in q['arb'] if dist(a[1],a[2])>a[3]+2.2]
        print(ile,'cases',len(z),'arbres',len(q['arb']),'hors de portée',len(lo),'coffres',len(q['cof']),'PB' if pb else 'ok');[print('   ',x) for x in pb]
        print('    ',ev("()=>{const V=Vil3._(),A=V.IL.D.arrivee;let l=[];for(let z=A[1];z>A[1]-30;z-=.5)if(!V.libre(A[0],z,.42))l.push([z,JSON.stringify(V.RONDS.filter(q=>Math.hypot(q[0]-A[0],q[1]-z)<q[2]+.42)),JSON.stringify(V.IL.arbres.filter(q=>Math.hypot(q.x-A[0],q.z-z)<3).map(q=>q.k))]);return l.join(' | ')}"))
        # espèces et ressources
        print('    ',ev("()=>{const n={};Vil3._().IL.arbres.forEach(a=>n[a.k]=(n[a.k]||0)+1);return JSON.stringify(n)}"))
        print('    ',ev("""()=>{const V=Vil3._(),P=V.P;let imm=0,d=0,ox=P.x,oz=P.z,ko=0;for(let s=0;s<6;s++){for(let i=0;i<5400;i++){if(i%80===0){const a=Math.random()*7;Vil3.manette(Math.cos(a),Math.sin(a));}if(i%23===0)Vil3.coup(['taille','poing','balai','saut','pouvoir'][Math.floor(Math.random()*5)]);Vil3.tic(1/60);if(!isFinite(P.x+P.z+P.h+P.en))return 'NaN';if(!V.libre(P.x,P.z,.2)&&!(P.ko>0))return 'coincé '+[P.x,P.z];if(P.ko>0)ko++;if(i%120===119){const q=Math.hypot(P.x-ox,P.z-oz);d+=q;if(q<.05&&!(P.ko>0))imm++;ox=P.x;oz=P.z;}}}Vil3.manette(0,0);const M=Vil3._().IL;return JSON.stringify({parcouru:Math.round(d),immobile:imm+' sur 270',ko:Math.round(ko/204),enn:M.enn.length,obj:M.obj.length,coupes:M.arbres.filter(a=>a.et).length,pts:__jeu.sauve.pts-1e6,sac:__jeu.sauve.sv.sac})}"""))
    ev("__jeu.voyageI('')");pg.wait_for_function("!Vil3.ile()&&document.getElementById('attente').hidden",timeout=60000);pg.wait_for_timeout(500);print('retour',ev("[Vil3.moi(),Vil3._().MURS.length,Vil3._().gens.length]"))
    b.close()
