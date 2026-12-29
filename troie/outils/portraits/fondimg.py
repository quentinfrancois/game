# la gorge de l'accueil, très floue : ciel bleu nuit, brume claire, falaises sombres ; et l'assemblage final
import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter as G
def decor(n=720,seed=2,chaud=1.):
    y,x=np.mgrid[0:n,0:n]/n;c=lambda *a:np.array(a,float)/255
    haut,mi,bru=c(52,66,104),c(110,116,142),c(232,206,170)
    t=np.clip(y*1.15,0,1)[...,None];s=haut*(1-t)+mi*t;g=np.exp(-(((x-.66)/.34)**2+((y-.50)/.42)**2))[...,None];s=s*(1-g*.80)+bru*g*.80*chaud
    r=np.random.default_rng(seed);F=lambda a,b:(lambda q:(q-q.mean())/q.std())(G(r.random((n,n)),(n*a,n*b),mode='wrap'));s*=(1+.07*F(.03,.09)[...,None])
    def fal(b0,pen,s_,col,col2):
        e=G(r.random(n),n/45,mode='nearest');e=(e-e.mean())/e.std();e2=G(r.random(n),n/12,mode='nearest');e2=(e2-e2.mean())/e2.std();bd=b0+pen*y[:,0]+.016*e+.02*e2;d=(bd[:,None]-x)*s_;m=np.clip(d/.03+.5,0,1);co=np.array(col)/255*(1+.12*F(.020,.028)+.10*F(.05,.02))[...,None];l=np.exp(-np.clip(d,0,1)/.07)[...,None];return m[...,None],co*(1-l*.6)+np.array(col2)/255*l*.6
    for a in((.27,.16,1,(98,98,112),(150,142,138)),(.90,-.20,-1,(124,110,100),(230,186,136)),(.10,.10,1,(54,53,62),(84,79,80))):
        m,co=fal(*a);s=s*(1-m)+co*m
    b=np.clip((y-.62)/.4,0,1)[...,None]**1.3;s=s*(1-b*.35)+c(186,170,156)*b*.35
    s=G(s,(n*.016,n*.016,0));v=1-.52*np.clip(np.hypot(x-.5,y-.47)/.72,0,1)**2.2;return np.clip(s*v[...,None],0,1)**2.2
def assembler(png,sortie,taille=(512,),seed=2,bloom=.22,miroir=False,plein=None):
    a=np.asarray(Image.open(png).convert('RGBA')).astype(float)/255
    if plein:p=np.asarray(Image.open(plein)).astype(float)/255;a=np.where(a[...,3:]>.5,a,p)
    n=a.shape[0];al=a[...,3:];c=a[...,:3]**2.2;f=decor(n,seed);halo=G(f*(1-al),(n*.02,n*.02,0));c=c*al+f*(1-al)+halo*al*.16
    l=np.clip(c-.55,0,9);c=c+bloom*(G(l,(n*.012,n*.012,0))+.8*G(l,(n*.05,n*.05,0)))
    c=np.clip(c,0,1)**(1/2.2);y,x=np.mgrid[0:n,0:n]/n;c*=(1-.35*np.clip((y-.72)/.4,0,1)**1.4)[...,None];im=Image.fromarray((np.clip(c,0,1)*255+.5).astype('u1'));im=im.transpose(Image.FLIP_LEFT_RIGHT) if miroir else im
    for t in taille:im.resize((t,t),Image.LANCZOS).save(sortie.replace('#',str(t)),quality=93)
