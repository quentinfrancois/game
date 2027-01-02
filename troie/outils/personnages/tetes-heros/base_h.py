# base_h.py : le corps d'homme du jeu (MakeHuman, CC0), entier, avec yeux, dents, langue et unités du visage ; et ses repères, portés par les mêmes facettes que ceux du corps de femme
import sys;sys.path[:0]=['/tmp/mh2','/tmp/tete3d','/home/user/game/troie/outils/personnages']
import numpy as np,corps as C;from base2 import *
src=open('/home/user/game/troie/outils/personnages/corps.py').read().split("if __name__=='__main__':")[1]
E_={}
for l in src.split('\n'):
    x=l.strip()
    if x.startswith('dF='):exec('dF='+x[3:])
    if x.startswith('dH='):exec('dH='+x[3:])
    if x.startswith("H=corps('h'"):exec('H=C.'+x[2:].replace("},dH","},**{f'{c}-ear-{k}':a for c in 'lr' for k,a in (('wing-decr',.9),('scale-decr',.35))}),dH").replace("corps('h',{","corps('h',dict({"))
B=H;G=groupes();x=B['tout'];N=len(x);U={}
import os
for f in sorted(os.listdir(FU)):U[f[:-7]]=(unite(f[:-7],N)*B['k']).astype('f4')
np.savez_compressed('/tmp/mh4/base.npz',x=x,w=B['poids'],f=B['f'],ft=B['ft'],vt=B['vt'],**{'g_'+k:v for k,v in G.items()},**{'u_'+k:v for k,v in U.items()})
# les repères : la facette la plus proche, et la place dedans
b=dict(np.load('/tmp/mh2/base.npz'));R=np.load('/tmp/mh2/reperes.npz');q=R['q'].astype(float);ok=R['ok'];F=np.r_[tri(b['f']),tri(b['g_helper-l-eye']),tri(b['g_helper-r-eye'])];X=b['x'].astype(float);h=(X[F][:,:,1].min(1)>1.40)&(abs(X[F][:,:,0]).max(1)<.14);F=F[h];Q=np.zeros_like(q)
A,B_,C_=X[F[:,0]],X[F[:,1]],X[F[:,2]];u=B_-A;v=C_-A;n=np.cross(u,v);nn=(n*n).sum(1)
for i in np.where(ok)[0]:
    p=q[i]-A;d=(p*n).sum(1);c2=(np.cross(u,p)*n).sum(1)/nn;c1=(np.cross(p,v)*n).sum(1)/nn;a=np.clip(c1,0,1);e=np.clip(c2,0,1);s=np.maximum(a+e,1);a/=s;e/=s;D=np.linalg.norm(p-a[:,None]*u-e[:,None]*v,axis=1);k=D.argmin();Q[i]=x[F[k]].T@np.array([1-a[k]-e[k],a[k],e[k]])
Q[~ok]=0;np.savez('/tmp/mh4/reperes.npz',q=Q.astype('f4'),ok=ok);print(N,x[:,1].max(),Q[[1,152,10,33,263,61,291,13,14]].round(4).tolist(),H.keys())
h=np.load('/tmp/pj/h.npz') if os.path.exists('/tmp/pj/h.npz') else None
if h is not None:print('corps du jeu',h['v'].shape,np.abs(h['v']-B['v'] if h['v'].shape==B['v'].shape else 9).max())
