# coupes_h.py : les cheveux et les barbes des héros, mèche par mèche, peignés d'après leur portrait
import sys;sys.path.insert(0,'/home/user/game/troie/outils/personnages')
import numpy as np
from chevelures import *
def semer_crane(C,g,n,front,tempe=.060,bas=1.598):
    """des racines partout où poussent les cheveux : front, tempes, tour de l'oreille, nuque"""
    i=np.arange(2600)+.5;y=1-2*i/2600;r=np.sqrt(1-y*y);th=np.pi*(1+5**.5)*i;d=np.c_[r*np.cos(th),y,r*np.sin(th)];P=C.c+d*C.rayon(d)[:,None];x=abs(P[:,0]);z=P[:,2]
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
    f=(X[...,2]>.015)&(abs(X[...,0])<.058);lim=front-.012-.020*(abs(X[...,0])/.058)**2;X[...,1]=np.where(f,np.maximum(X[...,1],lim),X[...,1]);X=adoucir(X,2);O=norme(X-C.c);M=m;X,O=echantillonner(X,M),norme(echantillonner(O,M))
    if boucle>.0005:X=onduler(X,O,np.full((S,M),boucle)*g.uniform(.7,1.3,(S,1))*(.5+.5*haut)[:,None],onde*g.uniform(.8,1.2,S),g.uniform(0,6.28,S),0.,1.)
    q=X-C.c;r=np.linalg.norm(q,axis=-1);Rr=C.rayon(q)+.0022;X=np.where((r<Rr)[...,None],C.c+q*(Rr/np.maximum(r,1e-6))[...,None],X);tas.poser(X,O,larg*g.uniform(.7,1.3,S)*(.75+.25*haut),1,np.full(S,M-2),pointe=pointe,racine=.7)
    # le fond : des mèches larges couchées sur le crâne, pour que la peau ne se voie jamais entre les autres
    d=semer_crane(C,g,190,front+.006,tempe-.004);S=len(d);haut=lis(d[:,1],.25,.80);w=d-epi;w=norme(w-(w*d).sum(1,keepdims=True)*d);w=norme(w*(.35+.65*haut)[:,None]+bas_*(1-haut)[:,None]*.9);w=norme(w-(w*d).sum(1,keepdims=True)*d);R=C.rayon(d);s=np.linspace(0,1,7)[None]*(.022+.016*haut)[:,None];dd=norme(d[:,None]*np.cos(s/R[:,None])[...,None]+w[:,None]*np.sin(s/R[:,None])[...,None]);X=C.c+dd*(C.rayon(dd)+.0016)[...,None];tas.poser(X,dd,np.full(S,.024),0,np.full(S,6),pointe=.8,racine=.8)
def fond(C,g,tas,front,tempe,n=190,ep=.0018):
    """des mèches larges couchées sur le crâne : la peau ne se voit jamais entre les autres"""
    d=semer_crane(C,g,n,front+.006,tempe-.004);S=len(d);haut=lis(d[:,1],.25,.80);epi=norme(np.array([.10,.86,-.50]));w=d-epi;w=norme(w-(w*d).sum(1,keepdims=True)*d);w=norme(w*(.35+.65*haut)[:,None]+np.array([0,-1.,-.25])*(1-haut)[:,None]*.9);w=norme(w-(w*d).sum(1,keepdims=True)*d);R=C.rayon(d);s=np.linspace(0,1,7)[None]*(.022+.016*haut)[:,None];dd=norme(d[:,None]*np.cos(s/R[:,None])[...,None]+w[:,None]*np.sin(s/R[:,None])[...,None]);X=C.c+dd*(C.rayon(dd)+ep)[...,None];tas.poser(X,dd,np.full(S,.024),0,np.full(S,6),pointe=.8,racine=.8)
def rejetee(C,corps,g,tas,front,nb=(70,74,60),longueur=(.10,.19),onde=.085,boucle=(.004,.0105),volume=.012,leve=.014,larg=(.021,.016,.012),fous=34,tempe=.055,points=30,ouvre=.10):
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
COUPES_H=dict(
 achille=lambda C,co,g,t,f:rejetee(C,co,g,t,f),
 agamemnon=lambda C,co,g,t,f:rejetee(C,co,g,t,f,nb=(62,62,50),longueur=(.07,.135),boucle=(.002,.007),volume=.004,leve=.004,fous=24),
 ulysse=lambda C,co,g,t,f:peignee(C,co,g,t,n=480,front=f,L=(.060,.105),leve=(.010,.022),larg=.0135,m=14,**{**VAGUES,'sens':'arriere','desordre':.30,'onde':.055}),
 menelas=lambda C,co,g,t,f:peignee(C,co,g,t,n=540,front=f,L=(.045,.075),leve=(.012,.028),larg=.0115,m=13,**{**VAGUES,'onde':.036,'boucle':.0072}),
 patrocle=lambda C,co,g,t,f:peignee(C,co,g,t,n=540,front=f,L=(.055,.090),leve=(.013,.030),larg=.0120,m=14,**{**VAGUES,'boucle':.0082}),
 paris=lambda C,co,g,t,f:peignee(C,co,g,t,n=540,front=f,L=(.050,.088),leve=(.012,.028),larg=.0120,m=14,**{**VAGUES,'boucle':.0078}),
 ajax=lambda C,co,g,t,f:peignee(C,co,g,t,n=720,m=9,front=f,L=(.030,.050),leve=(.006,.015),boucle=.0026,onde=.045,larg=.0105,sens='arriere',desordre=.30,pointe=.25),
 diomede=lambda C,co,g,t,f:peignee(C,co,g,t,n=720,m=9,front=f,L=(.032,.056),leve=(.008,.018),boucle=.0032,onde=.048,larg=.0108,sens='cote',desordre=.38,pointe=.25),
 hector=lambda C,co,g,t,f:peignee(C,co,g,t,n=720,m=9,front=f,L=(.034,.058),leve=(.007,.018),boucle=.0034,onde=.048,larg=.0108,sens='avant',desordre=.34,pointe=.25),
 enee=lambda C,co,g,t,f:peignee(C,co,g,t,n=700,m=9,front=f,L=(.032,.052),leve=(.005,.014),boucle=.0030,onde=.050,larg=.0108,sens='avant',desordre=.30,pointe=.25))
