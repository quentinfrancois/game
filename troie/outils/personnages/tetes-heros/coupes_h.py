# coupes_h.py : les cheveux et les barbes des héros, mèche par mèche, peignés d'après leur portrait
import sys;sys.path.insert(0,'/home/user/game/troie/outils/personnages')
import numpy as np
from chevelures import *
def semer_crane(C,g,n,front,tempe=.060,bas=1.598):
    """des racines partout où poussent les cheveux : front, tempes, tour de l'oreille, nuque"""
    i=np.arange(5600)+.5;y=1-2*i/5600;r=np.sqrt(1-y*y);th=np.pi*(1+5**.5)*i;d=np.c_[r*np.cos(th),y,r*np.sin(th)];P=C.c+d*C.rayon(d)[:,None];x=abs(P[:,0]);z=P[:,2]
    h=np.where(z>-.005,front-(x/.066)**2.2*tempe,np.where(z>-.045,1.664,bas));h=np.where(z>-.005,h,h+(front-tempe-h)*lis(z,-.030,-.005));ok=P[:,1]>h;d=d[ok];k=g.permutation(len(d))[:n];return d[k]
def peignee(C,corps,g,tas,n=760,front=1.745,L=(.030,.050),leve=(.005,.013),boucle=.002,onde=.05,larg=.011,sens='avant',desordre=.28,retombe=.35,m=12,tempe=.058,court=.55,pointe=.35,volume=.0):
    """des cheveux courts ou mi-longs : chaque mèche suit le crâne dans le sens du peigne, se soulève, boucle et retombe"""
    d=semer_crane(C,g,n,front,tempe);S=len(d);haut=lis(d[:,1],.25,.80);av=lis(d[:,2],-.2,.7)
    epi=norme(np.array([.10,.86,-.50])) # l'épi, d'où tout part
    w=d-epi;w=w-(w*d).sum(1,keepdims=True)*d;w=norme(w)
    if sens=='arriere':w=norme(w*[1,1,1]-np.array([0,0,1.])*(1.6*haut*av)[:,None]+np.array([0,.5,0])*(av*(1-haut))[:,None])
    elif sens=='cote':w=norme(w+np.array([1.,0,.2])*(.9*haut)[:,None])
    bas_=np.array([0,-1.,-.25]);w=norme(w*(.35+.65*haut)[:,None]+bas_*(1-haut)[:,None]*.9);w=norme(w+g.normal(0,desordre,(S,3))*(.55+.45*haut)[:,None]);w=norme(w-(w*d).sum(1,keepdims=True)*d)
    lo=g.uniform(*L,S)*(court+(1-court)*haut);R=C.rayon(d);t=np.linspace(0,1,m)[None];s=t*lo[:,None];dd=norme(d[:,None]*np.cos(s/R[:,None])[...,None]+w[:,None]*np.sin(s/R[:,None])[...,None]);le=g.uniform(*leve,S)[:,None]*(.45+.55*haut)[:,None]
    e=.0022+le*np.sin(np.pi*np.minimum(t*1.25,1)*(1-.5*retombe))**.8+volume*haut[:,None]*lis(t,0,.5);X=C.c+dd*(C.rayon(dd)+e)[...,None]
    # devant, rien ne descend sur les yeux ; sur les côtés, l'oreille reste dégagée
    f=(X[...,2]>.015)&(abs(X[...,0])<.058);lim=front-.012-.020*(abs(X[...,0])/.058)**2;X[...,1]=np.where(f,np.maximum(X[...,1],lim),X[...,1]);X=garde(C,X.reshape(-1,3),front,1.02).reshape(X.shape);X=adoucir(X,2);O=norme(X-C.c);M=m;X,O=echantillonner(X,M),norme(echantillonner(O,M))
    if boucle>.0005:X=onduler(X,O,np.full((S,M),boucle)*g.uniform(.7,1.3,(S,1))*(.5+.5*haut)[:,None],onde*g.uniform(.8,1.2,S),g.uniform(0,6.28,S),0.,1.)
    q=X-C.c;r=np.linalg.norm(q,axis=-1);Rr=C.rayon(q)+.0022;X=np.where((r<Rr)[...,None],C.c+q*(Rr/np.maximum(r,1e-6))[...,None],X);tas.poser(X,O,larg*g.uniform(.7,1.3,S)*(.75+.25*haut),1,np.full(S,M-2),pointe=pointe,racine=.7)
    # le fond : des mèches larges couchées sur le crâne, pour que la peau ne se voie jamais entre les autres
    d=semer_crane(C,g,190,front+.006,tempe-.004);S=len(d);haut=lis(d[:,1],.25,.80);w=d-epi;w=norme(w-(w*d).sum(1,keepdims=True)*d);w=norme(w*(.35+.65*haut)[:,None]+bas_*(1-haut)[:,None]*.9);w=norme(w-(w*d).sum(1,keepdims=True)*d);R=C.rayon(d);s=np.linspace(0,1,7)[None]*(.022+.016*haut)[:,None];dd=norme(d[:,None]*np.cos(s/R[:,None])[...,None]+w[:,None]*np.sin(s/R[:,None])[...,None]);X=C.c+dd*(C.rayon(dd)+.0016)[...,None];tas.poser(X,dd,np.full(S,.024),0,np.full(S,6),pointe=.8,racine=.8)
