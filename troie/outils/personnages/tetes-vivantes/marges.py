import sys;sys.path.insert(0,'/tmp/mh2');sys.path.insert(0,'/tmp/tete3d')
from tete2 import *;from outils3d import raster;from scipy.ndimage import binary_dilation as dil
x=B['x'];F=tri(B['f']);h=(x[F]-[0,1.674,.05]);F=F[(abs(h)<[.06,.03,.05]).all((1,2))];U=B['u_eyeBlinkLeft']+B['u_eyeBlinkRight'];O=np.r_[tri(B['g_helper-l-eye']),tri(B['g_helper-r-eye'])];T=np.r_[F,O];N=3000;E=24000.
R={}
for s,g in((1,OL),(-1,OR_)):
    c=(x[g].min(0)+x[g].max(0))/2;P=np.c_[N/2+(x[:,0]-c[0])*E,N/2-(x[:,1]-c[1])*E];t,Bc,Z=raster(P,T,N,z=x[:,2]);o=t>=len(F);b=dil(o,iterations=2)&~o&(t>=0);yy,xx=np.where(b);ids=set()
    for a,d in zip(yy,xx):
        f=T[t[a,d]];q=P[f]-[d+.5,a+.5];ids.add(int(f[np.linalg.norm(q,axis=1).argmin()]))
    k=np.array(sorted(ids));k=k[np.linalg.norm(x[k]-c,axis=1)<.020];an=np.arctan2(x[k,1]-c[1],(x[k,0]-c[0])*s);d=U[k,1]*1000
    k=k[np.argsort(an)];bas=k[(U[k,1]>=-.0012)];haut=k[U[k,1]<-.0012];haut=haut[np.argsort(x[haut,0])];bas=bas[np.linalg.norm(x[bas]-c,axis=1)>.0161];bas=bas[np.argsort(x[bas,0])];print(s,len(k),len(haut),len(bas),np.round(U[k,1]*1000,1).tolist(),np.round(np.linalg.norm(x[k]-c,axis=1)*1000,1).tolist())
    # un seul rang de points par paupière
    def rang(k,haut):
        o=[];k=k[np.argsort(x[k,0])]
        for i in k:
            if o and abs(x[i,0]-x[o[-1],0])<.0011:
                a=o[-1];o[-1]=i if (x[i,1]<x[a,1])==haut else a
            else:o.append(i)
        return np.array(o)
    haut=rang(haut,True);bas=rang(bas,False);print(len(haut),len(bas))
    R[f'h{s}']=haut;R[f'b{s}']=bas
np.savez('/tmp/mh2/marges.npz',**R)
