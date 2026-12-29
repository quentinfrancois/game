# rides, cils, couronnes, étoffes
import numpy as np
from coiffe import S01,nor
from scipy.spatial import cKDTree
def bruit3(p,seed=0,oct=4):
    # bruit de valeur, assez doux pour des plis
    r=np.random.default_rng(seed);T=r.random((32,32,32));s=np.zeros(len(p));a=.5;q=p.copy()
    for _ in range(oct):
        i=np.floor(q).astype(int);f=q-i;f=f*f*(3-2*f);g=lambda x,y,z:T[(i[:,0]+x)%32,(i[:,1]+y)%32,(i[:,2]+z)%32];
        c=[[g(x,y,0)*(1-f[:,2])+g(x,y,1)*f[:,2] for y in(0,1)] for x in(0,1)];s+=a*((c[0][0]*(1-f[:,1])+c[0][1]*f[:,1])*(1-f[:,0])+(c[1][0]*(1-f[:,1])+c[1][1]*f[:,1])*f[:,0]);q=q*2.03+7.1;a*=.5
    return s/(1-.5**oct)
def dpoly(P,L):
    d=np.full(len(P),9.);t=np.zeros(len(P));L=np.array(L);l=np.r_[0,np.cumsum(np.linalg.norm(np.diff(L,axis=0),axis=1))]
    for i in range(len(L)-1):
        a,b=L[i],L[i+1];u=np.clip(((P-a)@(b-a))/((b-a)@(b-a)),0,1);e=np.linalg.norm(P-a-u[:,None]*(b-a),axis=1);m=e<d;d[m]=e[m];t[m]=((l[i]+u*(l[i+1]-l[i]))/l[-1])[m]
    return d,t
def rides(v,n,T,age,r):
    """creux et bourrelets de l'âge ; rend le déplacement et la profondeur des creux"""
    D=np.zeros(len(v));K=np.zeros(len(v));F=(v[:,2]>.55)&(v[:,1]>T.yc-.05);P=v[F][:,:2];y=T.ye;x=T.xe;d_=np.zeros(len(P));k_=np.zeros(len(P))
    def creux(L,larg,prof,bord=.6,bout=(.25,.25)):
        nonlocal d_,k_
        d,t=dpoly(P,L);e=S01(0,bout[0],t)*S01(1,1-bout[1],t);g=np.exp(-(d/larg)**2)*e;d_+=-prof*g+prof*bord*np.exp(-((d-larg*1.9)/(larg*1.2))**2)*e;k_=np.maximum(k_,g)
    a=age
    for i,h in enumerate((.36,.47,.58,.69)):
        L=[(X,y+h+.028*np.cos(X*7+i*1.3)+.03*np.cos(X*3.2)+r.normal(0,.006)) for X in np.linspace(-.46+.03*i,.46-.02*i,15)];creux(L,.011,.008*a*(1.1-.2*i))
    for s in(1,-1):
        creux([(s*.050+.006,y+.13),(s*.064+.004,y+.20),(s*.056,y+.27)],.009,.009*a*(1.15-.3*s))
        for q in(.30,.10,-.12,-.34):creux([(s*(x+.165),y-.015+q*.10),(s*(x+.25),y+q*.28),(s*(x+.33),y+q*.55-.02)],.008,.009*a)
        creux([(s*(x-.11),y-.085),(s*(x-.02),y-.135),(s*(x+.10),y-.12),(s*(x+.16),y-.07)],.014,.012*a,.8);creux([(s*(x-.10),y-.15),(s*(x-.0),y-.215),(s*(x+.12),y-.20)],.022,.010*a,.6)
        creux([(s*.135,T.ym+.34),(s*.20,T.ym+.21),(s*.255,T.ym+.06),(s*.265,T.ym-.06)],.022,.020*a+.0015,.7,(.2,.4));creux([(s*.215,T.ym-.02),(s*.235,T.ym-.12)],.012,.010*a)
        0
    D[F]=d_*np.clip(n[F][:,2]*1.6,0,1);K[F]=k_;return D,np.clip(K,0,1)*S01(0,.35,age)
