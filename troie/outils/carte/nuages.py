# des cumulus vus de haut, éclairés par le soleil bas : densité en volume, ombre portée dans le nuage, tuile qui se répète. rouge = lumière, vert = opacité
import numpy as np, cv2, sys
from scipy.spatial import cKDTree
from scipy.ndimage import zoom, gaussian_filter as gf
N=1024; Z=44; rng=np.random.default_rng(11)
def perlin(n,m,s):
    r=np.random.default_rng(s).random((m,m),np.float32); r=np.pad(r,((2,3),(2,3)),'wrap'); g=cv2.resize(r,((m+5)*(n//m),)*2,interpolation=cv2.INTER_CUBIC); k=2*(n//m)+(n//m)//2; return g[k:k+n,k:k+n]
def worley(n,nz,c,cz,s):
    r=np.random.default_rng(s); gx,gy,gz=np.meshgrid(np.arange(c),np.arange(c),np.arange(-1,cz+1),indexing='ij'); P=(np.stack([gx,gy,gz],-1).reshape(-1,3)+r.random((c*c*(cz+2),3)))/np.array([c,c,c]); 
    Q=np.concatenate([P+np.array([a,b,0]) for a in (-1,0,1) for b in (-1,0,1)]); Q=Q[(Q[:,0]>-.3)&(Q[:,0]<1.3)&(Q[:,1]>-.3)&(Q[:,1]<1.3)]; t=cKDTree(Q); y,x,z=np.meshgrid((np.arange(n)+.5)/n,(np.arange(n)+.5)/n,(np.arange(nz)+.5)/nz*cz/c,indexing='ij'); d,_=t.query(np.stack([y,x,z],-1).reshape(-1,3).astype(np.float32),workers=2); return np.clip(1-d.reshape(n,n,nz)*c,0,1).astype(np.float32)
cov=.34*perlin(N,4,21)+.30*perlin(N,8,2)+.24*perlin(N,16,3)+.12*perlin(N,32,4); cov=(cov-cov.mean())/cov.std()
w1=worley(256,Z,22,3,1); w2=worley(256,Z,20,5,2); w3=worley(256,Z,22,10,3)  # grosses masses, bourgeons, frise
W1=np.stack([cv2.resize(np.pad(w1[...,k],2,'wrap'),(N+16,N+16),interpolation=cv2.INTER_CUBIC)[8:-8,8:-8] for k in range(Z)],-1)
W2=np.tile(np.stack([cv2.resize(np.pad(w2[...,k],2,'wrap'),(N//2+8,)*2,interpolation=cv2.INTER_CUBIC)[4:-4,4:-4] for k in range(Z)],-1),(2,2,1))
W3=np.tile(w3,(4,4,1)); print(W1.shape,W2.shape,W3.shape)
z=(np.arange(Z)+.5)/Z; D=np.zeros((Z,N,N),np.float32)
for k in range(Z):
    haut=np.clip(.10+.42*np.clip(cov-.15,0,2),0,1); p=np.clip(1-(z[k]/np.maximum(haut,.02))**2.2,0,1)*np.clip(z[k]/.05,0,1); b=(cov-.55)*.50+.62*(W1[...,k]-.45); d=b+.35*p-.20; d=d-(1-W2[...,k])*.42-(1-W3[...,k])*.24+.18; D[k]=np.clip(d*3.2,0,1)*np.clip(p*6,0,1)
print('densite',D.mean())
def dec(a,dy,dx):
    M=np.float32([[1,0,dx],[0,1,dy]]); return cv2.warpAffine(a,M,(N,N),flags=cv2.INTER_LINEAR,borderMode=cv2.BORDER_WRAP)
pas=2.6   # pixels par tranche
sig=.17; L=np.zeros_like(D); T=np.zeros((N,N),np.float32); sx,sy=-1.25,-.50   # le soleil vient de l'ouest-nord-ouest
for k in range(Z-1,-1,-1): L[k]=T; T=dec(T+D[k]*sig*pas*.36,-sy*pas,-sx*pas)
A=np.zeros((N,N),np.float32); C=np.zeros((N,N),np.float32); vy=np.tan(np.radians(36))
for k in range(Z-1,-1,-1):
    s=-z[k]*Z*pas*vy; d=dec(D[k],s,0); l=dec(L[k],s,0); lu=.62*np.exp(-l*.8)+.38*np.exp(-l*.16); lu=lu*.80+.20*(.35+.65*z[k]); a=1-np.exp(-d*sig*pas*1.1); C+=(1-A)*a*lu; A+=(1-A)*a
lum=np.where(A>.003,C/np.maximum(A,.003),.5); lum=np.clip((lum-.18)/.72,0,1); 
np.save('nu/nuages.npy',np.stack([lum,A],-1)); print('couvert',(A>.3).mean(),np.percentile(lum[A>.3],[2,50,98]))
fond=np.array([.16,.13,.09])[None,None]*np.ones((N,N,1)); co=np.array([.36,.40,.50])*(1-lum[...,None])+np.array([1.,.90,.74])*lum[...,None]; im=fond*(1-A[...,None])+co*A[...,None]; cv2.imwrite('nu/apercu.jpg',(np.clip(np.tile(im,(1,1,1)),0,1)**.85*255)[...,::-1].astype(np.uint8))
# bleu : seuil d'apparition de chaque nuage entier (les gros seulement aux confins)
from scipy.ndimage import label, distance_transform_edt
def seuils(A):
    B=np.tile(A,(2,2)); lb,n=label(B>.04); t=np.bincount(lb.ravel()); r=np.random.default_rng(5).random(n+1); s=np.clip(.12+.55*r+.55*np.clip(np.log(np.maximum(t,1)/900)/4.5,0,1),0,.97); s[t<60]=.95
    # la tuile se répète : on garde, pour chaque pixel, le morceau le plus entier
    S=s[lb]; T=t[lb].astype(np.float64); o=np.zeros((N,N)); m=np.full((N,N),-1.)
    for a in (0,N):
        for b in (0,N): q=T[a:a+N,b:b+N]; k=q>m; o[k]=S[a:a+N,b:b+N][k]; m[k]=q[k]
    vide=A<=.04; i=distance_transform_edt(vide,return_distances=False,return_indices=True); return o[tuple(i)]
S=seuils(A); im=np.stack([S,np.clip(A,0,1),lum],-1); L_=lum.copy(); i=distance_transform_edt(A<.05,return_distances=False,return_indices=True); im[...,2]=gf(L_[tuple(i)],.8); cv2.imwrite(__import__('os').environ['TROIE']+'/monde/nuages.webp',(im*255).round().astype(np.uint8),[cv2.IMWRITE_WEBP_QUALITY,92]); print('ecrit')
