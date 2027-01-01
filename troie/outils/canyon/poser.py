# pose les mains repeintes dans les calques publiés : poser.py canyon_source canyon_sortie ; les cadres et masques sont en pixels des calques
import numpy as np,sys,os
sys.path.insert(0,'/tmp/st')
from retouche import *
from scipy.ndimage import shift,zoom
from PIL import ImageDraw,ImageFilter
CADRES=dict(g=[('Fgr',(340,470,540,690),[(352,516),(440,516),(458,560),(458,606),(420,640),(352,640)]),('Fgl',(690,690,900,860),[(762,736),(872,736),(876,812),(762,822)])],
            d=[('Fdr',(560,470,760,690),[(640,516),(748,516),(748,640),(668,640),(630,606),(630,560)]),('Fdl',(180,690,390,860),[(200,736),(318,736),(318,822),(200,812)])])
def main(src,out,plume=5.):
    for qui,L in CADRES.items():
        n=NOM[qui];I=np.asarray(Image.open(f'{src}/{n}.webp').convert('RGBA'),float).copy();S=np.asarray(Image.open(f'{src}/{n}-soleil.webp').convert('L'),float).copy();vus=[]
        L=[q for q in L if os.path.exists(f'/tmp/st/{q[0]}_soleil.exr')]
        for pref,B,poly in L:
            x0,y0,x1,y1=B;im=Image.new('L',(x1-x0,y1-y0),0);ImageDraw.Draw(im).polygon([(x-x0,y-y0) for x,y in poly],fill=255);m=gaussian_filter(np.asarray(im,float)/255,plume)
            m=np.where(m<.004,0,m);v=I[y0:y1,x0:x1].copy();hors=m<.02;best=None
            # calage au dixième de pixel sur ce qui ne change pas
            g=lambda q:q[...,:3].mean(-1)*q[...,3]/255
            for dx in np.arange(-.6,.61,.2):
                for dy in np.arange(-.6,.61,.2):
                    c=rendre('/tmp/st/'+pref,qui,B,src,(dx,dy))[0];e=np.median(np.abs(g(v)-g(c))[hors&((v[...,3]>10)|(c[...,3]>10))]**1)+np.abs(v[...,3]-c[...,3])[hors].mean();best=min(best,(e,dx,dy)) if best else (e,dx,dy)
            c,f=rendre('/tmp/st/'+pref,qui,B,src,best[1:]);ok=hors&(v[...,3]>200)&(c[...,3]>200);print(pref,'calage',np.round(best,2),'écart médian hors masque',np.median(np.abs(g(v)-g(c))[ok]).round(2),'gain',np.round(v[...,:3][ok].mean(0)/c[...,:3][ok].mean(0),3))
            wa=m*(c[...,3]+1);wb=(1-m)*(v[...,3]+1);rgb=(c[...,:3]*wa[...,None]+v[...,:3]*wb[...,None])/(wa+wb)[...,None];al=m*c[...,3]+(1-m)*v[...,3];N=np.dstack([rgb,al]);N[m==0]=v[m==0];I[y0:y1,x0:x1]=N
            X0,Y0,X1,Y1=x0//2,y0//2,x1//2,y1//2;k=lambda q:np.asarray(Image.fromarray(q.astype(np.float32)).resize((X1-X0,Y1-Y0),Image.BOX));mm=k(m);S[Y0:Y1,X0:X1]=S[Y0:Y1,X0:X1]*(1-mm)+k(gaussian_filter(f,.8)*255)*mm;vus.append((v,N))
        Image.fromarray(np.clip(I+.5,0,255).astype(np.uint8),'RGBA').save(f'{out}/{n}.webp',quality=90,method=6,alpha_quality=94,exact=True);Image.fromarray(np.clip(S+.5,0,255).astype(np.uint8)).save(f'{out}/{n}-soleil.webp',quality=78,method=6);print(n,os.path.getsize(f'{out}/{n}.webp')//1024,'ko',os.path.getsize(f'{out}/{n}-soleil.webp')//1024,'ko')
        fond=lambda q:(q[...,:3]*(q[...,3:]/255)+np.array([70,84,104])*(1-q[...,3:]/255)).clip(0,255).astype(np.uint8)
        for (p,_,_),(v,N) in zip(L,vus):
            i=Image.fromarray(np.concatenate([fond(v),fond(N)],1));i.resize((i.width*3,i.height*3),Image.BICUBIC).save(f'/tmp/{p}_pose.png')
if __name__=='__main__': main(sys.argv[1],sys.argv[2])
