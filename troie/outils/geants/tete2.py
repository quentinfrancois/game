import numpy as np,time
from scipy.spatial import cKDTree
from skimage.measure import marching_cubes
exec(open('/tmp/ge/tete1.py').read().split("best=[]")[0]);C=np.array([1.3,0,31.2]);best=[]
exec("def carte"+open('/tmp/ge/tete1.py').read().split("def carte")[1].split("for yaw")[0])
for yaw in np.arange(-12,-5.9,1):
    for roll in np.arange(-4,4.1,1):
        D=carte(prof(yaw,0,roll));n=D.shape[0]
        for c in range(-9,-1):
            m=n//2+c;w=26;a=D[34:90,m-w:m];b=D[34:90,m:m+w][:,::-1];g=(a>-8)&(b>-8);best.append((np.abs(a-b)[g].clip(0,.6).mean(),yaw,roll,c*.05))
best.sort();print(best[:3]);_,yaw,roll,c0=best[0];R=prof(yaw,0,roll);t0=time.time()
V=d['v'].astype(float);F=d['f'];
a=np.cross(V[F[:,1]]-V[F[:,0]],V[F[:,2]]-V[F[:,0]]);N=np.zeros_like(V)
for q in range(3):
    for c in range(3):N[:,c]+=np.bincount(F[:,q],a[:,c],len(V))
N/=np.linalg.norm(N,axis=1,keepdims=True)+1e-12;V=V[k];N=N[k]
W=(V-C)@R.T-[c0,0,0];Nw=N@R.T;g=W[:,0]>-.25;W=W[g];Nw=Nw[g];T=cKDTree(W)
P=.021;xs=np.arange(0,3.55,P);ys=np.arange(-4.0,3.6,P);zs=np.arange(-3.7,3.3,P);print(len(xs),len(ys),len(zs))
# grille grossière d'abord, puis seulement la bande proche de la peau
def sdf(p):
    dd,i=T.query(p,k=4,workers=-1);u=p[:,None]-W[i];w=1/(dd+1e-4)**2;s=((u*Nw[i]).sum(2)*w).sum(1)/w.sum(1);return np.where(dd[:,0]>.12,np.sign((u[:,0]*Nw[i[:,0]]).sum(1))*dd[:,0],s)
G=np.stack(np.meshgrid(xs[::4],ys[::4],zs[::4],indexing='ij'),-1);S=sdf(G.reshape(-1,3)).reshape(G.shape[:3]);print('gros',time.time()-t0)
from scipy.ndimage import zoom,gaussian_filter
from scipy.interpolate import RegularGridInterpolator as RG
I=RG((xs[::4],ys[::4],zs[::4]),S,bounds_error=False,fill_value=None);G=np.stack(np.meshgrid(xs,ys,zs,indexing='ij'),-1).reshape(-1,3);S=I(G);b=np.abs(S)<.22;S[b]=sdf(G[b]);S=S.reshape(len(xs),len(ys),len(zs)).astype('f4');print('fin',b.sum(),time.time()-t0)
np.savez('/tmp/ge/tsdf.npz',s=S,x=xs,y=ys,z=zs)
S2=np.concatenate([S[:0:-1],S]);S2=gaussian_filter(S2,.8);v,f,_,_=marching_cubes(S2,0,spacing=(P,P,P));v+=[-xs[-1],ys[0],zs[0]]
np.savez('/tmp/ge/t0.npz',v=np.c_[-v[:,0],-v[:,1],v[:,2]].astype('f4'),f=f.astype('i4'));print(v.shape,time.time()-t0)
