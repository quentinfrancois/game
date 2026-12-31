# la carte finale : le rendu, les lieux repeints fondus dedans, l'étalonnage
import sys; sys.path.insert(0,'/tmp/w'); from voir import lire; from coudre import coudre; from geo import *; import cv2, json, os; from terrain import coller, terre
from scipy.ndimage import gaussian_filter as gf
LG=4096; HG=3072; src=sys.argv[1]; dst=sys.argv[2]; c=(coudre(src) if not src.endswith('.exr') else lire(src))*1.25; c=np.where(c>.6,.6+(1-np.exp(-(c-.6)/.4))*.4,c); o=(np.clip(c,0,1)**(1/2.2)*255).astype(np.float32); o=o if o.shape[1]==LG else cv2.resize(o,(LG,HG),interpolation=cv2.INTER_CUBIC)
ds=terre()
if os.path.isdir('tr'): o=coller(o,ds).astype(np.float32)
INF=json.load(open('cadres.json')); PL=json.load(open('places.json')); NE=json.load(open('nefs.json')); CR=json.load(open('crops.json')); CH=json.load(open('choix.json')) if len(sys.argv)<4 else {}
# les nefs restent telles que rendues
nef=np.zeros((HG,LG),np.float32)
for x,y,L in NE: u,v=image((x,y,.012)); cv2.circle(nef,(int(u*LG),int(v*HG)),int(L*347*.72),1.,-1)
nef=gf(nef,3)
RAY=dict(olympe=(.8,1.),charybde=(.62,.62),ceto=(.72,.6),rhodes=(.75,.8))
import os
for n,(u0,v0,du,dv) in INF.items():
    f=f"dc/{n}_{CH.get(n,3)}.png"
    if CH.get(n)==0 or not os.path.exists(f): continue
    a=cv2.imread(f)[...,::-1].astype(np.float32); w,h=int(round(du*LG)),int(round(dv*HG)); a=cv2.resize(a,(w,h),interpolation=cv2.INTER_AREA); i,j=int(round(u0*LG)),int(round(v0*HG)); w=min(w,LG-i); h=min(h,HG-j); a=a[:h,:w]; b=o[j:j+h,i:i+w]
    # mêmes tons que la carte, à grande échelle
    s=w/9; a=np.clip(a+np.stack([gf(b[...,k],s)-gf(a[...,k],s) for k in range(3)],-1)*.8,0,255)
    yy,xx=np.mgrid[0:h,0:w]; rx,ry=RAY.get(n,(.90,.90)); d=np.hypot((xx-w/2)/(w/2*rx),(yy-h/2)/(h/2*ry)); br=cv2.resize(np.random.default_rng(3).random((14,14),np.float32),(w,h),interpolation=cv2.INTER_CUBIC); m=np.clip((1.0-d+(br-.5)*.28)/.34,0,1); m=m*m*(3-2*m); m=gf(m,2)*(1-nef[j:j+h,i:i+w]); 
    e=np.minimum(np.minimum(xx,w-1-xx)/14,np.minimum(yy,h-1-yy)/14); m*=np.clip(e,0,1); o[j:j+h,i:i+w]=b*(1-m[...,None])+a*m[...,None]
# étalonnage : lumière chaude, ombres fraîches, brume dorée au nord
f=o/255; L=f@np.array([.3,.59,.11],np.float32); f=f+(f-np.stack([gf(f[...,k],1.1) for k in range(3)],-1))*.45; S=np.clip(1-L/.45,0,1)[...,None]; f=f*(1+(1-S)*np.array([.035,.01,-.035]))+S*np.array([-.004,.0,.006]); f=np.clip(f,0,1); f=f+.10*(f*f*(3-2*f)-f)
v=(np.arange(HG)/HG)[:,None,None]; b=np.clip(1-v/.30,0,1)**1.6*.30; f=f*(1-b)+np.array([.80,.69,.54])*b
f=np.clip(f*1.06,0,1); cv2.imwrite('finale.png',(f*255).round().astype(np.uint8)[...,::-1]); cv2.imwrite(dst,(f*255).round().astype(np.uint8)[...,::-1],[cv2.IMWRITE_WEBP_QUALITY,84]); print(dst,os.path.getsize(dst))
