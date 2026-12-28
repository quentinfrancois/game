import numpy as np
from skimage.measure import marching_cubes
def nrm(x,f,h,n=2.2): return (np.abs(x)**n+np.abs(f)**n+np.abs(h)**n)**(1/n)
def casque(pas=.0022,ferme=True):
    X=np.arange(-.15,.151,pas);F=np.arange(-.27,.27,pas);Hh=np.arange(-.19,.245,pas);x,f,h=np.meshgrid(X,F,Hh,indexing='ij');x=x.astype(np.float32);f=f.astype(np.float32);h=h.astype(np.float32)
    b=np.clip(-h/.14,0,1.4);dev=f>0
    a=.106-.010*b;bf=.128+.026*b**1.3;bb=.128+.045*np.clip((b-.45)/.6,0,1)**1.6
    R=np.where(h>0,nrm(x/.106,f/.128,h/.142),nrm(x/a,f/np.where(dev,bf,bb),0*h,2.35));d=(R-1)*.108
    coque=np.maximum(d-0,-(d+.013))
    ax=np.abs(x);th=np.arctan2(ax,f)  # 0 devant, pi derrière
    bas=np.interp(th,[0,.35,.8,1.35,1.75,2.3,3.15],[-.150,-.146,-.128,-.098,-.100,-.122,-.130])
    coque=np.maximum(coque,bas-h)
    # yeux en amande, reliés à la fente de part et d'autre du nasal
    ex=ax-.0385;eh=h-.004+.22*ex;yeux=(np.sqrt((ex/.0275)**2+(eh/np.where(eh>0,.0135,.0155))**2)-1)*.0145
    nas=np.maximum(np.abs(ax-(.0185+.10*np.clip(-h-.02,0,.03)))-.0085,np.maximum(h-.0,-h-.058));fente=np.maximum(ax-(.0085+.05*np.clip(-h-.105,0,1)),h+.050)
    trou=np.minimum(np.minimum(yeux,nas),fente);trou=np.where(f>.03,trou,1.)
    bour=np.clip(1-np.abs(trou-.006)/.0065,0,1)*.0032*(f>.03);bourb=np.clip(1-np.abs(h-bas-.007)/.008,0,1)*.003
    front=np.clip(1-np.abs(h-(.040-.35*np.clip(ax-.02,0,.05)))/.006,0,1)*.0035*(f>.0)
    S=np.maximum(np.maximum(np.maximum(d-bour-bourb-front,-(d+.013)),bas-h),-trou)
    # cimier : du front à la nuque
    r=np.hypot(f+.004,h);t=np.arctan2(h,f+.004);t=np.where(t<-np.pi*.5,t+2*np.pi,t) # 0 devant, pi/2 dessus, pi derrière
    k=np.clip((t-.95)/(3.75-.95),0,1);r0=np.interp(t,[0,.8,1.57,2.4,3.14,3.8],[.128,.136,.141,.135,.130,.150])
    haut=.026+.050*np.maximum(np.sin(np.pi*np.clip(k*1.05,0,1)),0)**.55+.016*k;e=.0135*(1-.35*k)+.0017*np.sin(t*92+3*np.sin(t*7));bord=np.maximum(np.maximum(r-(r0+haut),(r0-.01)-r),np.maximum(.95-t,t-3.75)*.14);cim=np.maximum(bord,ax-e*np.sqrt(np.clip(1-((r-r0)/(haut+.004))**6,.05,1)))
    port=np.maximum(np.maximum(r-(r0+.017),(r0-.01)-r),np.maximum(np.maximum(.88-t,t-3.8)*.14,ax-.0185))
    S=np.minimum(np.minimum(S,cim),port)
    v,t,_,_=marching_cubes(S,0,spacing=(pas,)*3);v+=[X[0],F[0],Hh[0]]
    return np.stack([v[:,0],-v[:,1],v[:,2]],1),t[:,::-1]   # z haut, devant = -y, origine au niveau des yeux
if __name__=='__main__':
    v,t=casque();print(len(v),len(t));np.savez('/tmp/st/casque.npz',v=v,t=t)
