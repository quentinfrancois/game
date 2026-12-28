import numpy as np
from casque import casque
def tete(ferme,E=.182):
    d=np.load('/tmp/st/Plato.npz');v=d['v'].copy();t=d['t'];uv=d['uv'];g=v[:,2]>.70+(v[:,1]+.55)*.34;k=g[t].all(1);t=t[k];uv=uv[k]
    v=(v-[0,.02,1.60])*E  # origine : milieu des yeux
    c,ct=casque()
    if ferme: c=c*1.02+[0,.004,.004]
    else:
        a=np.radians(-40);y,z=c[:,1].copy(),c[:,2].copy();c=c*1.03;y,z=c[:,1].copy(),c[:,2].copy();c[:,1]=y*np.cos(a)-z*np.sin(a)+.088;c[:,2]=y*np.sin(a)+z*np.cos(a)+.084
    return (v,t,uv),(c,ct)
if __name__=='__main__':
    for n,f in (('o',False),('f',True)):
        (v,t,uv),(c,ct)=tete(f);np.savez(f'/tmp/st/tete_{n}.npz',v=np.concatenate([v,c])*5+[0,0,1.2],t=np.concatenate([t,ct+len(v)]))
