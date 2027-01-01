# Parures : diadème, couronne de feuilles, perles, bracelets, ceinture, fibules
import numpy as np
OR=(1216,1600);ARGENT=(1728,1600);TURQ=(1552,1488);PERLE=(1584,1488);FEUILLE=(1616,1488);PETALE=(1648,1488);ROSE=(1680,1488);CUIR=(1472,1600)
class Parure:
    def __init__(s):s.V=[];s.F=[];s.U=[];s.J=[];s.n=0
    def add(s,v,f,uv,os):
        """os : numéro d'os, ou tableau (n,22) de poids"""
        v=np.asarray(v,float);n=len(v);s.V.append(v);s.F.append(np.asarray(f)+s.n);u=np.asarray(uv,float)
        if u.ndim==1:g=(v-v.mean(0));e=np.ptp(v,axis=0).max()+1e-6;u=u+np.c_[g[:,0]+g[:,2],g[:,1]]/e*26*(1 if uv[1]>1530 else .3)
        s.U.append(u/2048);W=np.zeros((n,22))
        if np.isscalar(os):W[:,os]=1
        else:W=os
        s.J.append(W);s.n+=n
    def tube(s,P,r,uv,os,K=6,ferme=False,plat=1.,dehors=None):
        P=np.asarray(P,float);n=len(P);T=np.gradient(P,axis=0) if not ferme else np.roll(P,-1,0)-np.roll(P,1,0);T/=np.linalg.norm(T,axis=1,keepdims=True);O=dehors if dehors is not None else P-P.mean(0);O=O-(O*T).sum(1,keepdims=True)*T;O/=np.linalg.norm(O,axis=1,keepdims=True)+1e-9;L=np.cross(T,O);r=np.broadcast_to(r,(n,));v=[];f=[]
        for k in range(K):a=2*np.pi*k/K;v.append(P+O*(np.cos(a)*r*plat)[:,None]+L*(np.sin(a)*r)[:,None])
        v=np.concatenate(v)
        for k in range(K):
            q=(k+1)%K
            for i in range(n if ferme else n-1):j=(i+1)%n;a,b,c,d=k*n+i,k*n+j,q*n+i,q*n+j;f+=[(a,b,c),(b,d,c)]
        W=os if np.isscalar(os) else np.tile(os,(K,1));s.add(v,orienter(v,np.array(f),np.tile(P,(K,1))),uv,W)
    def boule(s,c,r,uv,os,n=6):
        v=[[0,1,0]];[v.append([np.sin(t)*np.cos(a),np.cos(t),np.sin(t)*np.sin(a)]) for t in(np.pi/3,2*np.pi/3) for a in np.arange(n)*2*np.pi/n];v.append([0,-1,0]);f=[]
        for k in range(n):q=(k+1)%n;f+=[(0,1+q,1+k),(1+k,1+q,1+n+k),(1+q,1+n+q,1+n+k),(1+n+k,1+n+q,1+2*n)]
        v=np.array(v)*r+c;s.add(v,orienter(v,np.array(f),np.tile(np.asarray(c,float),(len(v),1))),uv,os)
    def feuille(s,c,d,o,L,l,uv,os,pli=.25):
        """une feuille : pointe, nervure creuse ; d : direction, o : dehors"""
        d=d/np.linalg.norm(d);o=o-(o@d)*d;o=o/np.linalg.norm(o);t=np.cross(d,o);P=[c,c+d*L*.45+t*l*.5+o*l*pli,c+d*L*.45-t*l*.5+o*l*pli,c+d*L+o*L*.12,c+d*L*.5]
        v=np.array(P);f=np.array([(0,4,1),(1,4,3),(0,2,4),(4,2,3)]);n=np.cross(v[f[:,1]]-v[f[:,0]],v[f[:,2]]-v[f[:,0]]);f[(n@o)<0]=f[(n@o)<0][:,[0,2,1]];u=np.array(uv,float)+np.array([[-12,0],[0,10],[0,-10],[12,0],[0,0]]);s.add(v,f,u,os)
    def fin(s):return dict(v=np.concatenate(s.V),f=np.concatenate(s.F),uv=np.concatenate(s.U),w=np.concatenate(s.J))