def fond(C,g,tas,front,tempe,n=190,ep=.0018):
    """des mèches larges couchées sur le crâne : la peau ne se voit jamais entre les autres"""
    d=semer_crane(C,g,n,front+.006,tempe-.004);S=len(d);haut=lis(d[:,1],.25,.80);epi=norme(np.array([.10,.86,-.50]));w=d-epi;w=norme(w-(w*d).sum(1,keepdims=True)*d);w=norme(w*(.35+.65*haut)[:,None]+np.array([0,-1.,-.25])*(1-haut)[:,None]*.9);w=norme(w-(w*d).sum(1,keepdims=True)*d);R=C.rayon(d);s=np.linspace(0,1,7)[None]*(.022+.016*haut)[:,None];dd=norme(d[:,None]*np.cos(s/R[:,None])[...,None]+w[:,None]*np.sin(s/R[:,None])[...,None]);X=C.c+dd*(C.rayon(dd)+ep)[...,None];tas.poser(X,dd,np.full(S,.024),0,np.full(S,6),pointe=.8,racine=.8)
def rejetee(C,corps,g,tas,front,nb=(84,88,72),longueur=(.10,.19),onde=.085,boucle=(.004,.0105),volume=.010,leve=.006,larg=(.019,.015,.011),fous=40,tempe=.055,points=30,ouvre=.10):
    """les cheveux longs d'un guerrier : rejetés en arrière depuis le front, sans raie, ils retombent en vagues derrière les oreilles et sur la nuque"""
    fond(C,g,tas,front,tempe);A=np.array([.0735,.1020,.0965])
    for c,n in enumerate([*nb,fous]):
        fou=c==len(nb);u=(np.arange(n)+.5+g.uniform(-.45,.45,n))/n*2-1;s=np.sign(u);u=np.abs(u);re=np.array([0,.020,.045,.0])[c]*g.uniform(.6,1.3,n) # chaque couche part un peu plus loin du front
        xh=s*.0685*u;yh=front-(abs(xh)/.066)**2.2*tempe+re*.45;k=np.clip(1-(xh/A[0])**2-((yh-C.c[1])/A[1])**2,.02,1);d0=norme(np.c_[xh,yh-C.c[1],A[2]*np.sqrt(k)-re*1.3]);ec=u*(1-ouvre)+ouvre
        d1=norme(np.c_[s*(.20+.95*ec**1.2)+g.normal(0,.07,n),.92-.78*ec**1.3+g.normal(0,.05,n),-.10+.16*ec+g.normal(0,.06,n)]);d2=norme(np.c_[s*(.28+.80*ec)+g.normal(0,.07,n),-.34+g.normal(0,.05,n),-.95+.72*ec**1.1+g.normal(0,.06,n)])
        t=np.linspace(0,1,12);d=bez(d0,d1,d2,t);e=.0035+.0035*c;ee=e*lis(t,0,.15)+.0015+volume*np.sin(np.pi*np.minimum(1,.12+.8*t))[None]*(.45+.55*c/3)+(leve*np.exp(-((t-.13)/.13)**2)*(1-.55*u[:,None]))*(.5+.5*g.random(n))[:,None];P=C.c+d*(C.rayon(d)+ee)[...,None];V0=norme(norme(P[:,-1]-P[:,-3])+np.array([0,-.3,-.1]));X=tomber(P[:,-1],V0,g.uniform(*longueur,n)*(.8+.3*(1-ec)),12,corps,(.006+e)*np.ones((n,1)),crane=C)
        P=adoucir(np.concatenate([P,X[:,1:]],1),3);O=norme(P-C.c);ax=P[:,12:]-np.array([0,0,-.035]);ax[...,1]=0;O[:,12:]=norme(ax);O=adoucir(O,4);l=rang(P);li=np.array([np.searchsorted(np.linspace(0,l[i,-1],points),l[i,10]) for i in range(n)]);P,O=echantillonner(P,points),norme(echantillonner(O,points));AA=(boucle[0]+(boucle[1]-boucle[0])*lis(rang(P),.10,.24))*g.uniform(.7,1.25,(n,1));P=onduler(P,O,AA,onde*g.uniform(.82,1.2,n),u*s*6+g.normal(0,.7,n)+c*2,relief=.7)
        q=P-C.c;r=np.linalg.norm(q,axis=-1);R=C.rayon(q)+.002;P=np.where(((r<R)&(q[...,1]>-.09))[...,None],C.c+q*(R/np.maximum(r,1e-6))[...,None],P);ou=(P[...,1]<1.700)&(P[...,2]>-.030)&(abs(P[...,0])<.095);P[...,2]=np.where(ou,P[...,2]-(P[...,2]+.030)*lis(1.700-P[...,1],0,.02),P[...,2]);P=adoucir(P,1);tas.poser(P,O,(.005 if fou else larg[c])*g.uniform(.75,1.3,n),2 if fou else 1,li,pointe=.3,racine=.6)
