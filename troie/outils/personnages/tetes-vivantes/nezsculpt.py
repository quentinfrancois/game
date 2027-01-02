# nezsculpt.py : un vrai nez, sculpté par volumes (pointe ronde, deux ailes, cloison, narines creusées) fondus dans le visage. Mesures en millimètres, depuis la pointe.
import numpy as np;from scipy.spatial import cKDTree
# propre à chacun : larg = demi-largeur aux ailes (×), pointe = rayon, double = écart des deux dômes, aile = hauteur et épaisseur (×), narine = ouverture (×), chute = la cloison descend (mm), releve = pointe relevée (mm)
DEF=dict(larg=1.,pointe=7.6,double=1.8,aile=1.,narine=1.,chute=0.,releve=0.,avance=0.,sillon=.75,arete=.8,fond=6.8,fonda=3.5)
NEZ=dict(
 thetis=dict(larg=0.97,pointe=5.9,double=2.1,aile=.88,narine=.86,chute=.5,sillon=.6),
 idaia=dict(larg=0.95,pointe=5.7,double=2.2,aile=.86,narine=.76,chute=1.2),
 dryade=dict(larg=0.99,pointe=6.6,double=2.7,aile=.95,narine=1.05,chute=.1),
 oreade=dict(larg=0.96,pointe=6.0,double=2.2,aile=.88,narine=.80,chute=.9),
 naiade=dict(larg=0.96,pointe=5.9,double=2.1,aile=.87,narine=.86,chute=.7),
 charite=dict(larg=0.94,pointe=5.6,double=1.9,aile=.84,narine=.78,chute=1.2),
 baigneuse=dict(larg=0.97,pointe=6.2,double=2.2,aile=.86,narine=.82,chute=1.3),
 ondine=dict(larg=0.96,pointe=5.8,double=2.0,aile=.87,narine=.88,chute=.9),
 galatee=dict(larg=0.95,pointe=5.7,double=2.0,aile=.85,narine=.80,chute=.6,sillon=.6),glauce=dict(larg=0.98,pointe=6.1,double=2.3,aile=.90,narine=.86,chute=.5,sillon=.6),cymodoce=dict(larg=1.04,pointe=6.9,double=3.0,aile=1.0,narine=1.02,chute=.1,sillon=.65),
 doris=dict(larg=0.97,pointe=6.1,double=2.2,aile=.88,narine=.84,chute=.7,sillon=.6),thalie=dict(larg=0.97,pointe=6.2,double=2.4,aile=.88,narine=.84,chute=.5,sillon=.6),
 achille=dict(larg=1.,pointe=7.0,double=2.3,aile=.98,narine=.95,chute=.5),ulysse=dict(larg=1.,pointe=7.6,double=2.4,aile=1.02,narine=1.,chute=.3),agamemnon=dict(larg=1.02,pointe=7.9,double=2.5,aile=1.05,narine=1.,chute=.3),menelas=dict(larg=1.,pointe=7.5,double=2.4,aile=1.02,narine=.95,chute=.5),ajax=dict(larg=1.03,pointe=8.0,double=2.7,aile=1.06,narine=1.05,chute=.2),diomede=dict(larg=1.,pointe=7.2,double=2.3,aile=.99,narine=.95,chute=.4),patrocle=dict(larg=1.,pointe=7.1,double=2.3,aile=.98,narine=.95,chute=.4),hector=dict(larg=1.01,pointe=7.6,double=2.4,aile=1.02,narine=1.,chute=.3),paris=dict(larg=.99,pointe=6.8,double=2.2,aile=.96,narine=.90,chute=.6),enee=dict(larg=1.,pointe=7.5,double=2.3,aile=1.01,narine=.95,chute=.4))
lis=lambda u,a,b:(lambda t:t*t*(3-2*t))(np.clip((u-a)/(b-a),0,1))
def smin(a,b,k):h=np.clip(.5+.5*(b-a)/k,0,1);return b*(1-h)+a*h-k*h*(1-h)
def smax(a,b,k):return -smin(-a,-b,k)
def caps(p,a,b,ra,rb):
    a=np.array(a,float);b=np.array(b,float);ab=b-a;t=np.clip(((p-a)@ab)/(ab@ab),0,1);return np.linalg.norm(p-a-t[...,None]*ab,axis=-1)-(ra+(rb-ra)*t)
def rep(ax):
    """un repère dont le troisième axe suit ax"""
    z=np.array(ax,float);z/=np.linalg.norm(z);x=np.cross([0,1,0],z);x/=np.linalg.norm(x);return np.stack([x,np.cross(z,x),z])
