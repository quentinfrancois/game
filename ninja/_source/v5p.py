# vitesse sur les îles, coupure de la 3D, formats de téléphone
from playwright.sync_api import sync_playwright
import cv2,numpy as np
with sync_playwright() as p:
    b=p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    c=b.new_context(viewport={'width':1180,'height':820},has_touch=True);pg=c.new_page();pg.on('pageerror',lambda e:print('ERR',e,(e.stack or '')[:400]));ev=pg.evaluate
    pg.goto('http://127.0.0.1:8124/');pg.wait_for_timeout(1000);ev("()=>{const s=__jeu.sauve;s.sv.aide=1;s.sv.vuMer=1;['sauvage','neige'].forEach(k=>s.sv.iles[k]=1);__jeu.lance(3,'village')}")
    arr=lambda i:(pg.wait_for_function("i=>Vil3.pret()&&Vil3.ile()===i&&document.getElementById('attente').hidden",arg=i,timeout=60000),pg.wait_for_timeout(700))
    arr('')
    for ile in ['sauvage','palmiers','neige','volcan','sables','chevaliers','esprits','mer','']:
        ev("i=>__jeu.voyageI(i)",ile);arr(ile)
        print(ile or 'village',ev("""()=>{const V=Vil3._(),I=V.IL,A=I?I.D.arrivee||[14,130,3.14]:[0,52,0];let mc=0,mt=0,t=0,d=0,n=0,i;const P=V.P;Vil3.heure(1);const pts=I&&!I.mer?[[A[0],A[1]],...I.pts.map(q=>[q.x,q.z]),[I.D.boss.x,I.D.boss.z+9],[0,0]]:[[A[0],A[1]]];for(const q of pts)for(let a=0;a<6.28;a+=1.57){P.x=q[0];P.z=q[1];P.inv=99;V.cy(a);P.a=a;V.cam.d=null;Vil3.tic(.016);Vil3.dessine(.016);mc=Math.max(mc,V.info.render.calls);mt=Math.max(mt,V.info.render.triangles);}V.scene.visible=false;for(i=0;i<120;i++){let q=performance.now();if(i%20===0)Vil3.coup('taille');Vil3.tic(.016);t+=performance.now()-q;q=performance.now();Vil3.dessine(.016);d+=performance.now()-q;}V.scene.visible=true;Vil3.heure(null);return ['appels max',mc,'triangles',mt,'calcul',((t+d)/120).toFixed(2)+' ms','geo',V.info.memory.geometries,'tex',V.info.memory.textures].join(' ')}"""))
    # mémoire après plusieurs voyages
    for k in range(3):
        for ile in ['neige','volcan','']:ev("i=>__jeu.voyageI(i)",ile);arr(ile)
        print('mémoire',k,ev("[Vil3._().info.memory.geometries,Vil3._().info.memory.textures]"))
    # la 3D est coupée sur une île
    perd="()=>{const g=document.getElementById('trois').getContext('webgl2');g.getExtension('WEBGL_lose_context').loseContext();}"
    ev("__jeu.voyageI('neige')");arr('neige');ev(perd);pg.wait_for_timeout(900);print('coupure sur une île :',ev("__jeu.ecran()"));ev("__jeu.lance(3,'village')");pg.wait_for_function("Vil3.pret()&&document.getElementById('attente').hidden&&__jeu.ecran()==='village'",timeout=60000);pg.wait_for_timeout(900);print('retour',ev("[Vil3.ile(),Vil3._().info.render.calls,Vil3.moi(),document.getElementById('jeu').className]"));ev("__jeu.voyageI('palmiers')");arr('palmiers');pg.screenshot(path='/tmp/q_l.jpg',type='jpeg');print('île après coupure',ev("Vil3._().info.render.calls"))
    c.close()
    n=0
    for w,h in [(390,844),(844,390),(820,1180),(1366,1024)]:
        c=b.new_context(viewport={'width':w,'height':h},has_touch=True,device_scale_factor=1);pg=c.new_page();pg.on('pageerror',lambda e:print('ERR',w,e));ev=pg.evaluate;pg.goto('http://127.0.0.1:8124/');pg.wait_for_timeout(900);pg.screenshot(path='/tmp/q_%d_t.jpg'%w,type='jpeg')
        ev("()=>{const s=__jeu.sauve;s.pts=20000;s.sv.aide=1;s.sv.vuMer=1;Object.assign(s.sv.sac,{bois:30,pierre:9,fer:2,perle:1});['sauvage','neige','palmiers'].forEach(k=>s.sv.iles[k]=1);__jeu.lance(3,'survie')}");arr('sauvage')
        ev("()=>{const q=Vil3._().IL.pts.find(q=>q.a==='comptoir');Vil3.vers(q.x+1,q.z+1.4,-1)}");pg.wait_for_timeout(1100);pg.screenshot(path='/tmp/q_%d_0.jpg'%w,type='jpeg')
        r=ev("""()=>{const R=e=>{const r=e.getBoundingClientRect();return r.width?[r.left,r.top,r.right,r.bottom]:null},v=q=>[...document.querySelectorAll(q)].filter(e=>e.offsetParent!==null&&getComputedStyle(e).visibility!=='hidden').map(e=>[e.id||e.dataset.a||e.className,R(e)]).filter(q=>q[1]);const l=v('.pad').concat(v('#achat'),v('#croix,#stick,#manche'),v('#sac,#carteB,#sonB,#pauseB'),v('#vieV'),v('#infov')),o=[];for(let i=0;i<l.length;i++){const a=l[i][1];if(a[0]<-1||a[1]<-1||a[2]>innerWidth+1||a[3]>innerHeight+1)o.push('hors écran '+l[i][0]);for(let j=0;j<i;j++){const c=l[j][1];if(a[0]<c[2]-6&&a[2]>c[0]+6&&a[1]<c[3]-6&&a[3]>c[1]+6)o.push(l[i][0]+' sur '+l[j][0]);}}return o}""");print(w,h,'chevauchements',r)
        ev("__jeu.comptoir()");pg.wait_for_timeout(500);pg.screenshot(path='/tmp/q_%d_1.jpg'%w,type='jpeg');ev("__jeu.sacI()");pg.wait_for_timeout(500);pg.screenshot(path='/tmp/q_%d_2.jpg'%w,type='jpeg');ev("__jeu.carteMer()");pg.wait_for_timeout(500);pg.screenshot(path='/tmp/q_%d_3.jpg'%w,type='jpeg');ev("document.querySelector('#menu .fort').click();__jeu.voyageI('mer')");arr('mer');pg.screenshot(path='/tmp/q_%d_4.jpg'%w,type='jpeg');c.close()
    b.close()
def bande(w,h,ks,H):return np.hstack([cv2.resize(cv2.imread('/tmp/q_%d_%s.jpg'%(w,k)),(round(w*H/h),H),interpolation=cv2.INTER_AREA) for k in ks])
l=[bande(390,844,'t01234',760),bande(844,390,'t01',330),bande(844,390,'234',330),bande(820,1180,'t0123',620)];W=max(q.shape[1] for q in l);cv2.imwrite('/tmp/q.jpg',np.vstack([cv2.copyMakeBorder(q,0,8,0,W-q.shape[1],cv2.BORDER_CONSTANT) for q in l]))
