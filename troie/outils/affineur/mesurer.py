import sys, numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter as gf
from voir import lire
W,H=1280,800
def psnr(a,b): return 10*np.log10(255**2/np.mean((a.astype(float)-b)**2))
def ssim(a,b):
    a=a.astype(float)@[.299,.587,.114]; b=b.astype(float)@[.299,.587,.114]; g=lambda x:gf(x,1.5)
    ma,mb=g(a),g(b); va,vb,c=g(a*a)-ma*ma,g(b*b)-mb*mb,g(a*b)-ma*mb; return (((2*ma*mb+6.5)*(2*c+58.5))/((ma*ma+mb*mb+6.5)*(va+vb+58.5))).mean()
def agr(f,w,h): return np.asarray(Image.fromarray(lire(f,w,h)).resize((W,H),Image.BILINEAR))
def bases(s):
    i=31; r=lire(f'donnees/{s}/ref_{i}.c',W,H); return r,{'natif x4':lire(f'donnees/{s}/nat_{i}.c',W,H),'67% étiré':agr(f'donnees/{s}/bas_a67_{i}.c',853,533),'50% étiré':agr(f'donnees/{s}/bas_a50_{i}.c',640,400)}
# le scintillement : ce qui change entre deux images en trop par rapport à la référence
def scint(a,b,ra,rb): return np.abs((a.astype(float)-b)-(ra.astype(float)-rb)).mean()
if __name__=='__main__':
    noms=sys.argv[2:]
    for s in sys.argv[1].split(','):
        r,B=bases(s); r0=lire(f'donnees/{s}/ref_30.c',W,H)
        B0={'natif x4':lire(f'donnees/{s}/nat_30.c',W,H),'67% étiré':agr(f'donnees/{s}/bas_a67_30.c',853,533),'50% étiré':agr(f'donnees/{s}/bas_a50_30.c',640,400)}
        for n in noms:
            for e in ('a67','a50','m67','m50'):
                try: B[n+' '+e]=lire(f'sorties/{n}/{s}_{e}_31.c',W,H); B0[n+' '+e]=lire(f'sorties/{n}/{s}_{e}_30.c',W,H)
                except FileNotFoundError: pass
        for k,v in B.items(): print(f'{s:6} {k:22} psnr {psnr(v,r):6.2f}  ssim {ssim(v,r):.4f}  scint {scint(v,B0[k],r,r0):.2f}')
