# les sabots fendus et leur long poil, côté gauche ; le droit est son miroir. Repère du jeu.
import numpy as np
from skimage.measure import marching_cubes
from poil import *
from tau2f import sub,adoucir
P=.0034;lo=np.array([-.07,-.012,-.26]);hi=np.array([.25,.33,.19]);n=np.ceil((hi-lo)/P).astype(int);X,Y,Z=np.meshgrid(*[lo[i]+P*np.arange(n[i]) for i in range(3)],indexing='ij');cx=.0906
def smin(a,b,k):h=np.clip(.5+.5*(b-a)/k,0,1);return b+(a-b)*h-k*h*(1-h)
def smax(a,b,k):return -smin(-a,-b,k)
def cone(a,b,ra,rb,ex=1.,ez=1.):
    a=np.array(a,float);b=np.array(b,float);x,y,z=(X-a[0])/ex,Y-a[1],(Z-a[2])/ez;d=(b-a)/np.array([ex,1,ez]);t=np.clip((x*d[0]+y*d[1]+z*d[2])/(d@d),0,1);return (np.sqrt((x-d[0]*t)**2+(y-d[1]*t)**2+(z-d[2]*t)**2)-(ra+(rb-ra)*t))*min(ex,ez)
def ell(c,r):x,y,z=X-c[0],Y-c[1],Z-c[2];a=np.sqrt((x/r[0])**2+(y/r[1])**2+(z/r[2])**2);b=np.sqrt((x/r[0]**2)**2+(y/r[1]**2)**2+(z/r[2]**2)**2);return a*(a-1)/np.maximum(b,1e-6)
O=None
for s in(-1,1):
    d=cone((cx+s*.040,.000,.040),(cx+s*.027,.100,-.030),.058,.047,ex=.86,ez=1.30);d=smin(d,ell((cx+s*.034,.012,.108),(.034,.050,.060)),.03);d=smax(d,-(np.abs(X-cx)*1.-.0035-.02*np.maximum(0,.02-Y)),.010);O=d if O is None else np.minimum(O,d)
O=smax(O,-(Y-.002),.006)
E=np.minimum(ell((cx-.040,.092,-.140),(.018,.030,.020)),ell((cx+.040,.092,-.140),(.018,.030,.020)));O=np.minimum(O,E)      # ergots
J=cone((cx,.40,-.062),(cx,.200,-.078),.060,.066);J=smin(J,cone((cx,.200,-.078),(cx,.105,-.045),.066,.088),.03);D=np.minimum(O,J)
v,f,_,_=marching_cubes(D,0,spacing=(P,)*3);v=v+lo;v,f=sub(v,f);v,A,dg=adoucir(v,f,2);n=normales(v,f)
if (n*(v-[cx,.12,-.03])).sum(1).mean()<0:n=-n
if ((np.cross(v[f[:,1]]-v[f[:,0]],v[f[:,2]]-v[f[:,0]])*n[f[:,0]]).sum(1)).mean()<0:f=f[:,::-1]
from scipy.interpolate import RegularGridInterpolator as RG
ax=[lo[i]+P*np.arange(k) for i,k in enumerate(O.shape)];dO=RG(ax,O,bounds_error=False,fill_value=1)(v);dJ=RG(ax,J,bounds_error=False,fill_value=1)(v);corne=co(.002,-.001,dO-dJ);p=1-corne;x,y,z=v.T
def sens(q,N):d=np.c_[(q[:,0]-cx)*2.2,0*q[:,0]-1,(q[:,2]+.06)*1.6];a=.42*bruit3(q*36,2);return d*np.cos(a)[:,None]+np.cross(N,d)*np.sin(a)[:,None]
T=cKDTree(v);m=p>.02;me=coucher(v,n,sens,.0125,.060,9,1,m,T);br=coucher(v,n,sens,.0042,.036,9,2,m,T);fi=coucher(v,n,sens,.0021,.020,8,3,m,T)
bas=co(.24,.12,y);h=p*((.0052+.0060*bas)*np.clip(me*.55+.35*(1-np.minimum(abs(me)*1.1,1)),-1.2,1.3)+.0030*br+.0011*fi+.004+.006*bas)
an=grains(np.c_[x*.4,y*1.,z*.4],.0052,6);st=grains(np.c_[x,y*.08,z],.0035,7);h+=corne*(.0011*an+.0009*st-.0016*co(.35,.7,grains(v,.02,8)));h=h*co(.35,.27,y)-.020*co(.26,.345,y);w=v+n*h[:,None]
C=np.array([.046,.028,.019])*np.clip(1+.8*(.42*br+.3*fi+.35*me),.3,2.4)[:,None];K=np.array([.075,.062,.050])*np.clip(1+.35*an+.30*st,.4,1.8)[:,None];boue=co(.055,.0,y+.02*grains(v,.03,3))[:,None];K=K*(1-.6*boue)+np.array([.11,.085,.055])*.6*boue;C=C*(1-corne[:,None])+K*corne[:,None]
l=w.copy()
for _ in range(10):l=l+.6*((A@l)/dg-l)
C=C*np.clip(1+((w-l)*n).sum(1)/.0022*.55,.28,1.7)[:,None];k=w[f][:,:,1].min(1)<.36;f=f[k]
np.savez('sabot.npz',v=w.astype('f4'),lisse=v.astype('f4'),f=f,c=np.clip(C,.002,1).astype('f4'),m=(.80*p+.60*corne).astype('f4'));print(len(v),len(f))
