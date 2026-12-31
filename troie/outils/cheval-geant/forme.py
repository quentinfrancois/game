# le volume du cheval : distance signée sur une grille d'un centième
import numpy as np, corps, json
from scipy.spatial import cKDTree
from scipy import ndimage as nd
H=.01;O=np.array([-.45,-.06,-1.0]);N=np.array([91,252,262])
Q=corps.pose(corps.m['clips']['idle']['start']);F=corps.F
Q[:,0]-=.012 # le milieu du corps
a,b,c=Q[F[:,0]],Q[F[:,1]],Q[F[:,2]];nf=np.cross(b-a,c-a);ar=np.linalg.norm(nf,axis=1);ok=ar>1e-10;a,b,c,nf,ar=a[ok],b[ok],c[ok],nf[ok]/ar[ok][:,None],ar[ok]/2
rng=np.random.default_rng(1);k=rng.choice(len(a),500000,p=ar/ar.sum());u,v=rng.random((2,500000));w=u+v>1;u[w]=1-u[w];v[w]=1-v[w]
S=a[k]+(b[k]-a[k])*u[:,None]+(c[k]-a[k])*v[:,None];n=nf[k]
S=np.r_[S,S*[-1,1,1]];n=np.r_[n,n*[-1,1,1]]  # les deux côtés à la fois
S,j=np.unique(np.round(S/.004).astype('i4'),axis=0,return_index=True);S=S*.004+0.;n=n[j]
Z=np.ones(N,bool);q=np.round((S-O)/H).astype(int);Z[tuple(q.T)]=False;d=nd.distance_transform_edt(Z)*H;pres=d<.045
G=np.stack(np.nonzero(pres),1)*H+O;T=cKDTree(S);dd,i=T.query(G,k=3,workers=4);d[pres]=dd[:,0];dehors=np.zeros(N,bool);dehors[pres]=((G[:,None]-S[i])*n[i]).sum(2).mean(1)>0
libre=d>.009;lab,_=nd.label(libre);ext=lab==lab[0,0,0];s=np.where(libre,np.where(ext,1,-1),np.where(dehors,1,-1))
D=d*s;D=nd.gaussian_filter(D,.8);np.save('sdf.npy',D.astype('f4'));print(D.min(),(D<0).sum()*H**3)
