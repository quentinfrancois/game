import numpy as np
from scipy.spatial.distance import cdist
def raster(P,F,W,H=None,z=None):
    # P : sommets en pixels ; z : profondeur (le plus grand gagne) ; rend le triangle et les barycentriques de chaque pixel
    H=H or W;T=np.full((H,W),-1,'i4');B=np.zeros((H,W,3),'f4');Z=np.full((H,W),-1e9,'f4');z=np.zeros(len(P)) if z is None else z
    for k,(a,b,c) in enumerate(F):
        A,Bb,C=P[a],P[b],P[c];x0=max(0,int(np.floor(min(A[0],Bb[0],C[0])-.5)));x1=min(W-1,int(np.ceil(max(A[0],Bb[0],C[0])-.5)));y0=max(0,int(np.floor(min(A[1],Bb[1],C[1])-.5)));y1=min(H-1,int(np.ceil(max(A[1],Bb[1],C[1])-.5)))
        if x1<x0 or y1<y0:continue
        d=(Bb[0]-A[0])*(C[1]-A[1])-(C[0]-A[0])*(Bb[1]-A[1])
        if abs(d)<1e-9:continue
        X,Y=np.meshgrid(np.arange(x0,x1+1)+.5,np.arange(y0,y1+1)+.5);u=((X-A[0])*(C[1]-A[1])-(C[0]-A[0])*(Y-A[1]))/d;v=((Bb[0]-A[0])*(Y-A[1])-(X-A[0])*(Bb[1]-A[1]))/d;w=1-u-v;e=-1e-4;m=(u>=e)&(v>=e)&(w>=e)
        if not m.any():continue
        q=w*z[a]+u*z[b]+v*z[c];s=(slice(y0,y1+1),slice(x0,x1+1));m&=q>Z[s];Z[s][m]=q[m];T[s][m]=k;B[s][m]=np.stack([w,u,v],-1)[m]
    return T,B,Z
def interp(T,B,F,V):
    m=T>=0;o=np.zeros(T.shape+V.shape[1:],'f4');f=F[T[m]];o[m]=np.einsum('ij,ij...->i...',B[m],V[f]);return o
def normales(p,F,coudre=True):
    # normales douces ; les sommets confondus partagent la leur
    k=np.unique(np.round(p*20000).astype('i8'),axis=0,return_inverse=True)[1].ravel() if coudre else np.arange(len(p));n=np.zeros((k.max()+1,3));fn=np.cross(p[F[:,1]]-p[F[:,0]],p[F[:,2]]-p[F[:,0]])
    for i in range(3):np.add.at(n,k[F[:,i]],fn)
    n/=np.linalg.norm(n,axis=1,keepdims=True)+1e-12;return n[k]
class TPS:
    # déformation douce qui amène les points a sur les points b
    def __init__(s,a,b,lisse=0.,d=3):
        s.a=a;n=len(a);K=s.f(cdist(a,a),d)+np.eye(n)*lisse;P=np.c_[np.ones(n),a];M=np.zeros((n+a.shape[1]+1,)*2);M[:n,:n]=K;M[:n,n:]=P;M[n:,:n]=P.T;s.d=d;s.w=np.linalg.solve(M,np.r_[b,np.zeros((a.shape[1]+1,b.shape[1]))])
    @staticmethod
    def f(r,d):return -r if d==3 else np.where(r>1e-9,r*r*np.log(np.maximum(r,1e-9)),0)
    def __call__(s,x):
        o=np.empty((len(x),s.w.shape[1]))
        for i in range(0,len(x),20000):q=x[i:i+20000];o[i:i+20000]=np.c_[s.f(cdist(q,s.a),s.d),np.ones(len(q)),q]@s.w
        return o
def procruste(a,b,w=None):
    # similitude qui amène a sur b : b ≈ s·a·R + t
    w=np.ones(len(a)) if w is None else w;w=w/w.sum();ma,mb=w@a,w@b;A,Bb=a-ma,b-mb;U,S,V=np.linalg.svd((A*w[:,None]).T@Bb);D=np.diag([1,1,np.sign(np.linalg.det(U@V))]);R=U@D@V;s=(S*np.diag(D)).sum()/(w@(A*A).sum(1));return s,R,mb-s*ma@R
def lisser(u,a,b):t=np.clip((u-a)/(b-a),0,1);return t*t*(3-2*t)
def bil(im,x,y):
    # lecture d'une image flottante aux pixels (x, y)
    from scipy.ndimage import map_coordinates as mc
    im=im[...,None] if im.ndim==2 else im;return np.stack([mc(im[...,c],[y-.5,x-.5],order=1,mode='nearest') for c in range(im.shape[-1])],-1)
