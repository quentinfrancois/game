# le corps du Minotaure : la même sculpture, une peau plus sombre, et du poil sur la nuque, le dos, les avant-bras et les jambes
import numpy as np,time
from scipy.spatial import cKDTree
from poil import *
t0=time.time();q=np.load('b2.npz');V=q['v'].astype(float);f=q['f'];u=np.unique(f);r=np.full(len(V),-1);r[u]=np.arange(len(u));f=r[f];V=V[u];C=q['c'][u].astype(float);v=np.c_[V[:,0],V[:,2],-V[:,1]];n=normales(v,f);x,y,z=v.T;ax=abs(x);b0=np.load('bas0.npz');W=b0['w'][cKDTree(b0['v']).query(v)[1]]
bras=W[:,7:10].sum(1)+W[:,11:14].sum(1);jam=W[:,14:].sum(1);tr=np.clip(1-bras-jam,0,1);g=bruit3(v*17,4)*.05
dos=co(.02,-.06,z+g*.4)*co(1.10,1.34,y+g+.10*co(.18,.0,ax))+co(1.30,1.44,y+g)*co(.33,.20,ax);ep=co(.24,.34,ax)*0
av=co(.50,.60,ax+g)*co(-.55,.15,n[:,1]*.9-n[:,2]*.5)*co(.70,.67,ax);bh=co(.20,.26,ax)*co(.46,.34,ax+g)*co(.0,.7,n[:,1])*.9
mo=co(.60,.42,y+g)*(jam>.5);ve=co(.055,.02,ax+g*.5)*co(.0,.05,z)*co(.98,1.03,y)*co(1.50,1.44,y)*.55+co(.20,.05,ax+g)*co(1.26,1.33,y+g)*co(1.50,1.44,y)*co(0,.05,z)*.8
p=np.clip(np.maximum.reduce([dos*(tr+bras*.8),av*(bras>.5),bh*(bras>.3),mo,ve*(tr>.5)]),0,1);L=np.clip(.35+.65*np.maximum(co(1.24,1.42,y)*(tr>.3),co(.50,.28,y)),0,1)
def sens(P_,N):
    a=abs(P_[:,0]);B=(a>.24)&(P_[:,1]>1.2);d=np.where(B[:,None],np.c_[np.sign(P_[:,0]),0*a-.30,0*a-.15],np.c_[P_[:,0]*.5*(P_[:,1]>.9),0*a-1,0*a-.05]);t=(.35+.35*(P_[:,1]>1.2))*bruit3(P_*26,2);return d*np.cos(t)[:,None]+np.cross(N,d)*np.sin(t)[:,None]
T=cKDTree(v);m=p>.02;me=coucher(v,n,sens,.0125,.048,8,1,m,T);br=coucher(v,n,sens,.0042,.030,8,2,m,T);fi=coucher(v,n,sens,.0021,.018,7,3,m,T);print(m.sum(),time.time()-t0)
h=p*(L*.0062*np.clip(me*.55+.35*(1-np.minimum(abs(me)*1.1,1)),-1.2,1.3)+(.0012+.0016*L)*br+.0009*fi+.0012+.003*L);w=v+n*h[:,None]
C=C*np.array([.50,.43,.38]);C*=np.clip(1-.10*bruit3(v*9,7),.7,1.2)[:,None];pc=co(.12,.62,p+.10*br)[:,None];F=np.array([.050,.030,.020])*np.clip(1+.8*(.42*br+.3*fi+.35*me),.3,2.4)[:,None];C=C*(1-pc)+F*pc
from scipy.sparse import coo_matrix
E=np.concatenate([f[:,[0,1]],f[:,[1,2]],f[:,[2,0]]]);A=coo_matrix((np.ones(len(E)*2),(np.r_[E[:,0],E[:,1]],np.r_[E[:,1],E[:,0]])),(len(v),)*2).tocsr();A.data[:]=1;dg=np.maximum(np.asarray(A.sum(1)).ravel(),1)[:,None];l=w.copy()
for _ in range(8):l=l+.6*((A@l)/dg-l)
C=C*(1+pc*(np.clip(1+((w-l)*n).sum(1)/.0018*.5,.30,1.7)[:,None]-1));k=(w[f][:,:,1].max(1)>.13);f=f[k]
np.savez('corpsM.npz',v=np.c_[w[:,0],-w[:,2],w[:,1]].astype('f4'),f=f,c=np.clip(C,.002,1).astype('f4'),m=(.52*(1-pc[:,0])+.80*pc[:,0]).astype('f4'));print('fini',time.time()-t0)
