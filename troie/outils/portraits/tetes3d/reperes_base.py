# repères du visage sur les têtes du jeu : on les dessine de face, on y cherche les 478 points, on les remet en 3D → r/base-<k>.npz
import sys;sys.path.insert(0,'/tmp/tete3d')
from bases import *;from outils3d import *;from reperer import outils,lire
from PIL import Image
f,s=outils();N=1000;E=2600.
for k in sys.argv[1:]:
    b=base(k);p,F=b['p'],b['i'][0];cy=1.66 if b['rig']=='h' else 1.62;P=np.c_[N/2+p[:,0]*E,N/2-(p[:,1]-cy)*E];T_,Bc,Z=raster(P,F,N,z=p[:,2]);uv=interp(T_,Bc,F,b['t'][:,:2]/65535.);tex=np.asarray(Image.open(D+f'tetes/{k}-peau.webp').convert('RGB')).astype('f4');H=tex.shape[0]
    im=bil(tex,uv[...,0]*H,uv[...,1]*H);n=interp(T_,Bc,F,b['n'])@np.array([.3,.35,.88]);im=im*np.clip(.55+.6*n,0,1.3)[...,None]*1.25;im[T_<0]=60;I=Image.fromarray(np.clip(im,0,255).astype('u1'));r=lire(f,I);I.save(f'/tmp/tete3d/r/base-{k}.jpg')
    if r is None:print(k,'rien');continue
    l=r[0];x,y=l[:,0],l[:,1];zz=np.where(Z<-1e8,np.nan,Z);xi,yi=np.clip(x.astype(int),0,N-1),np.clip(y.astype(int),0,N-1);z=zz[yi,xi];ok=np.isfinite(z);q=np.c_[(x-N/2)/E,cy-(y-N/2)/E,np.where(ok,z,0)];np.savez(f'/tmp/tete3d/r/base-{k}.npz',q=q,ok=ok,l=l);print(k,ok.sum(),np.round(q[[1,152,33,263,468,473]],3).tolist())