def elli(p,c,R,r):
    q=(p-np.array(c))@R.T/r;k0=np.linalg.norm(q,axis=-1);k1=np.linalg.norm(q/r,axis=-1);return k0*(k0-1)/np.maximum(k1,1e-6)
import os;IT=int(os.environ.get('NEZIT','12'))
class Nez:
    def __init__(s,P,N,A,S,g):
        """P, N : la peau d'avant (mm, depuis la pointe) ; A : demi-largeur aux ailes ; S : bas de la cloison (y, z)"""
        s.K=cKDTree(P);s.P=P;s.N=N;s.g=g;A=A*g['larg'];a=g['aile'];s.A=A;s.S=S;y0,z0=S;c=g['chute'];rl=g['releve'];s.rt=g['pointe'];s.dt=g['double'];s.T=np.array([0,-1.2+rl,-s.rt-.2+g['avance']])
        s.al=np.array([A-5.0*a,y0+8.3*(.30+.70*a),z0-3.6]);s.Ra=rep((-.46,.10,.88));s.raa=np.array([4.7*a,7.7*a,9.2*(.4+.6*a)]) # l'aile
        fe=a<=1.;s.rr=(2.3,2.3) if fe else (2.6,2.6);s.b0=(0,max(y0+5.6-c*.5-2.0*fe,-2.7+rl-s.rt),z0+8.6+.6*fe);s.b1=(0,y0+2.7-c-.3*fe,z0+1.2);s.rb=(3.3,2.9) if a>1 else (3.6,2.8) # la cloison
        s.t0=(4.4,y0+5.5+1.5*fe,z0+7.0);s.t1=(A*.58,y0+5.9+1.1*fe,z0+2.4) # le bord souple de la narine, entre la pointe et l'aile
        n=g['narine'];s.cn=np.array([A*.445,y0+1.7,z0-1.0]);s.Rn=rep((-.46,.02,.88));s.rn=np.array([2.7*n**.6,4.1*n**.5,4.7*n**.3])
    def peau(s,p):
        d,i=s.K.query(p,k=14);w=np.exp(-(d/2.0)**2)+1e-12;w/=w.sum(-1,keepdims=True);return (((p[...,None,:]-s.P[i])*s.N[i]).sum(-1)*w).sum(-1)
    def plein(s,p):
        q=p*[1,1,1];x=np.abs(p[...,0]);q=np.stack([x,p[...,1],p[...,2]],-1);y0,z0=s.S;y,z=q[...,1],q[...,2]
        # la peau d'avant s'efface sous la pointe et autour des ailes, d'où le sillon
        bas=(1-lis(-y,-y0-3.2,-y0-.4))*lis(z,z0-12.,z0-6.);e=s.g['sillon']*lis(-y,-5.5,1.)*bas+1.3*lis(-y,1.5,5.)*bas*lis(z,z0-7,z0-2.)*(1-lis(x,s.A-3,s.A+1));d=s.peau(p)+e+s.g['arete']*np.exp(-((x-7.6)/3.6)**2)*lis(y,-4.,4.)*(1-lis(y,22.,31.))
        t=np.linalg.norm(q-(s.T+[s.dt,0,0]),axis=-1)-s.rt;al=elli(q,s.al,s.Ra,s.raa);d=smin(d,t,s.g['fond'])
        n_=smin(al,caps(q,s.t0,s.t1,*s.rr),4.6);d=smin(d,n_,s.g['fonda']);co=caps(q,s.b0,s.b1,*s.rb);d=smin(d,co,3.4)
        se=caps(q,(3.2,y0+.5,z0-1.4),(s.A-6.0,y0+1.4,z0-7.0),1.5,2.0);return smin(d,se,2.4)
    def creux(s,p):
        q=np.stack([np.abs(p[...,0]),p[...,1],p[...,2]],-1);return elli(q,s.cn,s.Rn,s.rn)
    def d(s,p):return smax(s.plein(p),-s.creux(p),.9)
    def grad(s,p,f,h=.12):
        g=np.stack([f(p+e)-f(p-e) for e in np.eye(3)*h],-1);return g/np.maximum(np.linalg.norm(g,axis=-1,keepdims=True),1e-9)
