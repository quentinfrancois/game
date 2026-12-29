# vif.py nom=image … : la planche vivante d'un portrait (image 512, puis le bandeau des yeux dans six états) et ses repères
import sys,os,json,time;sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)));from regard import *
N=512;S='/tmp/gen/fin/';os.makedirs(S,exist_ok=True)
def planche(n,f,aveugle=False):
    t=time.time();im=cv2.imread(f)[...,::-1].copy();T=Tete(im);W=im.shape[0];l=T.l;g=l[[0,6,12,18]].mean(0);d=l[[24,30,36,42]].mean(0);b=l[48:108].mean(0)
    if g[0]>d[0]:g,d=d,g
    e=(g+d)/2;up=e-b;up/=np.linalg.norm(up);co=l[108:145];ch=co[np.argmin((co-e)@up)];q=-((ch-e)@up);H=1.63*q;fr=e+up*.63*q;c=(e-up*q+fr)/2;so=l[145:185];so=[so[:20].mean(0),so[20:].mean(0)];so.sort(key=lambda p:p[0]);nez=l[185:203].mean(0) if len(l)>=203 else e-up*.45*q
    io=np.linalg.norm(d-g);x0,x1=min(g[0],d[0])-.55*io,max(g[0],d[0])+.55*io;y0,y1=min(g[1],d[1])-.46*io,max(g[1],d[1])+.36*io;s=lambda v,r:float(r(v/W*64)/64);x0,y0,x1,y1=max(0,s(x0,np.floor)),max(0,s(y0,np.floor)),min(1,s(x1,np.ceil)),min(1,s(y1,np.ceil));x1=min(x1,x0+.5)
    X,Y=round(x0*N),round(y0*N);cw,hh=round((x1-x0)*N),round((y1-y0)*N);A=cv2.resize(im,(N,N),interpolation=cv2.INTER_AREA).astype('f4');H_=N+4+3*(hh+4);P=np.zeros((H_,N,3),'f4');P[:N]=A;D=A[Y:Y+hh,X:X+cw];P[N:]=D.reshape(-1,3).mean(0);P[N:N+4]=A[-1:]
    m=np.zeros((hh,cw),'f4');k=6;m[k:-k,k:-k]=1;m=cv2.GaussianBlur(m,(0,0),2.6)[...,None];o=float(T.o.mean())
    E=[dict(rx=-22),dict(rx=-11),dict(rx=11),dict(rx=22),dict(ferme=o*.5),dict(ferme=0.)]
    if aveugle:E=[{}]*4+E[4:]
    for i,a in enumerate(E):
        z=T.poser(T.etat(**a)) if a else im.astype('f4');z=cv2.resize(z,(N,N),interpolation=cv2.INTER_AREA)[Y:Y+hh,X:X+cw];y=N+4+(i//2)*(hh+4);x=(i%2)*(N//2);P[y:y+hh,x:x+cw]=D+(z-D)*m
    cv2.imwrite(f'{S}{n}.png',np.clip(P,0,255).round().astype('u1')[...,::-1]);r=lambda v:[round(float(a)/W,4) for a in np.ravel(v)]
    json.dump(dict(c=r(c),up=[round(float(a),4) for a in up],H=round(float(H/W),4),W=round(float(H/W*.86),4),nez=r(nez),br=r(so),y=[x0,y0,x1,y1],p=round(N/H_,5),h=round((hh+4)/H_,5)),open(f'{S}{n}.json','w'));print(n,round(time.time()-t,1),flush=True)
if __name__=='__main__':
    for a in sys.argv[1:]:
        n,f=a.split('=');
        try:planche(n,f'/tmp/gen/{f}.png',n in('homere','tiresias'))
        except Exception as x:print('ERREUR',n,x,flush=True)
    print('fini')
