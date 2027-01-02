# coins.py : au coin gauche de la bouche, quelques points de la lèvre du haut restent accrochés trop haut et laissent voir l'intérieur.
# Ils reprennent la place de leurs jumeaux du coin droit, qui est juste.
import numpy as np
def coins(p,uv,F,n=None,r=.012):
    """p : sommets, uv : repères sur la planche repliée (0..1) ; rend les sommets corrigés"""
    p=p.copy();peau=uv[:,0]>.14;t=np.array([.598,.485]);i=np.where(peau&(p[:,2]>.02))[0];cd=p[i[np.linalg.norm(uv[i]-t,axis=1).argmin()]];cg=p[i[np.linalg.norm(uv[i]-[1-t[0],t[1]],axis=1).argmin()]]
    G=np.where(peau&(np.linalg.norm(p-cg,axis=1)<r)&(uv[:,0]<.5))[0];R=np.where(peau&(np.linalg.norm(p-cd,axis=1)<r+.006)&(uv[:,0]>.5))[0];bouge=[]
    for g in G:
        d=np.linalg.norm(uv[R]*[1,1]-[1-uv[g,0],uv[g,1]],axis=1);k=R[d<max(d.min()*1.05,.0016)]
        if d.min()>.006:continue
        m=p[k].mean(0)-cd;q=cg+m*[-1,1,1];e=np.linalg.norm(q-p[g])
        if e>.004 and p[g,1]>cg[1]+.0012:bouge.append((int(g),round(e*1000,1)));p[g]=q
    return p,bouge
if __name__=='__main__':
    import sys
    for n in sys.argv[1:]:
        f=f'/tmp/tete3d/r/{n}-tete.npz';z=dict(np.load(f));z['p'],b=coins(z['p'],z['uv'],z['i0']);print(n,b);np.savez_compressed(f,**z)
