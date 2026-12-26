# la caméra se retrouve-t-elle dans un mur ? images trop unies, à pied et à cheval
from playwright.sync_api import sync_playwright
import cv2,numpy as np,sys,json
with sync_playwright() as p:
    b=p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    c=b.new_context(viewport={'width':320,'height':230});pg=c.new_page();pg.on('pageerror',lambda e:print('ERR',e,(e.stack or '')[:400]));ev=pg.evaluate
    pg.goto('http://127.0.0.1:8124/');pg.wait_for_timeout(1000);ev("()=>{const s=__jeu.sauve;s.sv.aide=1;s.mons=['cheval'];__jeu.lance(3,'village')}")
    out=[];pg.add_style_tag(content='.nu #jeu>*:not(canvas):not(#scene):not(#cadre){opacity:0!important}.nu #pads,.nu #infov,.nu #annonce,.nu #vieV,.nu .pad{opacity:0!important}')
    for ile in sys.argv[1:] or ['sauvage','palmiers','neige','volcan','sables','chevaliers','esprits']:
        pg.wait_for_function("Vil3.pret()&&document.getElementById('attente').hidden",timeout=60000);ev("i=>__jeu.voyageI(i)",ile);pg.wait_for_function("i=>Vil3.ile()===i&&document.getElementById('attente').hidden",arg=ile,timeout=60000);pg.wait_for_timeout(900)
        r=ev("""()=>{const V=Vil3._(),I=V.IL,P=V.P,cv=document.getElementById('trois'),g=cv.getContext('webgl2'),W=cv.width,H=cv.height,px=new Uint8Array(W*H*4),out=[];let n=0;Vil3.heure(0);P.inv=1e9;
          const pts=[];V.MURS.forEach(m=>{const cx=(m[0]+m[2])/2,cz=(m[1]+m[3])/2,a=(m[2]-m[0])/2+1.2,b=(m[3]-m[1])/2+1.2;[[a,0],[-a,0],[0,b],[0,-b],[a,b],[-a,-b],[a*2,0],[-a*2,0],[0,b*2],[0,-b*2]].forEach(q=>pts.push([cx+q[0],cz+q[1]]));});V.RONDS.filter(q=>q[2]>.42&&!I.arbres.some(a=>a.R===q)).forEach(q=>{for(let k=0;k<4;k++)pts.push([q[0]+Math.cos(k*1.57)*(q[2]+1.4),q[1]+Math.sin(k*1.57)*(q[2]+1.4)],[q[0]+Math.cos(k*1.57)*(q[2]+7),q[1]+Math.sin(k*1.57)*(q[2]+7)]);});I.pts.forEach(q=>pts.push([q.x,q.z]));for(const c of I.D.chemins)for(const q of c)pts.push(q);
          const J0=V.J[0];for(const mon of ['','cheval']){J0.q.mon=mon;for(const q of pts){if(!V.libre(q[0],q[1],.42))continue;for(let a=0;a<6.28;a+=1.57){P.x=q[0];P.z=q[1];V.cy(a);P.a=a;V.cam.d=null;V.cam.sy=null;V.cam.hh=null;I.enn.length=0;Vil3.tic(.001);Vil3.tic(.4);Vil3.dessine(.001);g.readPixels(0,0,W,H,g.RGBA,g.UNSIGNED_BYTE,px);n++;let s=0,s2=0,k=0,bas=0;for(let y=Math.floor(H*.3);y<H;y+=6)for(let x=2;x<W;x+=6){const i=(y*W+x)*4,l=px[i]*.3+px[i+1]*.6+px[i+2]*.1;s+=l;s2+=l*l;k++;}const m=s/k,sd=Math.sqrt(Math.max(0,s2/k-m*m));out.push([sd,q[0],q[1],a,mon]);}}}J0.q.mon='';out.sort((a,b)=>a[0]-b[0]);return [n,out.slice(0,14)]}""")
        print(ile,'images',r[0],'plus unies',[round(q[0]) for q in r[1]])
        for q in r[1][:4]:
            ev("q=>{Vil3._().J[0].q.mon=q[4];Vil3.vers(q[1],q[2],q[3])}",q);pg.wait_for_timeout(1500);ev("document.body.classList.add('nu')");pg.screenshot(path='/tmp/w.jpg',type='jpeg');im=cv2.imread('/tmp/w.jpg');cv2.putText(im,'%s %d,%d %.1f %s'%(ile,q[1],q[2],q[3],q[4]),(4,225),0,.42,(0,0,255),1);out.append(im)
        ev("Vil3._().J[0].q.mon=''")
    while len(out)%4:out.append(out[0]*0)
    cv2.imwrite('/tmp/u.jpg',np.vstack([np.hstack(out[i:i+4]) for i in range(0,len(out),4)]));b.close()
