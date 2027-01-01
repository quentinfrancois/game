# creux_.py : combien chaque point du visage est enfoui dans un pli (narines, coin des lèvres, bord des paupières, oreilles) : 0 à l'air libre, 1 au fond
import numpy as np
def creux(p,n,F,rayons=48,portee=.016,graine=0,seuls=None):
    g=np.random.default_rng(graine);d=g.normal(size=(rayons,3));d/=np.linalg.norm(d,axis=1,keepdims=True);A=p[F[:,0]].astype('f4');U=(p[F[:,1]]-p[F[:,0]]).astype('f4');V=(p[F[:,2]]-p[F[:,0]]).astype('f4');c=p[F].mean(1);from scipy.spatial import cKDTree
    t=cKDTree(c);o=np.zeros(len(p));pt=p+n*.00035
    for i in range(seuls or len(p)):
        k=t.query_ball_point(pt[i],portee+.006)
        if not k:continue
        D=np.where((d@n[i])[:,None]<0,-d,d).astype('f4');a,u,v=A[k],U[k],V[k];h=np.cross(D[:,None],v[None]);de=(h*u[None]).sum(-1);iv=1/np.where(abs(de)<1e-12,1e-12,de);s=(pt[i]-a).astype('f4');b=(h*s[None]).sum(-1)*iv;q=np.cross(s,u);w=(D[:,None]*q[None]).sum(-1)*iv;x=(v*q).sum(-1)[None]*iv;ok=(b>=0)&(w>=0)&(b+w<=1)&(x>0)&(x<portee)
        po=np.clip(D@n[i],0,1);o[i]=(ok.any(1)*po).sum()/max(po.sum(),1e-6)
    return o
