# cheveux, barbes, sourcils et cils, poil par poil ; repère du buste : x à gauche du personnage, y en haut, z devant
import numpy as np
from scipy.spatial import cKDTree
S01=lambda a,b,x:np.clip((x-a)/(b-a),0,1)**2*(3-2*np.clip((x-a)/(b-a),0,1))
nor=lambda v:v/np.maximum(np.linalg.norm(v,axis=-1,keepdims=True),1e-9)
class Tete:
    def __init__(s,v,n,tri,lev,ore,O,seed=1):
        s.v,s.n,s.tri=v,n,tri;s.lev,s.ore=lev,ore;s.k=cKDTree(v);s.r=np.random.default_rng(seed);s.O=O
        a,b,c=v[tri[:,0]],v[tri[:,1]],v[tri[:,2]];s.aire=np.linalg.norm(np.cross(b-a,c-a),axis=1)/2;s.ce=(a+b+c)/3
        M=lev>.5;s.ym=v[M][:,1].mean();s.zm=v[M][:,2].max();s.ye=O[1];s.xe=abs(O[0]);s.xb=abs(v[M][:,0]).max()
        q=(abs(v[:,0])<.05)&(v[:,2]>.8);men=q&(v[:,1]<s.ym-.12)&(v[:,1]>s.ym-.9);s.yc=v[men][v[men][:,2]>s.zm-.32][:,1].min()
        ha=v[abs(v[:,0])<.05];s.yt=ha[:,1].max();nz=v[(abs(v[:,0])<.12)&(v[:,1]>s.ym)&(v[:,1]<s.ye)];s.nez=nz[nz[:,2].argmax()]
    def az(s,p):return np.degrees(np.arctan2(abs(p[:,0]),p[:,2]-.42))
    def semer(s,masque,n):
        w=masque(s.ce)*s.aire;w=w/w.sum();i=s.r.choice(len(w),n,p=w);a=s.r.random((n,2));m=a.sum(1)>1;a[m]=1-a[m];t=s.tri[i];V,Nn=s.v,s.n;c=1-a.sum(1)
        return c[:,None]*V[t[:,0]]+a[:,:1]*V[t[:,1]]+a[:,1:]*V[t[:,2]],nor(c[:,None]*Nn[t[:,0]]+a[:,:1]*Nn[t[:,1]]+a[:,1:]*Nn[t[:,2]])
    def crane(s,front=.93,temple=.52,nuque=-.62,patte=-.05):
        X=[0,28,48,60,72,84,96,120,180];Y=[front,front-.02,front-.12,temple,patte+.12,patte,.22,-.25,nuque]
        def f(p):
            a=s.az(p);h=np.interp(a,X,Y);d=s.k.query(p)[1];return S01(-.03,.05,p[:,1]-s.ye-h)*(s.ore[d]<.03)
        return f
    def machoire(s,joue=0.,cou=.30,mous=True):
        def f(p):
            a=s.az(p);d=s.k.query(p)[1];ym=s.ym;hl=np.interp(a,[0,14,24,34,50,66,80,92],[ym+.20 if mous else ym-.1,ym+.19 if mous else ym-.1,ym+.12,ym+.02+joue,ym+.10+joue,ym+.30+joue,s.ye-.02,s.ye+.02]);
            bas=np.interp(a,[0,40,80,95],[s.yc-cou,s.yc-cou*.8,s.yc+.10,s.yc+.35]);lat=S01(100,90,a);return S01(.03,-.04,p[:,1]-hl)*S01(-.05,.05,p[:,1]-bas)*lat*(s.lev[d]<.12)*(s.ore[d]<.03)
        return f
    def pousser(s,p,n,L,k,champ,haut,inertie=.72,ras=0.,colle=0.):
        # L longueur, haut(t) garde au-dessus de la peau
        m=len(p);C=np.empty((m,k,3));C[:,0]=p;v=nor(n*(1-ras)+nor(champ(p,n,0.))*ras);h=(L/(k-1))[:,None]
        for i in range(1,k):
            t=i/(k-1);d=nor(champ(C[:,i-1],n,t));v=nor(v*inertie+d*(1-inertie));q=C[:,i-1]+v*h;_,j=s.k.query(q);g=((q-s.v[j])*s.n[j]).sum(1);man=np.maximum(haut(t)-g,0)*(np.linalg.norm(q-s.v[j],axis=1)<.6);man=man-colle*np.maximum(g-haut(t)*1.25-.01,0)*(q[:,1]>s.ye-.75);q=q+s.n[j]*man[:,None];C[:,i]=q;v=nor(q-C[:,i-1])
        return C
    def enfants(s,G,Gp,p,frise=.05,boucle=1.6,serre=.75,ecart=.02,fou=.012,court=.25,bouts=1.):
        # chaque poil suit la mèche la plus proche, s'enroule avec elle et s'en écarte un peu
        r=s.r;m,k=G.shape[:2];_,ii=cKDTree(Gp).query(p,k=2);i=np.where(r.random(len(p))<.86,ii[:,0],ii[:,1]);T=np.linspace(0,1,k)[None,:,None];o=(p-Gp[i])[:,None];c=G[i]+o*((1-T)**1.2*serre+(1-serre)*(1-T*.55)+0.)
        c[:,0]=p;tg=nor(np.gradient(G,axis=1));u=nor(np.cross(tg,np.array([.31,.17,.93])));w=np.cross(tg,u);long=np.linalg.norm(np.diff(G,axis=1),axis=2).sum(1)
        ph=r.random(m)*6.283;se=np.where(r.random(m)<.5,1,-1);fr=boucle*(.75+.5*r.random(m));A=(2*np.pi*fr*long)[i][:,None]*T[...,0]*se[i][:,None]+ph[i][:,None]+r.normal(0,.22,(len(p),1));am=(frise*(.7+.6*r.random(m)))[i][:,None]*S01(.02,.35,T[...,0])*bouts**T[...,0]
        c+=(u[i]*np.cos(A)[...,None]+w[i]*np.sin(A)[...,None])*am[...,None]
        e=r.normal(0,1,(len(p),1,3))*ecart*S01(0,.4,T);c+=e
        g=r.normal(0,1,(len(p),k,3));
        for _ in range(3):g[:,1:-1]=(g[:,:-2]+g[:,1:-1]*2+g[:,2:])/4
        c+=np.cumsum(g,1)*fou*T*.5
        # longueurs inégales
        l=1-court*r.random(len(p))**1.5;x=np.linspace(0,1,k)[None]*l[:,None]*(k-1);a=np.minimum(x.astype(int),k-2);f=(x-a)[...,None];q=np.arange(len(p))[:,None];return c[q,a]*(1-f)+c[q,a+1]*f
