# Les chevelures des femmes : de fines cartes de cheveux, peignées sur le crâne, qui tombent ensuite sous leur poids
# et se posent sur la nuque, les épaules et la robe. Chaque carte porte une dizaine de fils dessinés par la carte graphique (figures.js).
# Repères d'un sommet : uv.x = (numéro de la carte + travers) / 64, uv.y = racine → pointe, aTete.y = lumière (le dessous est sombre), aTete.w = sorte de carte
# aVie = souplesse, hasard, longueur libre (127 = 60 cm), 7
import numpy as np
from scipy.spatial import cKDTree
norme=lambda a:a/(np.linalg.norm(a,axis=-1,keepdims=True)+1e-9)
def lis(u,a,b):t=np.clip((u-a)/(b-a),0,1);return t*t*(3-2*t)
def sag(phi):phi=np.radians(phi);return np.stack([0*phi,np.sin(phi),np.cos(phi)],-1)
class Crane:
    """rayon du crâne dans chaque direction, mesuré sur la tête, sans chignon ni queue"""
    def __init__(s,p,F,c=(0,1.688,-.030)):
        s.c=np.array(c);q=p[np.unique(F)]-s.c;r=np.linalg.norm(q,axis=1);s.a=np.array([.0735,.1020,.0965]);n=np.linalg.norm(q/s.a,axis=1);ok=(n<1.22)&(q[:,1]>-.13);s.q=q[ok]/r[ok][:,None];s.r=r[ok];s.t=cKDTree(s.q)
    def rayon(s,d):
        d=norme(d);di,i=s.t.query(d,k=8);g=np.exp(-(di/.09)**2);r=(s.r[i]*g).sum(-1)/np.maximum(g.sum(-1),1e-9);el=1/np.linalg.norm(d/s.a,axis=-1);return np.where(di[...,0]<.25,np.maximum(r,el*.985),el)
class Corps:
    """la peau, la robe et la tête fondues en un seul volume lisse : rien ne passe au travers, et rien ne s'accroche dans les plis"""
    def __init__(s,lots,n=160000,graine=0,pas=.005):
        from scipy.ndimage import binary_fill_holes,binary_closing,gaussian_filter,distance_transform_edt as edt
        g=np.random.default_rng(graine);s.o=np.array([-.34,.84,-.34]);s.h=pas;s.n=(np.array([.68,.98,.64])/pas).astype(int);V=np.zeros(s.n,bool)
        for v,nn,f in lots:
            a=np.linalg.norm(np.cross(v[f[:,1]]-v[f[:,0]],v[f[:,2]]-v[f[:,0]]),axis=1);ok=(v[f][:,:,1].min(1)>.80)&(abs(v[f][:,:,0]).max(1)<.36);a=a*ok;k=g.choice(len(f),n,p=a/a.sum());u=g.random((n,2));m=u.sum(1)>1;u[m]=1-u[m];b=np.c_[1-u.sum(1),u];q=(v[f[k]]*b[:,:,None]).sum(1);i=np.floor((q-s.o)/pas).astype(int);i=i[((i>=0)&(i<s.n)).all(1)];V[tuple(i.T)]=True
        V=binary_closing(V,iterations=4)
        for y in range(s.n[1]):V[:,y]=binary_fill_holes(V[:,y])
        for z in range(s.n[2]):V[:,:,z]|=binary_fill_holes(V[:,:,z])
        D=(edt(~V)-edt(V))*pas;s.D=gaussian_filter(D,1.6);s.G=np.stack(np.gradient(s.D,pas),-1)
    def proche(s,X):
        sh=X.shape[:-1];q=((X-s.o)/s.h-.5).reshape(-1,3);q=np.clip(q,0,s.n-1.001);i=np.floor(q).astype(int);f=q-i;i=np.minimum(i,s.n-2);d=0;n=0
        for a in range(2):
            for b in range(2):
                for c in range(2):w=(f[:,0] if a else 1-f[:,0])*(f[:,1] if b else 1-f[:,1])*(f[:,2] if c else 1-f[:,2]);k=(i[:,0]+a,i[:,1]+b,i[:,2]+c);d=d+w*s.D[k];n=n+w[:,None]*s.G[k]
        return d.reshape(sh),d.reshape(sh),norme(n).reshape(sh+(3,))
    def pousse(s,X,marge):
        # la robe a des plis que le volume lisse ne connaît pas ; et rien ne va se poser sur les bras, qui bougent
        _,e,n=s.proche(X);X=X+n*np.clip(marge+.010*lis(-X[...,1],-1.50,-1.44)-e,0,.05)[...,None];b=.112+.13*lis(X[...,1],1.48,1.58);x=abs(X[...,0]);X[...,0]=np.sign(X[...,0])*np.minimum(x,b+(x-b)*.12);return X
def slerp(a,b,t):
    a=norme(a)[:,None];b=norme(b)[:,None];w=np.arccos(np.clip((a*b).sum(-1,keepdims=True),-.9999,.9999));t=t[None,:,None];return (np.sin((1-t)*w)*a+np.sin(t*w)*b)/np.maximum(np.sin(w),1e-4)