def boucles(C,corps,g,tas,n=430,front=1.745,sortie=(.012,.026),chute=(.018,.050),rayon=(.0060,.0105),tours=(1.1,1.8),larg=.0126,m=20,tempe=.058,avant=.3,nuque=1.3):
    """des boucles souples et épaisses, en désordre, comme sur les statues"""
    d=semer_crane(C,g,n,front,tempe);S=len(d);P=C.c+d*C.rayon(d)[:,None];haut=lis(d[:,1],.1,.8);t=np.linspace(0,1,m)[None];bo=norme(d+np.c_[g.normal(0,.32,S),g.uniform(-.05,.40,S),g.normal(avant,.30,S)*haut]);to=norme(d*[1,.2,1]+[0,0,.02]);H=g.uniform(*sortie,S)*(.55+.45*haut);ch=g.uniform(*chute,S)*(1+(nuque-1)*lis(-d[:,2],.2,.8))
    X=P[:,None]+bo[:,None]*(H[:,None]*np.sin(np.minimum(t*1.5,1)*np.pi/2))[...,None]+to[:,None]*(.012*t**1.3)[...,None]-np.array([0,1.,0])*(ch[:,None]*t**1.7)[...,None]
    q=X-C.c;r=np.linalg.norm(q,axis=-1);R=C.rayon(q)+.004+.007*t;X=np.where(((r<R)&(q[...,1]>-.1))[...,None],C.c+q*(R/np.maximum(r,1e-6))[...,None],X)
    f=(X[...,2]>.015)&(abs(X[...,0])<.056);X[...,1]=np.where(f,np.maximum(X[...,1],front-.010-.020*(abs(X[...,0])/.056)**2),X[...,1]);X=echantillonner(adoucir(X,2),m);T,A,Bn=cadre(X,np.repeat(d[:,None],m,1));l=rang(X);R_=g.uniform(*rayon,S)[:,None]*lis(l,0,.014);an=g.uniform(0,6.28,S)[:,None]+np.where(g.random(S)<.5,1,-1)[:,None]*l/l[:,-1:]*2*np.pi*g.uniform(*tours,S)[:,None];O=np.cos(an)[...,None]*A+np.sin(an)[...,None]*Bn;X=X+O*R_[...,None]
    q=X-C.c;r=np.linalg.norm(q,axis=-1);R=C.rayon(q)+.0025;X=np.where(((r<R)&(q[...,1]>-.1))[...,None],C.c+q*(R/np.maximum(r,1e-6))[...,None],X);O=norme(O*.6+norme(X-C.c)*.8)
    for c in range(S):tas.L.append((X[c],O[c],float(larg*g.uniform(.75,1.4)),1,m-4,.5,.7,g.integers(0,64),g.uniform(-1,1)))
    d=semer_crane(C,g,190,front+.006,tempe-.004);S=len(d);haut=lis(d[:,1],.25,.80);w=norme(np.array([0,-1.,-.2])+d*0);w=norme(w-(w*d).sum(1,keepdims=True)*d);R=C.rayon(d);s=np.linspace(0,1,7)[None]*.034;dd=norme(d[:,None]*np.cos(s/R[:,None,None].squeeze(-1))[...,None]+w[:,None]*np.sin(s/R[:,None])[...,None]);X=C.c+dd*(C.rayon(dd)+.0025)[...,None];tas.poser(X,dd,np.full(S,.026),0,np.full(S,6),pointe=.8,racine=.8)