def sourcils(s,n=420,long=.13,ep=1.,haut=.0,arc=.03,montee=.06):
    r=s.r;L=[]
    for sg in(1,-1):
        t=r.random(n)**.9;x=.085+t*.46;y=s.ye+.150+haut+montee*S01(0,.62,t)+arc*np.sin(np.pi*np.clip(t*.95+.05,0,1))-.055*S01(.62,1,t)+(r.random(n)-.5)*.075*ep*(1-.65*S01(.45,1,t))*(.6+.4*S01(0,.15,t));z=np.full(n,2.);b=np.stack([x*sg,y,z],1)
        # projeter sur la peau, de face
        F=s.v[:,2]>.8;P=s.v[F];K=cKDTree(P[:,:2]);_,j=K.query(b[:,:2],k=4);b[:,2]=P[j][:,:,2].max(1);_,q=s.k.query(b);nn=s.n[q];b=s.v[q]*0+b
        d=nor(np.stack([sg*(.55+.60*t),.62-1.0*t,.0*t],1)+nn*.25+r.normal(0,.12,(n,3)));k=7;C=np.empty((n,k,3));C[:,0]=b-nn*.004;v=d;l=(long*(.7+.5*r.random(n))*(1-.35*t))[:,None]/(k-1)
        for i in range(1,k):
            v=nor(v+np.stack([sg*.10*np.ones(n),-.05*np.ones(n),0*t],1)-nn*.10*(v*nn).sum(1,keepdims=True));C[:,i]=C[:,i-1]+v*l
            _,q=s.k.query(C[:,i]);g=((C[:,i]-s.v[q])*s.n[q]).sum(1);C[:,i]+=s.n[q]*np.maximum(.008-g,0)[:,None]
        L.append(C)
    return np.concatenate(L)
def cils(s,V,G,n=110):
    L=[]
    for c in 'lr':
        ce=V[np.unique(G[f'helper-{c}-eye'][0])].mean(0)
        for h,lo in(('2',.0),('1',.0)):
            f=np.array(G[f'helper-{c}-eyelashes-{h}'][0]);u=np.unique(f);p=V[u];d=np.linalg.norm(p-ce,axis=1);ar=np.concatenate([f[:,[0,1]],f[:,[1,2]],f[:,[2,3]],f[:,[3,0]]]);
            L.append((c,h,p,d,f))
    return L
