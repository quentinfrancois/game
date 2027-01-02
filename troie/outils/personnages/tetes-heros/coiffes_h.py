# coiffes_h.py : ce que les héros portent sur la tête : couronne d'or d'Agamemnon, bandeau de bronze de Diomède, casques attiques d'Hector et d'Énée avec leur cimier
import sys,json;sys.path.insert(0,'/home/user/game/troie/outils/personnages')
import numpy as np;from joyaux import Joyau;from chevelures import norme,lis
OR,BRONZE,GEMME,PEINT=.20,1.0,.65,.04;W=[1.]
def cercle(C,y0,h,off,nu=260,nv=22,evase=.0,lisse=14):
    """une bande qui fait le tour du crâne, debout : rend les points (nu+1, nv+1, 3), l'azimut et la hauteur 0..1"""
    t=np.linspace(-np.pi,np.pi,nu+1);v=np.linspace(0,1,nv+1);T,Vv=np.meshgrid(t,v,indexing='ij');Y=y0(T)+(Vv-.5)*h(T);r=np.full(T.shape,.095)
    for _ in range(14):
        d=np.stack([np.sin(T)*r,Y-C.c[1],np.cos(T)*r],-1);l=np.linalg.norm(d,axis=-1);R=C.rayon((d/l[...,None]).reshape(-1,3)).reshape(T.shape)+off;r=np.sqrt(np.maximum(R*R-(Y-C.c[1])**2,.03**2))
    m=r[:,2:].max(1)*.75+r.mean(1)*.25
    for _ in range(lisse):m[:-1]=(np.roll(m[:-1],1)+2*m[:-1]+np.roll(m[:-1],-1))/4;m[-1]=m[0]
    r=m[:,None]+evase*(Vv-.5);return np.stack([C.c[0]+np.sin(T)*r,Y,C.c[2]+np.cos(T)*r],-1),np.stack([np.sin(T),0*T,np.cos(T)],-1),T,Vv
def grille(J,X,mat,g,dedans=None):
    """une nappe de points, avec ses vraies normales"""
    a,b=X.shape[:2];i=np.arange(a*b).reshape(a,b);f=np.r_[np.c_[i[:-1,:-1].ravel(),i[1:,:-1].ravel(),i[:-1,1:].ravel()],np.c_[i[1:,:-1].ravel(),i[1:,1:].ravel(),i[:-1,1:].ravel()]];V=X.reshape(-1,3);c=np.cross(V[f[:,1]]-V[f[:,0]],V[f[:,2]]-V[f[:,0]]);n=np.zeros_like(V);[np.add.at(n,f[:,k],c) for k in range(3)];n=n.reshape(a,b,3);n[0]=n[-1]=n[0]+n[-1];n=norme(n.reshape(-1,3));J.add(V,n,f,mat,W,np.asarray(g).ravel() if np.ndim(g) else g)
cl=lambda x,c,l:np.exp(-((x-c)/l)**2)
def sur(X,O,T,V,t,v):
    """le point de la bande à l'azimut t et à la hauteur v, avec ses trois directions"""
    i=int(round((t+np.pi)/(2*np.pi)*(X.shape[0]-1)));j=int(round(v*(X.shape[1]-1)));o=O[i,j];return X[i,j],o,np.array([0,1.,0]),np.cross([0,1.,0],o)
def palmette(J,c,o,h,l,L,n,mat,g=0.,larg=.30,ouvre=1.15):
    """des feuilles en éventail, sorties de deux volutes, sous une perle"""
    for k in range(n):
        a=(k-(n-1)/2)/max(1,(n-1)/2)*ouvre;e=h*np.cos(a)+l*np.sin(a);q=L*(1-.42*abs(a/ouvre)**1.4);J.feuille(c+e*L*.06+o*.0008*(n-abs(k-(n-1)/2)),e+o*.05,o,q,q*larg,mat,W,g,pli=.30,cambre=.10)
    for s in(-1,1):
        u=np.linspace(0,1,15);r=L*.17*(1-.78*u);b=-np.pi/2+s*u*3.9*np.pi/2*1.15;cc=c+l*s*L*.21+h*L*.05;J.tube(cc+(np.cos(b)*r)[:,None]*l*1.+(np.sin(b)*r)[:,None]*h+o*.0016,L*.030*(1-.4*u),mat,W,g,K=5,O=o)
    J.boule(c+h*L*.07+o*L*.07,L*.095,mat,W,g,n=10,m=6)