def barbe(v,no,F,densite,g,n,L=(.007,.013),larg=.0042,bas=.0,frise=.0008,m=7):
    """une barbe poil par poil : densite(points) entre 0 et 1, lue sur le portrait. Rend cartes et racines"""
    a=np.linalg.norm(np.cross(v[F[:,1]]-v[F[:,0]],v[F[:,2]]-v[F[:,0]]),axis=1);c=v[F].mean(1);p=a*np.clip(densite['f'](c),0,1);N=n*3;k=g.choice(len(F),N,p=p/p.sum());u=g.random((N,2));q=u.sum(1)>1;u[q]=1-u[q];b=np.c_[1-u.sum(1),u];P=(v[F[k]]*b[:,:,None]).sum(1);O=norme((no[F[k]]*b[:,:,None]).sum(1));de=densite['f'](P);o=g.random(N)<de*1.3;P,O,de,k=P[o][:n],O[o][:n],de[o][:n],k[o][:n];S=len(P);yb,yn,ym=densite['bouche'],densite['nez'],densite['menton'];x=P[:,0]
    mou=(P[:,1]>yb-.001)&(abs(x)<.034);me=np.exp(-(x/.024)**2)*lis(-P[:,1],-yb+.010,-ym);w=np.c_[x*3.,-np.ones(S),.10+0*x];w[mou]=np.c_[np.sign(x[mou]+1e-6)*(.55+14*abs(x[mou])),-.75+0*x[mou],.12+0*x[mou]];w=norme(w);w=norme(w-(w*O).sum(1,keepdims=True)*O*.9+O*(.34+.25*me)[:,None]+g.normal(0,.20,(S,3)));lo=g.uniform(*L,S)*(.55+.45*de)*np.where(mou,.72,1.)*(1+bas*me);t=np.linspace(0,1,m)[None];X=P[:,None]-O[:,None]*.0006+w[:,None]*(lo[:,None]*t)[...,None]-np.array([0,1.,0])*(lo[:,None]*.35*t*t)[...,None]+O[:,None]*(lo[:,None]*.10*np.sin(np.pi*t))[...,None]
    X=X+g.normal(0,1,(S,1,3))*frise*np.sin(t*g.uniform(3,7,(S,1))+g.uniform(0,6,(S,1)))[...,None];X=echantillonner(X,m) if 0 else X;Oo=norme(np.repeat(O[:,None],m,1)+np.array([0,.15,0]));return X,Oo,larg*g.uniform(.7,1.35,S),F[k,0],de