def sculpter(v,F,n,A,S,tip,zone,g=None,poche=None):
    """v : tous les points ; F : triangles de peau ; zone : numéros des points que l'on peut bouger. Rend les points et le fond des narines (0 à 1)."""
    from outils3d import normales
    g=dict(DEF,**(NEZ.get(n,{}) if g is None else g));m=lambda a:(a-tip)*1000.;no=normales(v,F);P=m(v[zone]);s=Nez(P,no[zone],A,S,g);z0=S[1]
    # on ne touche qu'au nez : la sculpture s'efface au bord de la zone fine
    k=np.full(len(v),-1);k[zone]=np.arange(len(zone));T=F[(k[F]>=0).all(1)];T=k[T];nb=len(zone);I=np.r_[T[:,0],T[:,1],T[:,2],T[:,1],T[:,2],T[:,0]];J=np.r_[T[:,1],T[:,2],T[:,0],T[:,0],T[:,1],T[:,2]]
    from scipy.sparse import csr_matrix;W=csr_matrix((np.ones(len(I)),(I,J)),(nb,nb));W.data[:]=1.;W=csr_matrix(W/np.maximum(W.sum(1),1))
    E,c=np.unique(np.sort(np.r_[T[:,[0,1]],T[:,[1,2]],T[:,[2,0]]],1),axis=0,return_counts=True);bord=np.unique(E[c==1]);db=cKDTree(P[bord]).query(P)[0];fo=lis(db,.2,3.2)[:,None]
    X=P.copy()
    def poser(X,f,k):
        for _ in range(k):
            d=f(X);X=X-s.grad(X,f)*(np.clip(d,-1.6,1.6)*.95)[:,None]*fo
        return X
    # la poche des narines d'origine se déplie d'abord en une toile tendue, sinon elle fait un pli entre la pointe et l'aile
    if poche is not None:
        po=poche[zone]>.02
        for _ in range(3):po=np.asarray(W@po.astype(float))>.01
        from scipy.sparse.linalg import spsolve;from scipy.sparse import identity
        A_=(identity(nb)-W).tocsr();po&=db>.5;X[po]=spsolve(A_[po][:,po].tocsc(),-np.asarray(A_[po][:,~po]@X[~po]))
    # d'abord un nez plein, à la maille bien répartie
    for it in range(IT):
        X=poser(X,s.plein,1 if it else 3)
        if it<IT-1:
            for _ in range(5):X=X+(np.asarray(W@X)-X)*.5*fo
    X=poser(X,s.plein,1)
    # puis les narines : ce qui bouche l'ouverture monte jusqu'au plafond
    up=np.array([0,.97,.24]);ins=s.creux(X)<-.02;q=X[ins].copy()
    for _ in range(90):
        r=s.creux(q)<-.10
        if not r.any():break
        q[r]+=up*.12
    X[ins]=q
    # la maille se répartit dans le creux (calculé seulement là)
    su=np.where(s.creux(X)<2.6)[0];Ws=W[su];fs=fo[su]
    for it in range(12):
        x=X[su];L=np.asarray(Ws@X)-x;k_=lis(-s.creux(x),-2.4,-.6)[:,None] if it<10 else 0.;x=x+L*.55*fs*k_
        for _ in range(1 if it<11 else 3):
            d=s.d(x);x=x-s.grad(x,s.d)*(np.clip(d,-1.6,1.6)*.95)[:,None]*fs
        X[su]=x
    out=v.copy();out[zone]=X/1000.+tip;nar=np.zeros(len(v));nar[zone]=lis(-s.plein(X),.12,1.35)*fo[:,0];# la planche : toute la zone est tendue comme une toile, chaque point a sa place, même sous le nez et dans les narines
    from scipy.sparse.linalg import spsolve;from scipy.sparse import identity
    li=np.ones(nb,bool);li[bord]=False;e_=np.linalg.norm(X[I]-X[J],axis=1);Wl=csr_matrix((1/np.maximum(e_,.05),(I,J)),(nb,nb));Wl=csr_matrix(Wl.multiply(1/np.maximum(np.asarray(Wl.sum(1)),1e-9)));A_=(identity(nb)-Wl).tocsr();Pl=P.copy();Pl[li]=spsolve(A_[li][:,li].tocsc(),-np.asarray(A_[li][:,~li]@P[~li]));vu=v.copy();vu[zone]=Pl/1000.+tip
    # l'ombre des creux du nez, lue dans le volume lui-même
    N=s.grad(X,s.d);oc=sum((h-np.clip(s.d(X+N*h),0,h))/h*w_ for h,w_ in((1.,.16),(2.,.22),(3.6,.26),(6.,.22)));ao=np.full(len(v),np.nan);ao[zone]=np.maximum(np.clip(oc*1.22,0,1),nar[zone]) 
    return out,nar,vu,ao,fo[:,0]