def couronne(C,L):
    """la couronne d'Agamemnon : un large cercle d'or ciselé, bordé de grains, une grande palmette au front, deux fleurons sur les tempes"""
    J=Joyau();yb=L[[105,334],1].mean()+.0155;h=lambda t:.0350-.0060*lis(abs(t),.9,2.4);y0=lambda t:yb+.0175+.003*lis(abs(t),.6,2.6);X,O,T,V=cercle(C,y0,h,.0092,nu=420,nv=34,evase=.005);H=h(T)
    y=V*H;yy=np.minimum(y,H-y);gr=np.clip(np.cos(T*92),0,1)**.6;e=.0021*cl(yy,.0022,.0016)*gr+.0015*cl(yy,.0058,.0011)+.0012*cl(yy,.0086,.0008);mi=lis(yy,.0098,.0110)
    # le champ du milieu : une tresse de rinceaux, creusée
    m=(y-H/2)/(H/2-.010);w=T*13;s1=np.sin(w)*.62;c1=cl(m,s1,.24);c2=cl(m,-s1,.24);oe=np.exp(-(((np.cos(w*1.)**2)/.16)**1+((m)/.34)**2));e+=mi*(.0016*np.maximum(c1,c2)+.0011*oe-.0009);X2=X+O*e[...,None];grille(J,X2,OR,0.)
    haut=X[:,-1]+O[:,-1]*.0004;bas=X[:,0]+O[:,0]*.0004
    for B in(haut,bas):J.tube(B[:-1:2],.0015,OR,W,K=5,ferme=True,O=O[:-1:2,0])
    c,o,u,l=sur(X,O,T,V,0,.5);J.boule(c+o*.0015,.0108,OR,W,n=18,m=10,axes=[l,u,o*.72]);a=np.linspace(0,2*np.pi,25)[:-1];J.tube(c+(np.cos(a)[:,None]*l+np.sin(a)[:,None]*u)*.0132+o*.0015,.0014,OR,W,K=6,ferme=True,O=o);[J.boule(c+(np.cos(b)*l+np.sin(b)*u)*.0158+o*.0012,.0011,OR,W) for b in np.linspace(0,2*np.pi,23)[:-1]]
    c,o,u,l=sur(X,O,T,V,0,1.);palmette(J,c-u*.001,o,norme(u-.20*o),l,.052,9,OR,larg=.25,ouvre=.98)
    for s in(-1,1):
        c,o,u,l=sur(X,O,T,V,s*1.22,.5);J.boule(c+o*.0010,.0078,GEMME,W,.75,n=14,m=8,axes=[l,u,o*.62]);a=np.linspace(0,2*np.pi,21)[:-1];J.tube(c+(np.cos(a)[:,None]*l+np.sin(a)[:,None]*u)*.0090+o*.0012,.0013,OR,W,K=6,ferme=True,O=o);[J.boule(c+(np.cos(b)*l+np.sin(b)*u)*.0112+o*.0010,.0010,OR,W) for b in np.linspace(0,2*np.pi,17)[:-1]]
        c,o,u,l=sur(X,O,T,V,s*1.22,1.);palmette(J,c-u*.001,o,norme(u-.16*o),l,.040,7,OR,larg=.26,ouvre=.72);0
        for t in(.60,1.85,2.45):
            c,o,u,l=sur(X,O,T,V,s*t,1.);palmette(J,c-u*.001,o,norme(u+.06*o),l,.0155 if t<1 else .0145,5,OR,larg=.30,ouvre=1.0);c,o,u,l=sur(X,O,T,V,s*t,.5);J.rosette(c+o*.0006,o,.0066,OR,W,n=8,coeur=(OR,0.),haut=u)
    return J.fin(),(lambda t:y0(t)-h(t)/2-.005,lambda t:y0(t)+h(t)/2+.004,.0072)
