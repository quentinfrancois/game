# le socle : gradins, dé taillé dans la roche, corniche, assises usées et lettres gravées
import numpy as np
from falaise import fbm,cellules
def boite(x0,x1,y0,y1,z0,z1,n=.012,s=1,ch=.02,am=.012):
    V=[];F=[];b=0
    def face(o,a,bv,na,nb):
        nonlocal b
        u,v=np.meshgrid(np.linspace(0,1,na),np.linspace(0,1,nb),indexing='ij');P=np.array(o)+u[...,None]*np.array(a)+v[...,None]*np.array(bv);V.append(P.reshape(-1,3));i=np.arange(na-1)[:,None]*nb;k=np.arange(nb-1)[None];F.append(np.stack([i+k,i+k+nb,i+k+nb+1,i+k+1],-1).reshape(-1,4)+b);b+=na*nb
    X,Y,Z=x1-x0,y1-y0,z1-z0;c=lambda d:max(3,int(d/n))
    face([x0,y0,z0],[X,0,0],[0,0,Z],c(X),c(Z));face([x1,y0,z0],[0,Y,0],[0,0,Z],c(Y),c(Z));face([x1,y1,z0],[-X,0,0],[0,0,Z],c(X),c(Z));face([x0,y1,z0],[0,-Y,0],[0,0,Z],c(Y),c(Z));face([x0,y0,z1],[X,0,0],[0,Y,0],c(X),c(Y))
    v=np.concatenate(V);f=np.concatenate(F)
    # arêtes adoucies et ébréchées
    m=np.array([(x0+x1)/2,(y0+y1)/2,(z0+z1)/2]);h=np.array([X,Y,Z])/2;d=v-m;q=np.abs(d)-(h-ch*3);e=np.clip(q,0,None);nb=(q>0).sum(1);r=np.linalg.norm(e,axis=1);k=np.where((nb>1)&(r>ch*3),ch*3/np.maximum(r,1e-6),1);ec=np.where(nb>1,1.,0.)
    br=(.5+.5*fbm(v[:,0]*6+v[:,1]*5,v[:,2]*6+v[:,1]*3,900+s,4));k=np.where(nb>1,k*(1-.55*np.clip(br-.48,0,.5)*2),1);d2=np.sign(d)*np.where(q>0,(h-ch*3)+e*k[:,None],np.abs(d));v=m+d2
    v=v+np.sign(d)*(np.abs(d)>=h-1e-6)*(am*fbm(v[:,0]*4+v[:,1]*3.1+s,v[:,2]*5,950+s,5))[:,None];return v,f
def socle(c):
    s=5 if c=='g' else 9;L=[boite(-1.02,1.02,-.86,1.1,-.6,.16,s=s),boite(-.93,.93,-.76,1.1,.12,.27,s=s+1),boite(-.80,.80,-.62,1.1,.22,.90,s=s+2,am=.02),boite(-.88,.88,-.70,1.1,.88,1.02,s=s+3,ch=.012)]
    V=[];F=[];n=0
    for v,f in L: V.append(v);F.append(f+n);n+=len(v)
    return np.concatenate(V),np.concatenate(F)