VAGUES=dict(boucle=.0070,onde=.046,desordre=.42,sens='avant',retombe=.45,court=.70,volume=.006,pointe=.28)
def mi_longue(C,co,g,t,f,long=(.05,.10),nb=(104,100,90),onde=.060,boucle=(.0065,.0105),leve=.017,volume=.009,joue=.06,larg=(.0150,.0125,.0105),points=26,**k):
    """des cheveux qui partent du front, montent, s'ouvrent des deux côtés et finissent en vagues autour des oreilles et sur la nuque"""
    fond(C,g,t,f,.056);longue(C,co,g,t,nb=nb,longueur=long,front=27,devant=.34,ep=(.003,.007,.012),onde=onde,boucle=boucle,volume=volume,fous=34,joue=joue,leve=leve,relief=.75,larg=larg,points=points,**k)
def boucles(C,co,g,tas,front,n=900,ng=180,L=(.055,.095),onde=.036,amp=.0060,volume=.014,raie=None,cote=.35,poids=.22,larg=.0074,m=10,visage=1.06,leve=.62,serre=.80,plaque=.55,evase=0.):
    """de vraies boucles : quelques guides poussent du crâne, montent, se couchent dans le sens du peigne et retombent sous leur poids ; les mèches voisines s'y rassemblent et tournent ensemble"""
    fond(C,g,tas,front,.056);N=20;d=semer_crane(C,g,ng,front-.002,.056);S=len(d);P=C.c+d*(C.rayon(d)+.001)[:,None];R0=P.copy();haut0=lis(d[:,1],.10,.75);av0=lis(d[:,2],.0,.75);lo=g.uniform(*L,S)*(plaque+(1-plaque)*haut0);se=np.sign(P[:,0]-(raie if raie is not None else 0)+g.normal(0,.004,S)) if raie is not None else np.where(g.random(S)<.5,1,-1)*0+np.sign(P[:,0]+g.normal(0,.02,S))
    def peigne(P):
        e=norme(P-C.c);h=lis(e[:,1],.10,.72)[:,None];a=lis(e[:,2],-.1,.7)[:,None];w=h*a*(np.array([0,.25,-1.])*(1-cote)+np.c_[se,0*se,-.15*abs(se)]*cote)+h*(1-a)*np.array([0,-.55,-.75])+(1-h)*np.array([0,-1.,-.35]);w=w-(w*e).sum(1,keepdims=True)*e;return norme(w),e
    w,e=peigne(P);le=(.18+(leve-.18)*haut0*(.35+.65*av0))[:,None];D=norme(e*le+w*(1-le)+g.normal(0,.16,(S,3)));h=(lo/(N-1))[:,None];X=[P];vo=volume*g.uniform(.6,1.35,S)*(.35+.65*haut0)
    for j in range(1,N):
        t=j/(N-1);w,e=peigne(P);ht=np.linalg.norm(P-C.c,axis=1)-C.rayon(e);cible=.003+vo*np.sin(np.pi*min(1,t*1.1+.12))**.7;D=norme(D*.70+w*.30+np.array([0,-1.,0])*(poids*t)+e*np.clip((cible-ht)*22,-.45,.45)[:,None]);P=P+D*h;q=P-C.c;r=np.linalg.norm(q,axis=1);rr=C.rayon(q/r[:,None])+.0028;P=C.c+q*np.maximum(1,rr/r)[:,None];P=garde(C,P,front,visage);X.append(P)
    X=np.stack(X,1);X=adoucir(X,2);O=norme(X-C.c);T=norme(np.gradient(X,axis=1));O=norme(O-(O*T).sum(-1,keepdims=True)*T);B=np.cross(T,O);t=np.linspace(0,1,N)[None];l=t*lo[:,None];ph=g.uniform(0,6.28,(S,1));sg=np.where(g.random(S)<.5,1,-1)[:,None];fi=2*np.pi*l/(onde*g.uniform(.8,1.25,(S,1)))*sg+ph;a=amp*g.uniform(.65,1.35,(S,1))*lis(t,.04,.45)
    # les mèches : chacune rejoint le guide le plus proche et tourne avec lui
    r=semer_crane(C,g,n,front,.056);k=(r@d.T+g.normal(0,.006,(len(r),S))).argmax(1);K=len(r);Q=C.c+r*(C.rayon(r)+.0008)[:,None];u=np.linspace(0,1,m)[None]*g.uniform(.74,1.,(K,1));lire_=lambda A:np.stack([np.stack([np.interp(u[i],t[0],A[k[i],:,c]) for c in range(A.shape[2])],-1) for i in range(K)]);Xk,Ok,Bk=lire_(X),lire_(O),lire_(B);fk=np.stack([np.interp(u[i],t[0],fi[k[i]]) for i in range(K)])+g.normal(0,.32,(K,1));ak=np.stack([np.interp(u[i],t[0],a[k[i]]) for i in range(K)])*g.uniform(.85,1.15,(K,1))
    Y=Xk+(Q-R0[k])[:,None]*(1-serre*lis(u,.02,.85))[...,None]+(Ok*(np.cos(fk)*.85)[...,None]+Bk*np.sin(fk)[...,None])*ak[...,None]+g.normal(0,1,(K,1,3))*.0022*lis(u,.1,1.)[...,None];q=Y-C.c;rn=np.linalg.norm(q,axis=-1);rr=C.rayon((q/rn[...,None]).reshape(-1,3)).reshape(rn.shape)+.0022;Y=C.c+q*np.maximum(1,rr/rn)[...,None];Y=garde(C,Y.reshape(-1,3),front,visage-.03).reshape(Y.shape)
    
    if evase:b=lis(-Y[...,1],-1.640,-1.540);h_=np.hypot(Y[...,0],Y[...,2]-C.c[2]);k_=1+evase*b/np.maximum(h_,.02);Y[...,0]*=k_;Y[...,2]=C.c[2]+(Y[...,2]-C.c[2])*k_;Y=co.pousse(Y.reshape(-1,3),.010).reshape(Y.shape)
    Y[:,2:]=adoucir(Y,1)[:,2:];print('boucles : pointes y',np.percentile(Y[:,-1,1],[5,50,95]).round(3),'écartées',(plis(Y)>1.75).mean().round(2),flush=True);On=norme(Ok+(Ok*np.cos(fk)[...,None]+Bk*np.sin(fk)[...,None])*(.75*lis(u,.1,.5))[...,None]);haut=lis(r[:,1],.1,.75);tas.poser(Y,On,larg*g.uniform(.65,1.3,K)*(.8+.2*haut),1,np.full(K,max(3,int(m*.55))),pointe=.16,racine=.72)