def bez(d0,d1,d2,t):return norme(slerp(d0,d1,t)*(1-t)[None,:,None]+slerp(d1,d2,t)*t[None,:,None])
def rang(P):return np.concatenate([np.zeros((len(P),1)),np.cumsum(np.linalg.norm(np.diff(P,axis=1),axis=-1),axis=1)],1)
def echantillonner(P,n):
    """la même mèche avec n points, également espacés, sur une courbe lisse : aucun angle"""
    from scipy.interpolate import PchipInterpolator,CubicSpline
    l=rang(P);o=np.empty((len(P),n,3))
    for i in range(len(P)):u=np.linspace(0,l[i,-1],n);o[i]=CubicSpline(l[i],P[i],bc_type='natural')(u)
    return o
def tomber(P0,V0,L,n,corps,marge,raide=.25,pas=170,crane=None):
    """de chaque point P0, une mèche de longueur L part dans la direction V0 puis tombe, sans entrer dans le corps"""
    S=len(P0);l=(L/(n-1))[:,None];k=np.arange(n)/(n-1);d=norme(V0[:,None]*(1-k[None,:,None])**2+np.array([0,-1.,0])*.9);X=P0[:,None]+np.concatenate([np.zeros((S,1,3)),np.cumsum(norme(d[:,1:])*l[:,:,None],1)],1);Y=X.copy();g=np.array([0,-.0011,0])
    for t in range(pas):
        v=(X-Y)*.90;Y=X.copy();X=X+v+g;X[:,0]=P0
        # la racine garde la direction du peigne sur un ou deux chaînons
        X[:,1]=X[:,1]*(1-raide)+(P0+norme(V0)*l)*raide
        for it in range(2):
            for i in range(1,n):
                e=X[:,i]-X[:,i-1];X[:,i]=X[:,i-1]+norme(e)*l
            # une mèche ne se plie pas en épingle
            m=(X[:,:-2]+X[:,2:])/2;X[:,1:-1]+=(m-X[:,1:-1])*.12
            Z=corps.pousse(X,marge);Y=Y+(Z-X)*.9;X=Z
            if crane is not None:
                q=X-crane.c;r=np.linalg.norm(q,axis=-1);R=crane.rayon(q)+marge;b=(r<R)&(q[...,1]>-.10);X=np.where(b[...,None],crane.c+q*(R/np.maximum(r,1e-6))[...,None],X)
            c=np.sign(P0[:,0])[:,None];g_=(X[...,2]>-.02)&(X[...,1]<1.60);X[...,0]=np.where(g_,c*np.maximum(c*X[...,0],.050),X[...,0]);X[:,0]=P0
    return X
def cadre(P,O):
    T=norme(np.gradient(P,axis=1));O=norme(O-(O*T).sum(-1,keepdims=True)*T);return T,O,np.cross(T,O)
def adoucir(P,n,fixe=True):
    for _ in range(n):P[:,1:-1]=(P[:,:-2]+2*P[:,1:-1]+P[:,2:])/4
    return P
def plis(P):
    """l'angle le plus vif de chaque mèche, sur deux chaînons"""
    d=norme(P[:,2:]-P[:,:-2]);return np.arccos(np.clip((d[:,2:]*d[:,:-2]).sum(-1),-1,1)).max(1)
def decasser(P,seuil=.80):
    """là où le corps a repoussé la mèche, elle peut faire un coude : on l'assouplit à cet endroit seulement"""
    for _ in range(14):
        d=norme(P[:,2:]-P[:,:-2]);a=np.zeros(P.shape[:2]);a[:,2:-2]=np.arccos(np.clip((d[:,2:]*d[:,:-2]).sum(-1),-1,1));w=np.clip((a-seuil*.7)/(seuil*.3),0,1);w=np.maximum(w,np.maximum(np.pad(w[:,1:],((0,0),(0,1))),np.pad(w[:,:-1],((0,0),(1,0)))));w=np.maximum(w,np.maximum(np.pad(w[:,1:],((0,0),(0,1))),np.pad(w[:,:-1],((0,0),(1,0)))))
        w[:,0]=w[:,-1]=0;q=P.copy();q[:,1:-1]=(P[:,:-2]+2*P[:,1:-1]+P[:,2:])/4;P=P+(q-P)*w[...,None]
    return P