def cils(V,G,r,nh=85,nb=48,lon=1.):
    L=[]
    for c in 'lr':
        ce=V[np.unique(G[f'helper-{c}-eye'][0])].mean(0)
        for h in '12':
            f=np.array(G[f'helper-{c}-eyelashes-{h}'][0]);u=np.unique(f);p=V[u];d=np.linalg.norm(p-ce,axis=1);xs=np.linspace(p[:,0].min()+.006,p[:,0].max()-.012,11);b=np.array([p[I[np.argmin(d[I])]] for I in (np.argsort(abs(p[:,0]-X))[:9] for X in xs)]);b=b[np.argsort(b[:,0])];haut=h=='2';n=nh if haut else nb;sg=1 if c=='l' else -1
            x=r.random(n)*.94+.03;X=b[0,0]+x*(b[-1,0]-b[0,0]);A=np.stack([X]+[np.interp(X,b[:,0],b[:,k]) for k in(1,2)],1);xo=x if sg>0 else 1-x
            d_=np.stack([sg*(-.45+1.35*xo)+r.normal(0,.13,n),(.62 if haut else -.75)+r.normal(0,.10,n),np.full(n,1.)],1);d_=nor(d_);l=(.085*(.65+.5*xo)*(.75+.35*r.random(n)) if haut else .045*(.6+.5*xo)*(.7+.5*r.random(n)))*lon
            q=np.linspace(0,1,8)[None,:,None];co=np.array([0,.055 if haut else -.022,0])*lon;L.append(A[:,None]+d_[:,None]*(q*l[:,None,None])+co*q*q*(l[:,None,None]/.085)-np.array([0,.018 if haut else -.006,0])*np.sin(q*3.14)*(l[:,None,None]/.085))
    return np.concatenate(L)
def anneau(pts,y0,y1,zc=.45,marge=.03,n=180,mini=None):
    """tour de tête posé sur les cheveux : devant à la hauteur y0, derrière à y1"""
    th=np.linspace(-np.pi,np.pi,n,endpoint=False);a=np.arctan2(pts[:,0],pts[:,2]-zc);R=np.hypot(pts[:,0],pts[:,2]-zc);rr=np.empty(n);yy=y0+(y1-y0)*(1-np.cos(th))/2
    for i,t in enumerate(th):
        m=(abs((a-t+np.pi)%(2*np.pi)-np.pi)<.10)&(abs(pts[:,1]-yy[i])<.09);rr[i]=np.percentile(R[m],88) if m.sum()>8 else np.nan
    ok=~np.isnan(rr);rr=np.interp(th,th[ok],rr[ok],period=2*np.pi)
    f=np.fft.rfft(rr);f[7:]=0;rr=np.fft.irfft(f,n)+marge;return th,np.stack([np.sin(th)*rr,yy,zc+np.cos(th)*rr],1),yy
def feuille(l=.34,w=.055,creux=.35,nu=9,nv=5,pointe=1.):
    u=np.linspace(0,1,nu);v=np.linspace(-1,1,nv);U,W=np.meshgrid(u,v,indexing='ij');b=w*np.sin(np.pi*np.clip(U,0,1)**.80)**.85*pointe;X=U*l;Y=W*b;Z=.10*l*np.sin(U*np.pi*.9)+creux*abs(Y)*1.0-.014*(1-abs(W))*0;P=np.stack([X,Y,Z],-1).reshape(-1,3);F=[(i*nv+j,(i+1)*nv+j,(i+1)*nv+j+1,i*nv+j+1) for i in range(nu-1) for j in range(nv-1)];return P,F