def garde(C,P,front,visage):
    """le visage reste dégagé : une mèche qui descendrait sur le front suit la naissance des cheveux ; plus bas, elle passe derrière la joue"""
    q=P-C.c;r=np.hypot(q[:,0],q[:,2]);az=np.arctan2(abs(q[:,0]),q[:,2]);ly=front+.0015-(np.minimum(abs(q[:,0]),.066)/.066)**2.2*.056;ma=ly-P[:,1];c=(ma>0)&(az<visage)
    if c.any():
        P=P.copy();haut=c&(ma<.016);P[haut,1]=ly[haut];k=c&~haut;s=np.where(q[:,0]<0,-1,1);P[k,0]=(C.c[0]+s*np.sin(visage)*r)[k];P[k,2]=(C.c[2]+np.cos(visage)*r)[k]
        q=P-C.c;rn=np.linalg.norm(q,axis=1);rr=C.rayon(q/rn[:,None])+.0034;f=np.where(c,np.maximum(1,rr/rn),1.);P=C.c+q*f[:,None]
    return P
COUPES_H=dict(
 achille=lambda C,co,g,t,f:boucles(C,co,g,t,f,n=740,ng=150,L=(.32,.44),onde=.072,amp=.0115,volume=.011,raie=.006,cote=.56,poids=1.0,larg=.0074,m=18,leve=.66,plaque=.80,serre=.66,evase=.022),
 agamemnon=lambda C,co,g,t,f:rejetee(C,co,g,t,f,nb=(66,68,56),longueur=(.08,.15),boucle=(.003,.009),volume=.003,leve=.002,larg=(.0160,.0130,.0105),fous=30),
 ulysse=lambda C,co,g,t,f:boucles(C,co,g,t,f,n=900,ng=170,L=(.060,.100),onde=.040,amp=.0066,volume=.017,cote=.30,poids=.24),
 menelas=lambda C,co,g,t,f:boucles(C,co,g,t,f,n=900,ng=190,L=(.050,.085),onde=.030,amp=.0066,volume=.018,cote=.34,poids=.22),
 patrocle=lambda C,co,g,t,f:boucles(C,co,g,t,f,n=1050,ng=170,L=(.085,.135),onde=.062,amp=.0070,volume=.013,raie=.008,cote=.60,poids=.46,larg=.0064,m=11,leve=.52),
 paris=lambda C,co,g,t,f:boucles(C,co,g,t,f,n=1050,ng=170,L=(.090,.145),onde=.072,amp=.0068,volume=.013,raie=-.006,cote=.60,poids=.48,larg=.0064,m=11,leve=.55),
 ajax=lambda C,co,g,t,f:peignee(C,co,g,t,n=1750,m=5,front=f,L=(.026,.046),leve=(.003,.009),boucle=.0016,onde=.045,larg=.0042,sens='arriere',desordre=.22,pointe=.18),
 diomede=lambda C,co,g,t,f:peignee(C,co,g,t,n=1750,m=5,front=f,L=(.030,.056),leve=(.004,.013),boucle=.0012,onde=.050,larg=.0044,sens='cote',desordre=.30,pointe=.18),
 hector=lambda C,co,g,t,f:peignee(C,co,g,t,n=1250,m=5,front=f,L=(.026,.046),leve=(.003,.009),boucle=.0024,onde=.048,larg=.0044,sens='avant',desordre=.30,pointe=.18),
 enee=lambda C,co,g,t,f:peignee(C,co,g,t,n=1250,m=5,front=f,L=(.024,.040),leve=(.002,.006),boucle=.0018,onde=.050,larg=.0046,sens='avant',desordre=.24,pointe=.18))
# la naissance des cheveux, le long du front et des tempes : hauteur des premières mèches, relevées ou non
LISIERE_H=dict(achille=dict(nb=(50,26,0),volume=.014,releve=True),agamemnon=dict(volume=.006,releve=True),ulysse=dict(nb=(54,26,0),volume=.014,releve=True),menelas=dict(nb=(54,26,0),volume=.014,releve=True),patrocle=dict(nb=(50,26,0),volume=.014,releve=True),paris=dict(nb=(50,26,0),volume=.014,releve=True),ajax=dict(nb=(70,40,0),volume=.008,releve=True),diomede=dict(nb=(60,30,0),volume=.012,releve=True),hector=dict(nb=(50,0,0),volume=.008,releve=True),enee=dict(nb=(),duvet=60))