def bandeau(C,L):
    """le bandeau de Diomède : une lame de bronze ourlée, un fleuron en fer de lance au front, une rosette à chaque tempe"""
    J=Joyau();yb=L[[105,334],1].mean()+.0165;h=lambda t:.0225-.0075*lis(abs(t),1.5,2.6);y0=lambda t:yb+.0115+.002*lis(abs(t),.6,2.6);X,O,T,V=cercle(C,y0,h,.0062,nu=300,nv=20,evase=.003);H=h(T);y=V*H;yy=np.minimum(y,H-y);e=.0013*cl(yy,.0045,.0011)+.0009*lis(yy,.0062,.0075);g=np.clip(.46+.45*cl(yy,.0045,.0015)-.34*cl(yy,.0064,.0012)+.05*np.sin(T*37+V*9)*np.sin(T*11),0,1);grille(J,X+O*e[...,None],BRONZE,g)
    for B in(X[:,-1],X[:,0]):J.tube(B[:-1:2]+O[:-1:2,0]*.0003,.0018,BRONZE,W,.95,K=6,ferme=True,O=O[:-1:2,0])
    c,o,u,l=sur(X,O,T,V,0,.5);c=c+o*.0016;J.feuille(c-u*.002,u+.02*o,o,.0255,.0125,BRONZE,W,.92,pli=.34,cambre=.02);J.feuille(c+u*.002,-u+.02*o,o,.0215,.0085,BRONZE,W,.92,pli=.34,cambre=.02);[J.feuille(c+u*.001,l*s+u*.42,o,.0165,.0062,BRONZE,W,.88,pli=.30,cambre=.06) for s in(-1,1)];[J.feuille(c-u*.001,l*s-u*.55,o,.0120,.0050,BRONZE,W,.80,pli=.30,cambre=.06) for s in(-1,1)];J.boule(c+o*.0016,.0036,BRONZE,W,1.,n=12,m=7)
    for s in(-1,1):
        c,o,u,l=sur(X,O,T,V,s*1.46,.5);a=np.linspace(0,2*np.pi,25)[:-1]
        for r,q in((.0128,.0019),(.0088,.0012)):J.tube(c+(np.cos(a)[:,None]*l+np.sin(a)[:,None]*u)*r+o*.0018,q,BRONZE,W,.95,K=6,ferme=True,O=o)
        J.rosette(c+o*.0014,o,.0100,BRONZE,W,.62,n=8,coeur=(BRONZE,1.),haut=u)
    return J.fin(),(lambda t:y0(t)-h(t)/2-.004,lambda t:y0(t)+h(t)/2+.003,.0045)
def casque(K_,T0,k=1.,patine=0.,C=None,poil=.0045):
    """le casque attique du jeu (jeu/casque.js), posé sur la tête du héros ; patine : le bronze plus sombre"""
    z=json.load(open('/tmp/cq/casque.json'));p=np.array(z['p']).reshape(-1,3);n=np.array(z['n']).reshape(-1,3);c=np.array(z['c']).reshape(-1,3);m=np.array(z['m']);f=np.array(z['i']).reshape(-1,3);ce=np.array([0,1.715,-.022]);p=(p-ce)*k+ce;r=c[:,0];g=np.where(r<.8,.5*(r-.30)/.5,.5+.5*(r-.8)/.2);g=np.clip(g-patine*(1-g)*.6,0,1)
    from scipy.sparse import coo_matrix;from scipy.sparse.csgraph import connected_components as cc
    so=np.unique(np.round(p*5000).astype(int),axis=0,return_inverse=True)[1].ravel();h_=so[f];_,cp=cc(coo_matrix((np.ones(2*len(h_)),(np.r_[h_[:,0],h_[:,1]],np.r_[h_[:,1],h_[:,2]])),shape=(so.max()+1,)*2),directed=False);cp=cp[so];joue=np.zeros(len(p),bool)
    for q_ in np.unique(cp):
        k_=cp==q_
        if p[k_,1].max()<1.712 and p[k_,1].min()<1.60 and p[k_,2].mean()>.0:joue|=k_;print('joue du casque',k_.sum(),p[k_].min(0).round(3),p[k_].max(0).round(3))
    p[:,0]-=np.sign(p[:,0])*.0115*lis(p[:,1],1.600,1.690)*joue # la charnière rentre sous la coque
    b=lis(-p[:,1],-1.700,-1.655);p[:,2]=np.where(p[:,2]>.010,.010+(p[:,2]-.010)*(1-.42*b),p[:,2]) # les paragnathides, plus étroites : le visage reste ouvert
    v=p*K_+T0
    if C is not None:
        q=v-C.c;rr=np.linalg.norm(q,axis=1);d=q/rr[:,None];po=(b>0)&(p[:,2]>-.03);du=np.maximum(0,C.rayon(d)+.0020+poil*lis(-p[:,1],-1.66,-1.62)+np.where((n*d).sum(1)>0,.0026,0)-rr)*b*po;v=v+d*du[:,None]
    return dict(v=v,n=n,f=f,m=np.where(m<.5,PEINT,BRONZE),g=g)
