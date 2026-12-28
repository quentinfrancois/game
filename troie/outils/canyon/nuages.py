# une nappe de nuages raccordable : densité et lumière
import numpy as np,sys
from PIL import Image
from scipy.ndimage import map_coordinates,gaussian_filter
N=1024;r=np.random.default_rng(int(sys.argv[2]) if len(sys.argv)>2 else 4)
fx=np.fft.fftfreq(N)[:,None]*N;fy=np.fft.fftfreq(N)[None]*N
def champ(b,ax=1.,lo=2.):
    k=np.hypot(fx*ax,fy/ax);s=np.where(k<lo,0,np.maximum(k,1e-3)**(-b));w=np.fft.fft2(r.standard_normal((N,N)));x=np.real(np.fft.ifft2(w*s));return (x-x.mean())/x.std()
def lire(f,u,v): return map_coordinates(f,[u%N,v%N],order=1,mode='grid-wrap')
I,J=np.meshgrid(np.arange(N),np.arange(N),indexing='ij')
wx,wy=champ(2.6)*26,champ(2.6)*26;g=lire(champ(1.95,1.25),I+wx,J+wy);m=champ(3.0,1.,1.)
d=g*.62+m*.75+.16*lire(champ(1.15),I+wx*1.5,J+wy*1.5);d=np.clip((d-.10)/1.5,0,1);d=d*d*(3-2*d)
q=np.zeros_like(d)
for k in range(1,15): q+=np.roll(gaussian_filter(d,1+k*.35,mode='wrap'),(int(k*2.6),int(k*2.2)),(0,1))
l=np.exp(-q/14*2.3)*.75+.25*np.clip(d-gaussian_filter(d,5,mode='wrap')+.5,0,1)
l=(l-l.min())/(np.ptp(l));Image.fromarray(np.dstack([(d*255).astype(np.uint8),(l*255).astype(np.uint8),((d*.5+l*.5)*255).astype(np.uint8)])).save(sys.argv[1],quality=80,method=6)