def orienter(v,f,c):
    n=np.cross(v[f[:,1]]-v[f[:,0]],v[f[:,2]]-v[f[:,0]]);m=v[f].mean(1)-c[f].mean(1);b=(n*m).sum(1)<0;f=f.copy();f[b]=f[b][:,[0,2,1]];return f
def cercle_tete(C,haut,marge,incl,n=40,a0=-180,a1=180):
    """anneau posé sur la chevelure, incliné : haut = hauteur au front"""
    a=np.radians(np.linspace(a0,a1,n,endpoint=a1-a0<360));y=haut+incl*(np.cos(a)-1)/2;d=np.c_[np.sin(a),np.zeros(n),np.cos(a)]
    P=[]
    for k in range(n):
        r=.09
        for _ in range(6):q=np.array([d[k,0]*r,y[k],d[k,2]*r]);u=q-C.c;r=r+(C.rayon(u[None])[0]-np.linalg.norm(u))*.9
        P.append([d[k,0]*(r+marge),y[k],d[k,2]*(r+marge)]+np.array([0,0,0]))
    return np.array(P),d
def diademe(p,C,metal=ARGENT,gemme=TURQ):
    P,d=cercle_tete(C,1.752,.016,-.030,n=33,a0=-112,a1=112);P[:,2]+=C.c[2]*0;n=len(P);p.tube(P,.0032,metal,5,K=5,dehors=d)
    u=abs(np.linspace(-1,1,n));H=.012+.034*np.clip(1-u*1.25,0,1)**1.2;Hp=P+np.c_[np.zeros(n),H,np.zeros(n)]+d*(.004+.10*H)[:,None];p.tube(Hp,.0022,metal,5,K=4,dehors=d)
    for k in range(1,n-1,2): # montants en palmettes
        m=(P[k]+Hp[k])/2;p.feuille(P[k],Hp[k]-P[k]+d[k]*.002,d[k],H[k]*1.28,H[k]*.55+.004,metal,5,pli=.15)
    for k,r in((n//2,.0075),(n//2-4,.0048),(n//2+4,.0048),(n//2-8,.0036),(n//2+8,.0036)):p.boule(P[k]+[0,H[k]*.45,0]+d[k]*.008,r,gemme,5)
def couronne(p,C,quoi=(FEUILLE,),fleurs=0,g=None,L=.034,l=.014,n=34,haut=1.752,incl=-.045):
    g=g or np.random.default_rng(4);P,d=cercle_tete(C,haut,.014,incl,n=n);p.tube(P,.0026,quoi[0],5,K=4,ferme=True,dehors=d)
    T=np.roll(P,-1,0)-P;T/=np.linalg.norm(T,axis=1,keepdims=True)
    for k in range(n):
        s=1 if P[k,0]<0 else -1
        for m in range(2):
            o=d[k]*.55+np.array([0,(.9 if m else -.45)+g.normal()*.15,0]);p.feuille(P[k]+d[k]*.002,T[k]*s*.9+o*.75,d[k]+np.array([0,.25,0]),L*g.uniform(.8,1.15),l*g.uniform(.85,1.15),quoi[(k+m)%len(quoi)],5)
    if fleurs:
        for k in range(0,n,max(1,n//fleurs)):
            c=P[k]+d[k]*.010+np.array([0,.004,0]);o=d[k]+np.array([0,.25,0]);o/=np.linalg.norm(o);a=np.cross(o,[0,1,0]);a/=np.linalg.norm(a);b=np.cross(a,o);q=PETALE if g.random()<.5 else ROSE
            for m in range(5):t=m*2*np.pi/5+g.random();e=a*np.cos(t)+b*np.sin(t);p.feuille(c,e+o*.35,o,.0165,.014,q,5,pli=-.1)
            p.boule(c+o*.003,.0034,OR,5,n=5)
def collier(p,W,perle=PERLE,r=.0042,bas=1.392,n=27):
    """rang de perles posé sur la gorge ; W(points) donne les poids du corps, Z la surface"""
    pass
