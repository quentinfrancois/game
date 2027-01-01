# repeint une partie d'un calque déjà publié, sans toucher au reste : rendu d'un cadre au double de la finesse, même tonalité que calques.py
# retouche.py prefixe qui(g|d) "x0,y0,x1,y1" dossier_canyon [sortie] : cadre en pixels du calque
import numpy as np,json,sys,os
import OpenEXR
from PIL import Image
from scipy.ndimage import map_coordinates,gaussian_filter
E=dict(g=.98,d=.84);NOM=dict(g='acheen',d='troyen');RES=(8600,4196)
def cadre(can,qui,B):
    d=json.load(open(f'{can}/canyon.json'))[NOM[qui]]['b'];w,h=Image.open(f'{can}/{NOM[qui]}.webp').size;x0,y0,x1,y1=B
    return d,(w,h),[d[0]+x0/w*(d[2]-d[0]),d[3]-y1/h*(d[3]-d[1]),d[0]+x1/w*(d[2]-d[0]),d[3]-y0/h*(d[3]-d[1])]
def lire(n):
    c={k:v for p in OpenEXR.File(n).parts for k,v in p.channels.items()};return c['ViewLayer.Combined'].pixels.astype(np.float32),c['ViewLayer.Depth.Z'].pixels.astype(np.float32)
def ton(x,e): x=x*e;return np.clip((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0,1)
def srgb(x): return np.where(x<=.0031308,x*12.92,1.055*np.maximum(x,1e-8)**(1/2.4)-.055)
def rendre(pref,qui,B,can,dec=(0,0)):
    """image RVBA et part du soleil du cadre B, sur la grille du calque"""
    d,(w,h),b=cadre(can,qui,B);ciel,z=lire(pref+'_ciel.exr');sol,_=lire(pref+'_soleil.exr');a=np.clip(ciel[...,3],0,1);C=ciel[...,:3]+sol[...,:3];C[~np.isfinite(C)]=0
    from scipy.ndimage import distance_transform_edt as ed
    un=C/np.maximum(a,1e-3)[...,None];L=lambda c:c@np.array([.25,.6,.15],np.float32);f=L(np.nan_to_num(sol[...,:3]))/np.maximum(L(C),1e-5)
    i=ed(~(a>.5),return_distances=False,return_indices=True);un=un[i[0],i[1]];f=f[i[0],i[1]];x=ton(un,E[qui]);lu=x.mean(-1,keepdims=True);x=np.clip(lu+(x-lu)*1.06,0,1);x=srgb(x)*255
    X=int(b[0]*RES[0]);Y=int(b[1]*RES[1]);H=ciel.shape[0];x0,y0,x1,y1=B
    # centre du pixel (i,j) du calque → rendu
    gx=(d[0]+(np.arange(x0,x1)+.5+dec[0])/w*(d[2]-d[0]))*RES[0]-X-.5;gy=H-1-((d[3]-(np.arange(y0,y1)+.5+dec[1])/h*(d[3]-d[1]))*RES[1]-Y-.5);s=(d[2]-d[0])*RES[0]/w*.36;G=np.meshgrid(gy,gx,indexing='ij')
    ech=lambda c:map_coordinates(gaussian_filter(c,s),G,order=3,mode='nearest');return np.clip(np.dstack([ech(x[...,k]) for k in range(3)]+[ech(a)*255]),0,255),np.clip(ech(f.astype(np.float32)),0,1)
if __name__=='__main__':
    pref,qui,B,can=sys.argv[1],sys.argv[2],[int(v) for v in sys.argv[3].split(',')],sys.argv[4];n,f=rendre(pref,qui,B,can);v=np.asarray(Image.open(f'{can}/{NOM[qui]}.webp').convert('RGBA'),float)[B[1]:B[3],B[0]:B[2]]
    fond=lambda q:(q[...,:3]*(q[...,3:]/255)+np.array([70,84,104])*(1-q[...,3:]/255)).clip(0,255).astype(np.uint8);I=Image.fromarray(np.concatenate([fond(v),fond(n)],1));I.resize((I.width*3,I.height*3),Image.BICUBIC).save(sys.argv[5])
    # calage : où les deux images devraient être pareilles
    from skimage.registration import phase_cross_correlation as pc
    g=lambda q:q[...,:3].mean(-1)*q[...,3]/255;k=max(20,(B[3]-B[1])//4);print('décalage haut',pc(g(v)[:k],g(n)[:k],upsample_factor=20)[0],'bas',pc(g(v)[-k:],g(n)[-k:],upsample_factor=20)[0],'écart moyen haut',np.abs(g(v)[:k]-g(n)[:k]).mean().round(2),'bas',np.abs(g(v)[-k:]-g(n)[-k:]).mean().round(2),'moyennes',g(v)[-k:].mean().round(1),g(n)[-k:].mean().round(1))
