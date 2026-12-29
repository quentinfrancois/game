# place la tête sur le corps et regarde
import numpy as np
b=np.load('corps.npz');t=np.load('t1.npz');v=t['v'].astype(float);a=np.radians(7);dos=np.clip((v[:,1]-.2)/.8,0,1);tt=np.clip((-1.7-v[:,2])/1.5,0,1);tt=tt*tt*(3-2*tt);v[:,1]-=dos*tt*1.75;v=v@np.array([[1,0,0],[0,np.cos(a),-np.sin(a)],[0,np.sin(a),np.cos(a)]]).T
s=.053;OR=np.array([0,-.030,1.690]);z0=v[:,2].copy();k=np.ones(len(v),bool);k&=~((z0<-2.75)&(np.abs(v[:,0])>1.35));k&=~((z0<-3.05)&(t['v'][:,1]>.2));v=v*s+OR
f=t['f'];f=f[k[f].all(1)];np.savez('t2.npz',v=v.astype('f4'),f=f,c=t['c'],poil=t['poil'],oeil=t['oeil'])
V=b['v'];h=(V[:,2]<1.60)|(np.hypot(V[:,0],V[:,1]-.02)>.10);h=b['te']<.62;F=b['f'];np.savez('b2.npz',c=np.load('coul.npz')['c'],v=V,f=F[h[F].all(1)])
