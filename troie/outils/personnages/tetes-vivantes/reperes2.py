import sys;sys.path.insert(0,'/tmp/mh2');sys.path.insert(0,'/tmp/tete3d')
from base2 import *;from reperer import outils,lire
b=dict(np.load('/tmp/mh2/base.npz'));x=b['x'];F=tri(b['f']);E_=np.r_[tri(b['g_helper-l-eye']),tri(b['g_helper-r-eye'])];h=(x[F][:,:,1].min(1)>1.40)&(abs(x[F][:,:,0]).max(1)<.14);T=np.r_[F[h],E_];nc=h.sum();N=1000;E=2600.;cy=1.64
# couleurs d'essai : peau, lèvres, sourcils, iris
col=np.ones((len(x),3))*[.80,.60,.50];P=np.c_[N/2+x[:,0]*E,N/2-(x[:,1]-cy)*E];t,B,Z=raster(P,T,N,z=x[:,2]);pos=interp(t,B,T,x);n=interp(t,B,T,normales(x,T));n/=np.linalg.norm(n,axis=-1,keepdims=True)+1e-9;im=interp(t,B,T,col)
oe=t>=nc
for g in('l','r'):
    q=x[np.unique(b[f'g_helper-{g}-eye'])];c=(q.min(0)+q.max(0))/2;r=np.hypot(pos[...,0]-c[0],pos[...,1]-c[1]);im[oe&(r<.016)]=[.9,.88,.86];im[oe&(r<.0062)]=[.25,.17,.12];im[oe&(r<.0026)]=.02;print(g,c.round(4),(q.max(0)-q.min(0)).round(4)/2)
l=(abs(pos[...,0])/.027)**2+((pos[...,1]-1.6075)/.0095)**2<1;im[l&~oe]=[.62,.30,.28]
s=(abs(pos[...,1]-1.6965+np.clip(abs(pos[...,0])-.040,0,1)*.35)<.0030)&(abs(pos[...,0])>.014)&(abs(pos[...,0])<.056)&(pos[...,2]>.03);im[s]=[.20,.13,.10]
im=im*np.clip(.45+.65*(n@np.array([.25,.35,.9])),0,1.3)[...,None];im[t<0]=.25;I=Image.fromarray((np.clip(im,0,1)**(1/2.2)*255).astype('u1'));f,_=outils();r=lire(f,I);l=r[0];a=np.asarray(I).copy()
for u in l:a[int(u[1])-1:int(u[1])+2,int(u[0])-1:int(u[0])+2]=[0,255,0]
Image.fromarray(np.hstack([np.asarray(I),a])[150:900]).save('/tmp/vues/Z.jpg')
X,Y=l[:,0],l[:,1];zz=np.where(Z<-1e8,np.nan,Z);xi,yi=np.clip(X.astype(int),0,N-1),np.clip(Y.astype(int),0,N-1);z=zz[yi,xi];ok=np.isfinite(z);q=np.c_[(X-N/2)/E,cy-(Y-N/2)/E,np.where(ok,z,0)];np.savez('/tmp/mh2/reperes.npz',q=q,ok=ok);print(ok.sum(),q[[1,152,10,33,263,61,291,13,14,0,17,468,473]].round(4).tolist())