def cimier(K_,T0,k=1.,n=640,g=None,long=1.,lod=0):
    """le crin du cimier : des mèches plantées dans la gouttière, droites au front, qui versent dans le dos"""
    g=g or np.random.default_rng(4);z=np.array(json.load(open('/tmp/cq/casque.json'))['C']);ce=np.array([0,1.715,-.022]);n,la=((n,.0080),(n//4,.024),(n//14,.05))[lod];u=(np.arange(n)+g.random(n))/n;i=u*60;q=np.stack([np.interp(i,np.arange(61),z[:,k_]) for k_ in range(7)],-1);P0=(q[:,:3]-ce)*k+ce;D=q[:,3:6];Lo=q[:,6]*long*g.uniform(.78,1.06,n)*(.38+.62*lis(u,0,.13));m=(8,6,4)[lod];s=np.linspace(0,1,m);ba=lis(u,.45,1.)[:,None];ec=g.normal(0,1,n)
    X=[P0+np.c_[g.uniform(-.0085,.0085,n),0*u,0*u]-D*.006];d=norme(D+np.c_[ec*.10,0*u,-.10-.10*lis(u,0,.5)+g.normal(0,.05,n)]);h=Lo[:,None]/(m-1)
    for j in range(1,m):X.append(X[-1]+d*h);d=norme(d+np.array([0,-1.,-.12])*(.03+.42*ba)*(9/m)+np.c_[ec*.012,0*u,0*u])
    X=np.stack(X,1);co=(g.random(n)<.5)*1.;O=norme(np.c_[np.sign(ec+1e-9)*(1-.45*co),0*u,.85*co*g.choice([-1,1],n)]);T=norme(np.gradient(X,axis=1));O=norme(O[:,None]-(O[:,None]*T).sum(-1,keepdims=True)*T);La=np.cross(T,O);w=la*g.uniform(.7,1.3,n)[:,None]*(1-.94*lis(s,.45,1.)[None]**1.3)*np.minimum(1,.55+3*s)[None]
    V=np.stack([X-La*w[...,None]/2,X+La*w[...,None]/2],1).reshape(-1,3);di=norme(X-(X.mean(0,keepdims=True)*[0,1,1]));N=np.repeat(norme(O*.6+di*.6)[:,None],2,1).reshape(-1,3);nu=g.integers(0,64,n)[:,None];uv=np.stack([np.stack([(nu+.5+e*.48)/64+0*s,s[None]+0*nu],-1) for e in(-1,1)],1).reshape(-1,2);b=(np.arange(n)[:,None]*2*m+np.arange(m-1)).ravel();f=np.r_[np.c_[b,b+1,b+m],np.c_[b+m,b+1,b+m+1]];l=(s[None]*Lo[:,None]);vi=np.stack([lis(l,.03,.22)*80,np.where(g.random(n)<.5,-1,1)[:,None]*np.maximum(6,g.random(n)*120)[:,None]+0*l,np.clip(l/.60,0,1)*90,0*l+7],-1);vi=np.repeat(vi[:,None],2,1).reshape(-1,4);sh=np.repeat((.52+.48*lis(s,0,.45))[None]*g.uniform(.82,1.1,n)[:,None],2,0).reshape(n,2,m).reshape(-1)
    return dict(v=V*K_+T0,n=N,uv=uv,f=f,vi=vi,sh=np.clip(sh,0,1))
def serrer(tas,C,zone):
    """les mèches passent sous la bande : rien ne la traverse"""
    ba,ha,off=zone
    for k,c in enumerate(tas.L):
        P=c[0];q=P-C.c;t=np.arctan2(q[:,0],q[:,2]);b=lis(P[:,1],ba(t)-.012,ba(t))*(1-lis(P[:,1],ha(t),ha(t)+.014));r=np.linalg.norm(q,axis=1);R=C.rayon(q/r[:,None])+off-.0025;k_=np.where(r>R,1-(1-R/r)*b,1.);tas.L[k]=(C.c+q*k_[:,None],)+tuple(c[1:])
def sous_casque(tas,C,K_,T0,haut=1.722):
    """sous la coque, seules restent les mèches que l'on voit : tempes et nuque, couchées contre la peau"""
    L=[]
    for c in tas.L:
        P=c[0];y=(P[:,1]-T0[1])/K_
        q=P-C.c
        if y.max()>haut+.03 or (abs(np.arctan2(q[:,0],q[:,2]))<1.12).any():continue
        r=np.linalg.norm(q,axis=1);R=C.rayon(q/r[:,None])+.009;L.append((C.c+q*np.minimum(1,R/r)[:,None],)+tuple(c[1:]))
    tas.L=L
