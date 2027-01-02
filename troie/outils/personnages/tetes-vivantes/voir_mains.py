import sys;sys.path[:0]=['/tmp/mh2','/tmp/tete3d','/home/user/game/troie/outils/personnages']
import numpy as np;from PIL import Image;from base2 import tri
z=np.load('/tmp/mh2/'+(sys.argv[1] if len(sys.argv)>1 else 'base.npz'));x=z['x'].astype(float);f=tri(z['f']);R=[];om=z['ombre_m'] if 'ombre_m' in z.files else np.ones(len(x));ro_=z['rose_m'] if 'rose_m' in z.files else 0*om
from outils3d import normales
def rendre(x,F,R_,c,s=2600,N=520):
    p=(x-c)@R_.T;n=normales(x,F)@R_.T;zb=np.full((N,N),-9.);im=np.ones((N,N,3))*.93
    for t in F:
        q=p[t]*[s,-s,1]+[N/2,N/2,0];a=np.floor(q[:,:2].min(0)).astype(int).clip(0,N-1);b=np.ceil(q[:,:2].max(0)).astype(int).clip(0,N-1)
        if (b<=a).any():continue
        X,Y=np.meshgrid(np.arange(a[0],b[0]+1),np.arange(a[1],b[1]+1));d=(q[1,1]-q[2,1])*(q[0,0]-q[2,0])+(q[2,0]-q[1,0])*(q[0,1]-q[2,1])
        if abs(d)<1e-9:continue
        u=((q[1,1]-q[2,1])*(X-q[2,0])+(q[2,0]-q[1,0])*(Y-q[2,1]))/d;v=((q[2,1]-q[0,1])*(X-q[2,0])+(q[0,0]-q[2,0])*(Y-q[2,1]))/d;w=1-u-v;k=(u>=-1e-6)&(v>=-1e-6)&(w>=-1e-6);zz=u*q[0,2]+v*q[1,2]+w*q[2,2];k&=zz>zb[Y,X]
        nn=u[...,None]*n[t[0]]+v[...,None]*n[t[1]]+w[...,None]*n[t[2]];nn/=np.linalg.norm(nn,axis=-1,keepdims=True)+1e-9;l=.30+.65*np.clip(nn@np.array([-.45,.6,.66]),0,1)+.12*(1-abs(nn[...,2]))
        zb[Y[k],X[k]]=zz[k];oo=u*om[t[0]]+v*om[t[1]]+w*om[t[2]];rr=u*ro_[t[0]]+v*ro_[t[1]]+w*ro_[t[2]];im[Y[k],X[k]]=((l*(.35+.65*oo))[...,None]*np.array([.93,.74,.63])*(1-rr[...,None]*np.array([0,.20,.18])))[k]
    return (np.clip(im,0,1)*255).astype('u1')
for sg in(1,-1):
    w=z['w'][:,9 if sg>0 else 13]>.02;k=w[f].all(1);F=f[k];c=np.array([sg*.715,1.392,-.035])
    # repère : x de l'image, y vers le haut (le bras pend : les doigts vers le bas), z vers l'œil
    for dos in((0,1,0),(0,0,1),(0,-1,0)):
        ze=np.array(dos,float);ye=np.array([-sg,0,0.]);xe=np.cross(ye,ze);R.append(rendre(x,F,np.stack([xe,ye,ze]),c))
Image.fromarray(np.vstack([np.hstack(R[:3]),np.hstack(R[3:])])).save('/tmp/vues/MA.jpg',quality=90)