def laurier(pts,T,r,y0=.78,y1=.35,n=26,l=.36,w=.060,sens=1,mont=.5):
    th,C,_=anneau(pts,T.ye+y0,T.ye+y1);P,F=feuille(l,w);V=[];Q=[]
    for s in(1,-1):
        for i in range(n):
            t=np.pi*(1-(i+.3)/n)*s*.985
            for k in(0,1):
                tt=t+(k*.4)*(-s)*np.pi/n;j=np.searchsorted(th,tt)%len(th);c=C[j];tg=nor(C[(j-s*2)%len(th)]-C[(j+s*2)%len(th)]);ou=nor(np.array([np.sin(tt),.1,np.cos(tt)]));up=nor(np.cross(ou,tg));a=(1 if k else -1)*(mont+r.normal(0,.10))+0.;d=nor(tg*np.cos(a)+up*np.sin(a)*(1)+ou*(.22+r.normal(0,.05)));la=nor(np.cross(ou,d));no=np.cross(d,la);sc=(.82+.3*r.random())*(1-.35*S01(.85,1,i/n));q=P*sc;V.append(c+q[:,:1]*d+q[:,1:2]*la+q[:,2:]*no);Q+= [tuple(x+len(P)*(len(V)-1) for x in f) for f in F]
    tige=[];m=8;R=.016
    a=np.linspace(0,2*np.pi,m,endpoint=False);
    for i in range(len(th)):
        ou=nor(np.array([np.sin(th[i]),0,np.cos(th[i])]));tige.append(C[i]+R*(np.cos(a)[:,None]*ou+np.sin(a)[:,None]*np.array([0,1,0])))
    N=len(th);TF=[(i*m+j,((i+1)%N)*m+j,((i+1)%N)*m+(j+1)%m,i*m+(j+1)%m) for i in range(N) for j in range(m)];return np.concatenate(V),Q,np.concatenate(tige),TF
def couper(f,d):
    """découpe nette d'une surface là où d=0 : rend les triangles et la façon de mélanger les sommets"""
    T=np.concatenate([f[:,[0,1,2]],f[:,[0,2,3]]]) if f.shape[1]==4 else f;k=(d[T]>0).sum(1);T=T[k>0];k=k[k>0];S=[tuple((a,a,0.) for a in t) for t in T[k==3]]
    for t in T[(k==1)|(k==2)]:
        p=[]
        for i in range(3):
            a,b=int(t[i]),int(t[(i+1)%3])
            if d[a]>0:p.append((a,a,0.))
            if (d[a]>0)!=(d[b]>0):
                a2,b2=min(a,b),max(a,b);p.append((a2,b2,round(float(d[a2]/(d[a2]-d[b2])),4)))
        for i in range(1,len(p)-1):S.append((p[0],p[i],p[i+1]))
    I={};F=[[I.setdefault(x,len(I)) for x in t] for t in S];K=list(I);A=np.array([x[0] for x in K]);Bb=np.array([x[1] for x in K]);t=np.array([x[2] for x in K])[:,None];F=np.array(F);F=F[(F[:,0]!=F[:,1])&(F[:,1]!=F[:,2])&(F[:,0]!=F[:,2])]
    return F,lambda q:(q[A]*(1-t)+q[Bb]*t if q.ndim>1 else q[A]*(1-t[:,0])+q[Bb]*t[:,0])
def drape(v,n,f,masque,sens,ep=.07,amp=.075,freq=(2.6,.45),seed=3,bord=.05):
    """une étoffe posée sur le corps : la peau écartée, creusée de plis qui suivent « sens »"""
    m=masque(v);F,mel=couper(f,m);p,nn,mm=mel(v),nor(mel(n)),mel(m);s=nor(sens(p));a=nor(np.cross(s,nn));
    long=(p*s).sum(1);trav=(p*a).sum(1);w=bruit3(p*.9,seed,3)-.5
    A=np.stack([trav*freq[0]+w*2.2,long*freq[1]+3,w*1.5+np.zeros(len(p))],1);b=bruit3(A*1.0+11,seed+1,2);pl=1-abs(2*b-1)*2;pl=np.clip(pl,-1,1);b2=bruit3(A*2.3+5,seed+2,2);pl2=1-abs(2*b2-1)*2
    h=ep+amp*(.75*pl+.30*np.clip(pl2,-1,1));h+=bord*np.exp(-(mm/.05)**2)*.6;x=p+nn*h[:,None];return x,F
