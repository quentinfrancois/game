# le corps d'homme ramené à la taille et à la place de la tête des femmes : tous les outils de la tête servent tels quels ; (k, t) ramène ensuite à l'homme
import numpy as np
b=dict(np.load('/tmp/mh4/base.npz'));q=np.load('/tmp/mh4/reperes.npz');f=np.load('/tmp/mh2/reperes.npz');ok=q['ok']&f['ok'];ok[468:]=False
OV=[10,338,297,332,284,251,389,356,454,323,361,288,397,365,379,378,400,377,152,148,176,149,150,136,172,58,132,93,234,127,162,21,54,103,67,109];ok[OV]=False
a,c=q['q'][ok].astype(float),f['q'][ok].astype(float);a0,c0=a.mean(0),c.mean(0);k=np.linalg.norm(c-c0)/np.linalg.norm(a-a0);k=1.0*k;t=c0-k*a0;t[0]=0
for n in b:
    if n=='x':b[n]=(b[n]*k+t).astype('f4')
    elif n.startswith('u_'):b[n]=(b[n]*k).astype('f4')
np.savez_compressed('/tmp/mh4/b2.npz',**b,k=k,t=t);Q=q['q']*k+t;np.savez('/tmp/mh4/r2.npz',q=Q.astype('f4'),ok=q['ok']);print('k',k,'t',t,np.abs(Q[ok]-f['q'][ok]).mean(0),'y 1.452 ->',(1.452-t[1])/k,'crane',b['x'][np.unique(b['f'])][:,1].max())
