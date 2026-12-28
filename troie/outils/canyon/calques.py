# des images calculées aux fichiers du jeu : couleurs, part du soleil, profondeur
import numpy as np,json,sys,os
import OpenEXR
from PIL import Image
from scipy.ndimage import distance_transform_edt,gaussian_filter,minimum_filter,zoom
src,out,pref=sys.argv[1],sys.argv[2],(sys.argv[3] if len(sys.argv)>3 else 'f_')
os.makedirs(out,exist_ok=True)
def lire(n):
    c={k:v for p in OpenEXR.File(n).parts for k,v in p.channels.items()};return c['ViewLayer.Combined'].pixels.astype(np.float32),c['ViewLayer.Depth.Z'].pixels.astype(np.float32)
def ton(x,e): x=x*e;return np.clip((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0,1)
def srgb(x): return np.where(x<=.0031308,x*12.92,1.055*np.maximum(x,1e-8)**(1/2.4)-.055)
E=dict(g=.98,d=.84,decor=.94);bins=[];off=0;meta={}
for cal,nom,nx,ny,larg,qual in (('decor','gorge',400,196,3200,76),('g','acheen',84,150,1080,82),('d','troyen',84,150,1080,82)):
    j=json.load(open(f'{src}/{pref}{cal}.json'));ciel,z=lire(f'{src}/{pref}{cal}_ciel.exr');sol,_=lire(f'{src}/{pref}{cal}_soleil.exr');a=np.clip(ciel[...,3],0,1);C=ciel[...,:3]+sol[...,:3];C[~np.isfinite(C)]=0
    if cal=='decor': ZD=np.where((a>.5)&(z<1e6),z,1e9)
    else: # ce que la roche cache à la statue
        b=j['b'];Hd,Wd=ZD.shape;Hs,Ws=z.shape;xs=(b[0]+(np.arange(Ws)+.5)/Ws*(b[2]-b[0]))*Wd-.5;ys=(1-(b[3]-(np.arange(Hs)+.5)/Hs*(b[3]-b[1])))*Hd-.5
        from scipy.ndimage import map_coordinates
        zd=map_coordinates(ZD,np.meshgrid(ys,xs,indexing='ij'),order=0,mode='nearest');ca=((z>zd+.012)&(z<1e6)).astype(np.float32);ca=np.clip(gaussian_filter(ca,1.1)*2-.5,0,1);a0=a;a=a*(1-ca)
    un=C/np.maximum(a if cal=='decor' else a0,1e-3)[...,None];L=lambda c:c@np.array([.25,.6,.15],np.float32);f=L(np.nan_to_num(sol[...,:3]))/np.maximum(L(C),1e-5)
    vu=(a if cal=='decor' else a0)>.5;ind=distance_transform_edt(~vu,return_distances=False,return_indices=True);un=un[ind[0],ind[1]];f=f[ind[0],ind[1]]
    # sous la ligne d'eau, la pierre se prolonge : le jeu la coupe lui-même au ras de l'eau
    al=a0 if cal!='decor' else a;Hh=a.shape[0];op=al>.5;bas=np.where(op.any(0),Hh-1-op[::-1].argmax(0),-1);seuil=int(Hh*(.80 if cal=='decor' else .86))
    for col in np.where(bas>seuil)[0]: a[max(0,bas[col]-1):bas[col]+int(Hh*.07),col]=1
    x=ton(un,E[cal]);lu=x.mean(-1,keepdims=True);x=np.clip(lu+(x-lu)*1.06,0,1);rgb=(srgb(x)*255+.5).astype(np.uint8);im=Image.fromarray(np.dstack([rgb,(a*255+.5).astype(np.uint8)]),'RGBA')
    h=round(im.height*larg/im.width)
    if im.width>larg: im=im.resize((larg,h),Image.LANCZOS)
    im.save(f'{out}/{nom}.webp',quality=qual,method=6,alpha_quality=88,exact=True);fi=Image.fromarray((np.clip(gaussian_filter(f,.8),0,1)*255).astype(np.uint8));fi=fi.resize((im.width//2,im.height//2),Image.LANCZOS);fi.save(f'{out}/{nom}-soleil.webp',quality=62,method=6)
    zz=np.where(vu&(z<1e6),z,1e9);H,W=zz.shape;yy=np.linspace(H-1,0,ny).round().astype(int);xx=np.linspace(0,W-1,nx).round().astype(int);r=max(1,int(W/nx*.5));m=minimum_filter(zz,size=(max(1,int(H/ny*.8)),max(1,int(W/nx*.8))));g=m[np.ix_(yy,xx)];ok=g<1e6;ii=distance_transform_edt(~ok,return_distances=False,return_indices=True);g=g[ii[0],ii[1]]
    iz=1/g;lo,hi=float(iz.min()),float(iz.max());q=((iz-lo)/(hi-lo)*65535+.5).astype('<u2');bins.append(q.tobytes());meta[nom]=dict(nx=nx,ny=ny,o=off,z=[lo,hi],b=j.get('b',[0,0,1,1]));off+=len(bins[-1]);print(nom,im.size,'z',1/hi,1/lo,os.path.getsize(f'{out}/{nom}.webp')//1024,os.path.getsize(f'{out}/{nom}-soleil.webp')//1024)
    if off%4: bins.append(b'\0'*(4-off%4));off+=4-off%4
    meta['P'],meta['V']=[[round(v,6) for v in l] for l in j['P'][:2]],j['V']
open(f'{out}/canyon.bin','wb').write(b''.join(bins))
if os.path.exists(f'{src}/nef.png'): n=Image.open(f'{src}/nef.png');n.save(f'{out}/nef.webp',quality=84,method=6);meta['nef']=n.width/n.height
json.dump(meta,open(f'{out}/canyon.json','w'),separators=(',',':'));print(off)
