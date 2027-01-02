# L'étoffe des robes, reprise : le haut froissé en papier devient un vrai drapé souple, avec deux fois plus de points pour prendre le vent
import numpy as np
from chevelures import norme,Corps,lis
from exporter import simpl
def souder(v):u,i=np.unique(np.round(v*20000).astype('i8'),axis=0,return_inverse=True);return i.ravel(),len(u)
def normales(v,f,id,n):
    c=np.cross(v[f[:,1]]-v[f[:,0]],v[f[:,2]]-v[f[:,0]]);N=np.zeros((n,3))
    for k in range(3):np.add.at(N,id[f[:,k]],c)
    return norme(N)[id]
def aretes(f):
    e=np.sort(np.r_[f[:,[0,1]],f[:,[1,2]],f[:,[2,0]]],1);u,i,nb=np.unique(e,axis=0,return_inverse=True,return_counts=True);return u,i.ravel(),nb
def lisser(P,f,poids,tours,lam=.5,mu=-.52):
    """adoucit sans rétrécir ; les bords ne glissent que le long des bords"""
    e,_,nb=aretes(f);n=len(P);b=e[nb==1];B=np.zeros(n,bool);B[b]=True;i=e[nb>1];i=i[~(B[i[:,0]]&B[i[:,1]])]
    for t in range(tours*2):
        S=np.zeros_like(P);k=np.zeros(n)
        for a,c in((i[:,0],i[:,1]),(i[:,1],i[:,0])):m=~B[a];np.add.at(S,a[m],P[c[m]]);np.add.at(k,a[m],1)
        for a,c in((b[:,0],b[:,1]),(b[:,1],b[:,0])):np.add.at(S,a,P[c]);np.add.at(k,a,1)
        m=k>0;d=np.zeros_like(P);d[m]=S[m]/k[m][:,None]-P[m];P=P+d*((lam if t%2==0 else mu)*poids)[:,None]
    return P
def raffiner(q,f):
    """chaque triangle en quatre, à la manière de Loop ; les coutures de la planche restent soudées"""
    v=q['v'];id,n=souder(v);P=np.zeros((n,3));P[id]=v;F=id[f];e,ie,nb=aretes(F);opp=np.zeros((len(e),3));no=np.zeros(len(e));m=len(F)
    for k in range(3):np.add.at(opp,ie[k*m:(k+1)*m],P[F[:,(k+2)%3]]);np.add.at(no,ie[k*m:(k+1)*m],1)
    bord=nb==1;milieu=(P[e[:,0]]+P[e[:,1]])/2;E=np.where((nb==2)[:,None],P[e].sum(1)*3/8+opp/8,milieu)
    S=np.zeros((n,3));k=np.zeros(n);Sb=np.zeros((n,3));kb=np.zeros(n)
    for a,c in((0,1),(1,0)):np.add.at(S,e[:,a],P[e[:,c]]);np.add.at(k,e[:,a],1);np.add.at(Sb,e[bord,a],P[e[bord,c]]);np.add.at(kb,e[bord,a],1)
    be=np.where(k==3,3/16,3/(8*np.maximum(k,1)));Q=P*(1-k*be)[:,None]+S*be[:,None];Q=np.where((kb==2)[:,None],P*.75+Sb/8,Q);Q=np.where(((kb>0)&(kb!=2))[:,None],P,Q)
    # les sommets de la planche : uv, poids et souplesse au milieu de chaque arête
    el,il,_=aretes(f);N0=len(v);cle={tuple(x):i for i,x in enumerate(e)};ed=np.sort(id[el],1);ide=np.array([cle[tuple(x)] for x in ed]);V=np.r_[Q[id],E[ide]];r=dict(v=V)
    for c in('uv','t'):a=q[c].astype(float);r[c]=np.r_[a,(a[el[:,0]]+a[el[:,1]])/2]
    a=q['vi'].astype(float);r['vi']=np.r_[a,(a[el[:,0]]+a[el[:,1]])/2]
    D=np.zeros((N0,40));
    for k_ in range(4):np.add.at(D,(np.arange(N0),q['j'][:,k_]),q['w'][:,k_]/255.)
    D=np.r_[D,(D[el[:,0]]+D[el[:,1]])/2];i4=np.argsort(-D,1)[:,:4];w=np.take_along_axis(D,i4,1);w=np.floor(w/w.sum(1,keepdims=True)*255);w[:,0]+=255-w.sum(1);r['j']=np.where(w>0,i4,0);r['w']=w
    M=len(f);a=N0+il[:M];b=N0+il[M:2*M];c=N0+il[2*M:];return r,np.r_[np.c_[f[:,0],a,c],np.c_[f[:,1],b,a],np.c_[f[:,2],c,b],np.c_[a,b,c]]
def etoffer(q,f,peau,cible=10500,haut=1.06,tours=7):
    """q : sommets de la robe ; f : ses faces ; peau : (sommets, normales, faces) du corps"""
    id,n=souder(q['v']);P=np.zeros((n,3));P[id]=q['v'];F=id[f];P=lisser(P,F,lis(P[:,1],haut,haut+.10),tours);
    # l'encolure et les emmanchures : des bords tirés au fil, sans dents
    e,_,nb=aretes(F);b=e[nb==1];b=b[(P[b][:,:,1]>1.22).all(1)]
    for _ in range(26):
        S=np.zeros_like(P);k=np.zeros(n)
        for a,c in((b[:,0],b[:,1]),(b[:,1],b[:,0])):np.add.at(S,a,P[c]);np.add.at(k,a,1)
        m=k==2;P[m]=P[m]*.5+S[m]/2*.5
    P=lisser(P,F,lis(P[:,1],1.20,1.28),3);C=Corps([peau]);h=(P[:,1]>1.0)&(abs(P[:,0])<.30)
    for _ in range(3):P[h]=C.pousse(P[h],.0055*np.ones(h.sum()))
    q=dict(q);q['v']=P[id];r,g=raffiner(q,f);id,n=souder(r['v']);h=(r['v'][:,1]>1.0)&(abs(r['v'][:,0])<.30);r['v'][h]=C.pousse(r['v'][h],.0045*np.ones(h.sum()));r['n']=normales(r['v'],g,id,n);g=simpl(r['v'],r['n'],r['uv'],g,cible,1);return r,g