class Tas:
    """les cartes de toutes les mèches, avec leurs trois finesses"""
    def __init__(s,graine,bombe=.55):s.L=[];s.g=np.random.default_rng(graine);s.b=bombe # bombe : l'arrondi de chaque mèche sous la lumière
    def poser(s,P,O,larg,sorte,libre,pointe=.45,racine=.75):
        """P : (S, n, 3) points, O : dehors, larg : (S,), sorte 0 fond 1 mèche 2 fils fous, libre : rang du premier point qui bouge"""
        pl=plis(P) if P.shape[1]>6 else np.zeros(len(P)) # une mèche repliée sur elle-même se voit comme un fil de fer : on l'assouplit, et si elle reste pliée on s'en passe
        if (pl>1.5).any():P=P.copy();P[pl>1.5]=decasser(P[pl>1.5],1.1);pl=plis(P)
        for i in np.where(pl<1.75)[0]:s.L.append((P[i],O[i],float(larg[i]),sorte,int(libre[i]) if np.ndim(libre) else libre,pointe,racine,s.g.integers(0,64),s.g.uniform(-1,1)))
    def mailler(s,lod):
        """lod 0 : tout ; 1 : une carte sur trois, plus large, moitié moins de points ; 2 : une sur huit"""
        V=[];N=[];U=[];F=[];A=[];VI=[];n0=0;q=[s.L,[c for c in s.L if c[3]<2][::3],[c for c in s.L if c[3]<2][::7]][lod];el=(1,1.85,3.0)[lod]
        for P,O,w,so,li,pt,ra,nu,ph in q:
            l=rang(P[None])[0]
            m_={0:20,2:22}.get(so,99) # le fond caché et les fils fous se contentent de moins de points
            if lod or len(P)>m_:
                n=max(5,len(P)//(2,4)[lod-1]) if lod else m_;u=np.linspace(0,l[-1],n);yl=l[min(li,len(l)-1)];P=np.stack([np.interp(u,l,P[:,k]) for k in range(3)],-1);O=norme(np.stack([np.interp(u,l,O[:,k]) for k in range(3)],-1));l=u
            else:yl=l[min(li,len(l)-1)]
            n=len(P);v=l/l[-1];T,O_,La=(x[0] for x in cadre(P[None],O[None]));la=w*el*np.minimum(1,ra+(1-ra)*v/.15)*(1-(1-pt)*np.clip((v-.55)/.45,0,1)**1.5);ll=np.maximum(l-yl,0)
            for e in(-1,1):V.append(P+La*(la*e*.5)[:,None]);N.append(norme(O_+La*e*s.b));U.append(np.c_[np.full(n,(nu+.5+.48*e)/64),v]);dv=(P[ll>0][:,2].max(initial=-9)>-.01);VI.append(np.c_[lis(ll,0,.16)*127,np.full(n,(1 if dv else -1)*max(4,abs(ph)*127)),np.clip(ll/.60,0,1)*127,np.full(n,7)]);A.append(np.full(n,so))
            i=np.arange(n-1);a=n0+i;b=a+n;F.append(np.r_[np.c_[a,a+1,b],np.c_[b,a+1,b+1]]);n0+=2*n
        V,N,U,F,A,VI=(np.concatenate(x) for x in(V,N,U,F,A,VI));c=np.cross(V[F[:,1]]-V[F[:,0]],V[F[:,2]]-V[F[:,0]]);e=(c*N[F].sum(1)).sum(1)<0;F[e]=F[e][:,[0,2,1]]
        # ce qui est sous d'autres cheveux reçoit moins de ciel
        t=cKDTree(V);ray=.022;nb=np.zeros(len(V));d,i=t.query(V,k=40,distance_upper_bound=ray);ok=i<len(V);h=((V[np.where(ok,i,0)]-V[:,None])*N[:,None]).sum(-1);dessus=(ok&(h>.0035)).sum(1)/np.maximum(ok.sum(1),8);ao=np.clip(1.06-1.15*dessus,.34,1)
        return dict(v=V,n=N,uv=U,f=F,ao=ao,so=A,vie=VI)
def onduler(P,O,amp,onde,ph,debut=.05,relief=.8,irr=None):
    """amp : (S, n) amplitude ; onde : longueur d'une boucle ; les voisines ondulent presque ensemble"""
    l=rang(P);T,O,La=cadre(P,O);k=2*np.pi/np.asarray(onde).reshape(-1,1);a=amp*lis(l,debut,debut+.10);w=k*l+ph[:,None];return P+La*(a*np.sin(w))[...,None]+O*(a*relief*(np.cos(w)+.25))[...,None]
# ---------------------------------------------------------------- les coupes
def longue(C,corps,g,tas,nb=(64,62,56),longueur=(.44,.58),front=29,devant=.30,ep=(.004,.009,.015),onde=.13,boucle=(.0045,.010),volume=0.,fous=26,avance=.0,joue=.30,leve=.006,relief=.35,larg=(.030,.022,.018),points=0,derriere=0.):
    """raie au milieu ; les premières mèches encadrent le visage et passent devant l'épaule, les autres tombent dans le dos"""
    n0,n1=11,15
    for c,(n,e) in enumerate(list(zip(nb,ep))+[(fous,ep[-1]+.007)]):
        if n<2:continue
        fou=c==len(nb);n=n//2;b=(np.arange(n)+.5+g.uniform(-.3,.3,n))/n;s=np.ones(n);a=1-abs(b);f0=front+a**.85*112;d0=sag(f0)+np.c_[s*(.016+.004*c)*(1-a*.7),0*a,0*a]
        k=lis(a,0,.95);dv_=joue*(1-lis(a,.04,.42));d1=np.c_[s*(.99-.90*k**1.3),.34-.16*k+.06*(dv_>0)*dv_/max(joue,1e-3)+g.normal(0,.03,n),.46+avance+dv_-1.34*k**.85+g.normal(0,.03,n)];d2=np.c_[s*(.97-.85*k**1.6),-.50+g.normal(0,.04,n)-.10*k,.10+avance+.55*dv_-1.0*np.minimum(1,k*1.5)**.9+g.normal(0,.03,n)]
        t=np.linspace(0,1,n0);d=bez(d0,d1,d2,t)
        if derriere: # les mèches du devant longent la racine des cheveux sur la tempe, puis passent au-dessus de l'oreille et derrière elle
            w=(derriere*(1-lis(a,.44,.70)))[:,None,None];q=np.clip(a/.5,0,1);j=lambda e:g.normal(0,e,n);c1=np.c_[s*(1.12-.16*q),.33+.48*q+j(.03),1.20-.94*q+j(.03)];c2=np.c_[s*(1.30-.12*q),-.02+.16*q+j(.04),.02-.52*q+j(.03)];c3=np.c_[s*(.78-.12*q),-.44+.04*q+j(.05),-.46-.22*q+j(.03)];T_=t[None,:,None];e_=norme((1-T_)**3*d0[:,None]+3*(1-T_)**2*T_*c1[:,None]+3*(1-T_)*T_**2*c2[:,None]+T_**3*c3[:,None]);d=norme(d*(1-w)+e_*w)
        ee=np.maximum(e*(.25+.75*lis(t,0.,.16)),.0022)+volume*lis(t,.08,.75)[None]*(.5+.5*c/len(nb))+(leve*lis(t,0,.14)*(1-.45*lis(t,.5,1.)))[None]*(.55+.45*c/len(nb))+.004*np.sin(np.pi*t)[None];P=C.c+d*(C.rayon(d)+ee)[...,None]
        L=g.uniform(*longueur,n)*np.where(a<devant,.86,1.);V0=P[:,-1]-P[:,-3];V0=norme(V0)+np.c_[0*a,0*a,np.where(a<devant,.35,-.15)];X=tomber(P[:,-1],V0,L,n1,corps,(.006+e*.75+volume*.35)*np.ones((n,1)),crane=C)
        P=adoucir(np.concatenate([P,X[:,1:]],1),2);O=P-C.c;O[:,:n0]=norme(O[:,:n0]);_,_,nn=corps.proche(P[:,n0:]);ax=P[:,n0:]-np.array([0,0,-.035]);ax[...,1]=0;O[:,n0:]=norme(nn*.5+norme(ax)*.8);O=adoucir(O,4);li=n0-3
        if points:
            P=adoucir(P,3);m=points;l=rang(P);li=np.array([np.searchsorted(np.linspace(0,l[i,-1],m),l[i,n0-3]) for i in range(n)]);o_=np.stack([np.stack([np.interp(np.linspace(0,l[i,-1],m),l[i],O[i,:,k]) for k in range(3)],-1) for i in range(n)]);P=echantillonner(P,m);O=norme(o_)
        gr=np.round(b*9);ph=gr*1.3+b*5+g.normal(0,.35,n)+c*2.1;A=(boucle[0]+(boucle[1]-boucle[0])*lis(rang(P),.12,.40))*(1.25 if fou else 1.)*g.uniform(.75,1.2,n)[:,None];P=onduler(P,O,A,onde*g.uniform(.88,1.14,n),ph,relief=relief)
        bas=P[...,1]<1.66;P=np.where(bas[...,None],corps.pousse(corps.pousse(P,.009+e*.55),.009+e*.55),P);P=decasser(P) if points else adoucir(P,1);casse=plis(P)>1.05 if points else np.zeros(n,bool);y=P[:,P.shape[1]//2:,1];haut=((y-np.minimum.accumulate(y,1)).max(1)>.04)|casse;P,O=P[~haut],O[~haut];li=li[~haut] if np.ndim(li) else li;r_=[-1,1,1];P,O=np.concatenate([P,P*r_]),np.concatenate([O,O*r_]);li=np.r_[li,li] if np.ndim(li) else li;n=len(P);tas.poser(P,O,(.0034 if fou else larg[c])*g.uniform(.80,1.25,n),2 if fou else min(c,1),li)
def encadrer(C,corps,g,tas,n=7,long=(.16,.30),rayon=.007,onde=.075,larg=.0075,haut=(.20,.62),z0=.62,brins=3):
    """quelques mèches échappées de chaque côté, qui partent de la raie, longent la tempe et la joue"""
    for sg in(-1,1):
        for q in range(n):
            u=(q+g.uniform(.1,.9))/n;d=norme(np.array([[sg*(.52+.42*u),.62-.34*u,z0-.34*u+g.normal(0,.03)]]));P0=C.c+d*(C.rayon(d)+.007)[:,None];L=g.uniform(*long,brins);V=norme(np.repeat(d,brins,0)*[1.1,.2,.6]+[0,-.45,.05]+g.normal(0,.10,(brins,3)));X=tomber(np.repeat(P0,brins,0)+g.normal(0,.0042,(brins,3)),V,L,18,corps,.007*np.ones((brins,1)),crane=C);x=X[...,0]*sg;vis=(X[...,2]>.0)&(X[...,1]<1.72);X[...,0]=np.where(vis,sg*np.maximum(x,.0585),X[...,0]);X=adoucir(X,2);O=norme(X-[0,0,-.03]-np.array([0,1,0])*X[...,1:2]);X=onduler(echantillonner(X,32),echantillonner(O,32),np.full((brins,32),rayon)*g.uniform(.7,1.25,(brins,1)),onde*g.uniform(.85,1.2)*g.uniform(.97,1.03,brins),g.uniform(0,6.28)+g.normal(0,.34,brins),.0,1.);tas.poser(X,echantillonner(O,32),larg*g.uniform(.7,1.3,brins),1,np.full(brins,2),pointe=.25,racine=.5)
def anglaises(C,corps,g,tas,n=400,front=1.733,sortie=(.018,.045),chute=(.045,.095),rayon=(.0055,.0095),pas_=.021,larg=.0085,m=21):
    """de vraies boucles en ressort : chaque mèche sort du crâne, monte un peu, puis retombe en tournant sur elle-même"""
    i=np.arange(1500)+.5;y=1-2*i/1500;r=np.sqrt(1-y*y);th=np.pi*(1+5**.5)*i;d=np.c_[r*np.cos(th),y,r*np.sin(th)];P=C.c+d*C.rayon(d)[:,None];x=abs(P[:,0]);h=np.where(P[:,2]>-.01,front-(x/.075)**2.2*.050,np.where(P[:,2]>-.055,1.655,1.585));ok=P[:,1]>h;d=d[ok];P=P[ok];k=g.permutation(len(P))[:n];d=d[k];P=P[k]
    # d'autres boucles naissent à la tempe et retombent devant l'oreille : elle ne se devine qu'à peine
    e=46;u=g.random(e);sg=np.where(np.arange(e)%2,1.,-1.);de_=norme(np.c_[sg,.30-.16*g.random(e)+.10*u,.34-.86*u]);d=np.r_[d,de_];P=np.r_[P,C.c+de_*C.rayon(de_)[:,None]];S=len(P);tp=np.arange(S)>=S-e;t=np.linspace(0,1,m)[None,:]
    bo=norme(d+np.c_[g.normal(0,.30,S),g.uniform(-.05,.45,S),g.normal(0,.30,S)]);av=np.clip(d[:,2],0,1)*(d[:,1]>0);H=g.uniform(*sortie,S)*(1-.25*av);H=np.where(tp,g.uniform(.020,.034,S),H);ch=g.uniform(*chute,S)*(1+.35*np.clip(-d[:,1]+.2,0,1));to=norme(d*[1,0,1]+[0,0,.02]);X=P[:,None]+bo[:,None]*(H[:,None]*np.sin(np.minimum(t*1.5,1)*np.pi/2))[...,None]+to[:,None]*(.026*t**1.3)[...,None]-np.array([0,1.,0])*(ch[:,None]*t**1.8)[...,None]
    q=X-C.c;r_=np.linalg.norm(q,axis=-1);R=C.rayon(q)+.007+.012*t;X=np.where(((r_<R)&(q[...,1]>-.1))[...,None],C.c+q*(R/np.maximum(r_,1e-6))[...,None],X)
    # le visage reste dégagé : rien plus bas que le haut du front au milieu, et les tempes bordées
    f=(X[...,2]>.015)&(abs(X[...,0])<.052);X[...,1]=np.where(f,np.maximum(X[...,1],front-.004-.018*(abs(X[...,0])/.052)**2),X[...,1]);f=(X[...,2]>-.005)&(X[...,1]<1.72);X[...,0]=np.where(f,np.sign(d[:,:1]+1e-6)*np.maximum(abs(X[...,0]),.066),X[...,0]);f=tp[:,None]&(X[...,1]<1.700)&(X[...,2]>-.060);X[...,0]=np.where(f,np.sign(d[:,:1]+1e-6)*np.maximum(abs(X[...,0]),.087),X[...,0]);X=adoucir(X,2);X=echantillonner(X,m)
    T,A,Bn=cadre(X,np.repeat(d[:,None],m,1));l=rang(X);R_=g.uniform(*rayon,S)[:,None]*lis(l,0,.022)*(1-.35*lis(t,.8,1));an=g.uniform(0,6.28,S)[:,None]+np.where(g.random(S)<.5,1,-1)[:,None]*l/l[:,-1:]*2*np.pi*g.uniform(2.3,3.1,S)[:,None];O=np.cos(an)[...,None]*A+np.sin(an)[...,None]*Bn;X=X+O*R_[...,None]
    for c in range(S):
        L_=(X[c],O[c],float(larg*g.uniform(.75,1.35)),1,10,.55,.6,g.integers(0,64),g.uniform(-1,1));tas.L.append(L_)
    b=(np.arange(90)+.5)/90*2-1;s=np.sign(b);a=1-abs(b);d0=sag(33+a**.9*116)+np.c_[s*.02,0*a,0*a];d1=np.c_[s*(.95-.85*a),.36-.1*a,.52-1.4*a**.85];d2=np.c_[s*(.95-.80*a**1.4),-.30-.25*a,-.02-.90*np.minimum(1,a*1.5)];d=bez(d0,d1,d2,np.linspace(0,1,10));P=C.c+d*(C.rayon(d)+.006)[...,None];P=onduler(P,d,np.full(P.shape[:2],.004),np.full(90,.04),b*9);tas.poser(P,d,np.full(90,.030),0,np.full(90,9),pointe=.8)
def courte(C,corps,g,tas,n=560,front=1.748,rayon=(.024,.050),boucle=.0062,onde=.040,larg=.0155,bas=1.56):
    """une couronne de boucles serrées : chaque mèche sort du crâne, monte, puis retombe"""
    i=np.arange(900)+.5;y=1-2*i/900;r=np.sqrt(1-y*y);th=np.pi*(1+5**.5)*i;d=np.c_[r*np.cos(th),y,r*np.sin(th)];P=C.c+d*C.rayon(d)[:,None];ligne=front-1.1*np.clip(P[:,2]+.0,0,.1)*0-.0;x=abs(P[:,0]);h=np.where(P[:,2]>-.01,ligne-(x/.075)**2*.062,np.where(P[:,2]>-.055,1.672,1.600));ok=P[:,1]>h;d=d[ok];P=P[ok];k=g.permutation(len(P))[:n];d=d[k];P=P[k];S=len(P)
    m=14;t=np.linspace(0,1,m)[None,:,None];H=g.uniform(*rayon,S)[:,None,None];bo=norme(d+np.c_[g.normal(0,.35,S),g.uniform(-.1,.5,S),g.normal(0,.35,S)+.0]);to=norme(d*[1,0,1]+[0,0,.02]);ch=g.uniform(.05,.095,S)[:,None,None];X=P[:,None]+bo[:,None]*H*np.sin(np.minimum(t*1.6,1)*np.pi/2)+to[:,None]*.028*t**1.4-np.array([0,1.,0])*ch*t**2
    q=X-C.c;r_=np.linalg.norm(q,axis=-1);R=C.rayon(q)+.006+.016*t[...,0];X=np.where(((r_<R)&(q[...,1]>-.1))[...,None],C.c+q*(R/r_)[...,None],X)
    # rien devant les yeux
    v=(X[...,2]>.02)&(X[...,1]<front+.004);X[...,1]=np.where(v,X[...,1]+(front+.004-X[...,1])*.8,X[...,1]);v=(X[...,2]>.0)&(abs(X[...,0])<.078)&(X[...,1]<1.72);X[...,0]=np.where(v,np.sign(X[...,0]+1e-6)*.080,X[...,0])
    O=norme(X-C.c-[0,-.02,0]);X=adoucir(X,1);X=onduler(echantillonner(X,24),echantillonner(O,24),np.full((S,24),boucle)*g.uniform(.8,1.25,S)[:,None],onde*g.uniform(.85,1.2,S),g.uniform(0,6.28,S),0.,1.);X=corps.pousse(X,.006);tas.poser(X,echantillonner(O,24),larg*g.uniform(.8,1.3,S),1,np.full(S,12),pointe=.6,racine=.6)
    # le fond, peigné court sur le crâne
    b=(np.arange(70)+.5)/70*2-1;s=np.sign(b);a=1-abs(b);d0=sag(40+a**.9*110)+np.c_[s*.02,0*a,0*a];d1=np.c_[s*(.95-.85*a),.35-.1*a,.42-1.3*a**.85];d2=np.c_[s*(.95-.80*a**1.4),-.30-.25*a,-.06-.85*np.minimum(1,a*1.5)];d=bez(d0,d1,d2,np.linspace(0,1,10));P=C.c+d*(C.rayon(d)+.007)[...,None];P=onduler(P,d,np.full(P.shape[:2],.004),np.full(70,.04),b*9);tas.poser(P,d,np.full(70,.032),0,np.full(70,9),pointe=.8)
def relevee(C,corps,g,tas,nb=(66,66,54),front=24,hauteur=.16,boucles=7,long=(.13,.26),ep=(.005,.012,.019),fous=26,volume=.012,onde=.085,amp=.0055):
    """cheveux relevés : tout remonte vers un chignon bouclé, des mèches s'échappent aux tempes et sur la nuque"""
    B=norme(np.array([0,hauteur+.10,-1.]));cb=C.c+B*(C.rayon(B[None])[0]+.024)
    for c,(n,e) in enumerate(list(zip(nb,ep))+[(fous,ep[-1]+.006)]):
        fou=c==len(nb);n=n//2;b=(np.arange(n)+.5+g.uniform(-.3,.3,n))/n;s=np.ones(n);a=1-abs(b);k=a;d0=sag(front+a**.9*100)+np.c_[s*(.016+.03*c*0)*(1-a*.8),0*a,0*a];d1=np.c_[s*(1.0-.90*k**1.2),-.02+.62*k+g.normal(0,.03,n),.70-1.28*k**.75+g.normal(0,.03,n)];e2=np.c_[s*.13*(1-k),.06*(2*k-1),0*a];d=bez(d0,d1,B+e2,np.linspace(0,1,14));t=np.linspace(0,1,14);P=C.c+d*(C.rayon(d)+e*(.3+.7*lis(t,0,.16))+(.006+volume*(.6+.4*c/len(nb))+.006*k[:,None])*np.sin(np.pi*t)**.7+.014*t)[...,None];P,d=echantillonner(P,22),norme(echantillonner(d,22));P=onduler(P,d,np.full(P.shape[:2],amp)*g.uniform(.7,1.25,n)[:,None],onde*g.uniform(.9,1.1,n),b*9+g.normal(0,.4,n)+c*1.7,.02);P=adoucir(P,3) if fou else P;P,d=np.concatenate([P,P*[-1,1,1]]),np.concatenate([d,d*[-1,1,1]]);n*=2;tas.poser(P,d,(.0034 if fou else (.027,.019,.014)[c])*g.uniform(.85,1.15,n),2 if fou else min(c,1),np.full(n,21),pointe=.8,racine=.4)
    n=34;b=(np.arange(n)+.5)/n*2-1;s=np.sign(b);d0=norme(np.c_[b*1.0,-.60+.62*abs(b)**2,-.72+.95*abs(b)**1.5]);d=bez(d0,(d0+B)*.5+np.c_[b*.15,0*b-.05,0*b],B+np.c_[b*.12,0*b-.10,0*b],np.linspace(0,1,10));t=np.linspace(0,1,10);P=C.c+d*(C.rayon(d)+.004+.016*t)[...,None];tas.poser(P,d,np.full(n,.027),0,np.full(n,9),pointe=.8)
    # le chignon : des boucles enroulées les unes dans les autres
    U=norme(np.cross(B,[1,0,0]));W=np.array([1.,0,0]);n=46;m=16;t=np.linspace(0,1,m);a0=g.uniform(0,6.28,n);R=g.uniform(.022,.050,n);H=g.uniform(-.006,.030,n);an=a0[:,None]+t[None]*g.uniform(2.4,4.2,n)[:,None]*np.where(g.random(n)<.5,1,-1)[:,None];rr=R[:,None]*(.55+.45*np.sin(np.pi*(.10+.85*t)))[None];P=cb+(np.cos(an)*rr)[...,None]*W+(np.sin(an)*rr)[...,None]*U+((H*(1-(R/.055)**2*.6))[:,None]+.010*np.sin(t*9+a0[:,None]))[...,None]*B;O=norme(P-cb+B*.012);tas.poser(P,O,g.uniform(.011,.019,n),1,np.full(n,15),pointe=.6)
    # les mèches échappées
    for q in range(boucles):
        sg=1 if q%2 else -1;z=q//2;d=norme(np.array([[sg*(.80+.06*z),.40-.20*z,.50-.42*z]]));P0=C.c+d*(C.rayon(d)+.008)[:,None];L=g.uniform(*long,2);X=tomber(np.repeat(P0,2,0)+g.normal(0,.003,(2,3)),np.repeat(d,2,0)*.7+[0,-.3,.1],L,18,corps,.010*np.ones((2,1)),crane=C);O=norme(X-[0,0,-.03]-np.array([0,1,0])*X[...,1:2]);X=onduler(echantillonner(X,36),echantillonner(O,36),np.full((2,36),.0060),np.full(2,.075),g.uniform(0,6,2),.0,1.);tas.poser(X,echantillonner(O,36),np.full(2,.019),1,np.full(2,1),pointe=.5)
def lisiere(C,corps,g,tas,ligne,volume=.018,nb=(84,64,40),duvet=64,releve=False):
    """la naissance des cheveux : de fines mèches plantées le long du front et des tempes, qui montent, puis partent sur le côté se mêler aux autres ; et un duvet court devant elles"""
    def planter(x,dy):
        P=np.c_[x,ligne(abs(x))+dy,np.full(len(x),.07)]
        for _ in range(25):
            d=norme(P-C.c);q=C.c+d*C.rayon(d)[:,None];P=np.c_[P[:,:2],q[:,2]]
        return norme(P-C.c)
    for c,n in enumerate(nb):
        n=n//2;u=(np.arange(n)+g.uniform(.1,.9,n))/n;s=np.ones(n);x=.0015+.0660*u**.92;d0=planter(x,.0006+.0042*c+g.normal(0,.0013,n));j=lambda e:g.normal(0,e,n)
        if releve:d1=np.c_[s*(.30+.62*u),.90-.42*u+j(.03),.34-.46*u+j(.03)];d2=np.c_[s*(.36+.34*u),.84-.44*u+j(.04),-.42-.22*u]
        else:d1=np.c_[s*(.40+.57*u),.80-.46*u+j(.03),.50-.52*u+j(.03)];d2=np.c_[s*(.93+.03*u),.16-.34*u+j(.05),.06-.40*u+j(.04)]
        t=np.linspace(0,1,8);d=bez(d0,d1,d2,t);h=(.0045+volume*.62)*g.uniform(.65,1.15,n)[:,None]*lis(t,0,.42)[None]*(1-.75*lis(t,.62,1.))[None];P=C.c+d*(C.rayon(d)+.0021+h+.0016*c*lis(t,0,.3)[None])[...,None];P=adoucir(P,1)
        P,d=np.concatenate([P,P*[-1,1,1]]),np.concatenate([d,d*[-1,1,1]]);P=P+g.normal(0,.0009,(2*n,1,3))*lis(t,.1,.5)[None,:,None];tas.poser(P,d,(.0066,.0084,.0105)[c]*g.uniform(.7,1.25,2*n),1.25,7,pointe=.5,racine=.55)
    n=duvet;x=g.uniform(-1,1,n);x=np.sign(x)*.0690*abs(x)**.8;s=np.sign(x);a=abs(x)/.069;d0=planter(x,-g.uniform(-.0016,.0030,n));d1=norme(d0+np.c_[s*(.10+.16*a),.26-.20*a+g.normal(0,.04,n),-.04-.16*a]*g.uniform(.5,1.,n)[:,None]);d2=norme(d1+np.c_[s*(.16+.05*a),.12-.20*a+g.normal(0,.06,n),-.06-.14*a]*g.uniform(.5,1.1,n)[:,None]);t=np.linspace(0,1,6);d=bez(d0,d1,d2,t);P=C.c+d*(C.rayon(d)+.0008+g.uniform(.001,.0055,n)[:,None]*t[None]**.8)[...,None];tas.poser(P,d,.0042*g.uniform(.6,1.4,n),1.35,5,pointe=.35,racine=.4)
def tresses(C,corps,g,tas,longueur=(.38,.52),n=(22,20)):
    """de longues tresses fines, des deux côtés d'une raie ; leurs trois brins sont croisés par la carte graphique (jeu/chevelure.js)"""
    t=Tas(11);longue(C,corps,g,t,points=40,front=31,longueur=longueur,onde=.34,boucle=(.0006,.0022),volume=.007,leve=.003,relief=.3,nb=(n[0],n[1],0),ep=(.0055,.0115,.016),larg=(.0090,.0090,.0090),joue=.30,fous=0)
    for c in t.L:tas.L.append(c[:3]+(1,)+c[4:])
    f=Tas(12);longue(C,corps,g,f,points=24,front=31,longueur=(.02,.05),onde=.30,boucle=(.0005,.001),volume=0.,leve=.0005,nb=(74,0,0),ep=(.0012,.0012,.0012),larg=(.026,.02,.02),joue=.30,fous=0)
    for c in f.L:tas.L.append(c[:3]+(0,)+c[4:])
LISIERE=dict(thetis=dict(volume=.024),idaia=dict(volume=.034),naiade=dict(volume=.009),charite=dict(volume=.030),baigneuse=dict(volume=.020),ondine=dict(volume=.024),oreade=dict(volume=.010,releve=True),dryade=dict(nb=(),duvet=70),
 galatee=dict(volume=.014),glauce=dict(volume=.009),cymodoce=dict(nb=(),duvet=54),doris=dict(volume=.030),thalie=dict(nb=(),duvet=90))
def avec(f,**k):
    def h(C,corps,g,tas):f(C,corps,g,tas);encadrer(C,corps,g,tas,**k)
    return h
COUPES=dict(
 thetis=avec(lambda *a:longue(*a,points=37,front=29,longueur=(.42,.56),onde=.108,boucle=(.0110,.0240),volume=.027,leve=.009,joue=.30,relief=.62,nb=(74,74,68),larg=(0.0258,0.0206,0.0163),fous=40,derriere=1.),n=2,long=(.18,.28),onde=.070,rayon=.013,larg=0.0022,brins=1,haut=(.20,.30)),
 idaia=avec(lambda *a:longue(*a,points=37,front=31,longueur=(.27,.40),onde=.098,boucle=(.008,.0135),volume=.034,leve=.010,relief=.80,nb=(56,60,60),larg=(0.0275,0.0215,0.0172),fous=52,avance=.05,joue=.32),n=5,long=(.16,.30),onde=.080,rayon=.0125,larg=0.0081,brins=5),
 naiade=avec(lambda *a:longue(*a,points=28,front=31,longueur=(.40,.52),onde=.30,boucle=(.0015,.004),volume=.006,leve=.004,joue=.34,ep=(.003,.006,.010),fous=44,larg=(0.0224,0.0155,0.0120),nb=(78,84,78)),n=4,long=(.22,.36),onde=.22,rayon=.004,larg=0.0037,brins=5),
 dryade=lambda *a:anglaises(*a),
 oreade=avec(lambda *a:relevee(*a,volume=.007,amp=.0065,hauteur=.10,front=29),n=5,long=(.15,.30),onde=.070,rayon=.0105,larg=0.0065,brins=5),
 charite=avec(lambda *a:longue(*a,points=35,front=31,longueur=(.34,.46),onde=.120,boucle=(.008,.0150),volume=.030,leve=.010,relief=.65,nb=(60,66,62),larg=(0.0267,0.0206,0.0163),joue=.31,fous=56),n=5,long=(.18,.32),onde=.100,rayon=.0120,larg=0.0078,brins=5),
 baigneuse=avec(lambda *a:longue(*a,points=32,front=31,longueur=(.38,.50),onde=.190,boucle=(.005,.0115),volume=.018,leve=.007,relief=.50,nb=(66,70,68),larg=(0.0249,0.0189,0.0146),joue=.31,fous=52),n=4,long=(.22,.36),onde=.150,rayon=.0085,larg=0.0069,brins=5),
 ondine=avec(lambda *a:longue(*a,points=33,front=31,longueur=(.38,.50),onde=.130,boucle=(.008,.0150),volume=.022,leve=.008,nb=(62,68,66),larg=(0.0258,0.0198,0.0155),joue=.30,fous=60),n=4,long=(.18,.34),onde=.105,rayon=.0105,larg=0.0077,brins=5),
 galatee=avec(lambda *a:longue(*a,points=34,front=31,longueur=(.44,.58),onde=.190,boucle=(.004,.0105),volume=.014,leve=.006,relief=.45,joue=.32,nb=(70,74,70),larg=(0.0240,0.0180,0.0140),fous=50),n=4,long=(.24,.40),onde=.16,rayon=.008,larg=0.0055,brins=5),
 glauce=avec(lambda *a:longue(*a,points=30,front=31,longueur=(.50,.64),onde=.34,boucle=(.0008,.0026),volume=.005,leve=.003,joue=.40,ep=(.003,.006,.010),fous=36,larg=(0.0224,0.0155,0.0120),nb=(78,84,78)),n=3,long=(.26,.40),onde=.26,rayon=.003,larg=0.0037,brins=5),
 cymodoce=lambda *a:tresses(*a),
 doris=avec(lambda *a:longue(*a,points=35,front=31,longueur=(.26,.38),onde=.112,boucle=(.009,.0165),volume=.032,leve=.010,relief=.75,nb=(58,64,62),larg=(0.0267,0.0206,0.0163),joue=.31,fous=54),n=5,long=(.16,.28),onde=.095,rayon=.0120,larg=0.0078,brins=5),
 thalie=lambda *a:anglaises(*a,n=430,chute=(.030,.070),sortie=(.022,.052),rayon=(.0060,.0105)))
DERNIER={}
def coiffer(nom,p,F,lots,graine=3,ligne=None):
    """p, F : la tête ; lots : [(sommets, normales, faces)] du corps, de la robe et de la tête → trois maillages"""
    g=np.random.default_rng(graine);C=Crane(p,F);tas=Tas(graine);K=Corps(lots);COUPES[nom](C,K,g,tas)
    if ligne is not None:lisiere(C,K,np.random.default_rng(graine+9),tas,ligne,**LISIERE[nom])
    DERNIER[nom]=(tas.L,C,K) # fils.py en tire les vraies mèches des scènes
    return [tas.mailler(l) for l in range(3)],C
