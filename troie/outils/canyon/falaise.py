# les parois du canyon : un relief de piliers, de strates et de blocs, plus fin près de l'œil
import numpy as np,sys
from scipy.ndimage import map_coordinates
from scipy.spatial import cKDTree
def bruit(u,v,s):
    r=np.random.default_rng(s).random((128,128)).astype(np.float32);return map_coordinates(r,[np.mod(u,128).ravel(),np.mod(v,128).ravel()],order=1 if 0 else 3,mode='grid-wrap').reshape(u.shape)*2-1
def fbm(u,v,s,o=5,g=.5,l=2.03):
    a=1;t=0;n=0
    for i in range(o): t=t+a*bruit(u,v,s+i);n+=a;a*=g;u=u*l+7.1;v=v*l+3.7
    return t/n
def crete(u,v,s,o=4):
    a=1;t=0;n=0
    for i in range(o): t=t+a*(1-np.abs(bruit(u,v,s+i))*2);n+=a;a*=.5;u=u*2.1+5.3;v=v*2.1+1.9
    return t/n
def cellules(u,v,s,j=.9):
    r=np.random.default_rng(s);u0,u1,v0,v1=int(np.floor(u.min()))-2,int(np.ceil(u.max()))+2,int(np.floor(v.min()))-2,int(np.ceil(v.max()))+2
    gu,gv=np.meshgrid(np.arange(u0,u1),np.arange(v0,v1),indexing='ij');P=np.stack([gu.ravel()+.5+(r.random(gu.size)-.5)*j,gv.ravel()+.5+(r.random(gu.size)-.5)*j],1);h=r.random((len(P),3)).astype(np.float32)
    d,i=cKDTree(P).query(np.stack([u.ravel(),v.ravel()],1),k=2,workers=4);f=(d[:,1]-d[:,0]).astype(np.float32);q=P[i[:,0]];du=u.ravel()-q[:,0];dv=v.ravel()-q[:,1];H=h[i[:,0]]
    return f.reshape(u.shape),H[:,0].reshape(u.shape),(du*(H[:,1]-.5)+dv*(H[:,2]-.5)).astype(np.float32).reshape(u.shape)
def largeur(y,c):
    # demi-largeur de la gorge au ras de l'eau : évasée vers l'œil, serrée derrière les statues, sinueuse au loin
    return np.interp(y,[-14,-7,-3.5,-1.2,0,1.6,3.5,6,10,16,24,34,46],[7.5,5.2,3.7,2.95,2.75,2.45,1.9,1.75,1.9,2.1,2.4,3.0,4.2])
def axe(y): return np.interp(y,[-14,0,3,7,12,18,26,36,46],[0,0,.05,.35,.9,1.0,.1,-1.6,-3.5])
def paroi(c,NY=1500,NZ=1100,graine=3,oeil=-7.2,y0=-9.5,y1=44,H=9.):
    s=np.linspace(0,1,NY);pas=lambda y:np.clip(np.abs(y-oeil)*.9,2.2,60);yy=np.linspace(y0,y1,20000);k=np.cumsum(1/pas(yy));k=(k-k[0])/(k[-1]-k[0]);y=np.interp(s,k,yy)
    z=np.concatenate([[-.6],np.linspace(-.25,H,NZ-1)]);Y,Z=np.meshgrid(y,z,indexing='ij');Y=Y.astype(np.float32);Z=Z.astype(np.float32);S=graine*100+(7 if c>0 else 0)
    e=np.interp(y,[-14,0,10,40],[1,1,1.25,2.2])[:,None].astype(np.float32)  # le relief grossit au loin
    U,V=Y/e,Z/e
    gu=U+.35*fbm(U*.7,V*.35,S+50,3);gv=V+.25*fbm(U*.5,V*.6,S+60,3)
    pil=crete(gu*.42,gv*.05+3,S+1,4);pil2=crete(gu*1.15,gv*.13,S+11,3)
    haut=np.clip(Z/H,0,1);ht=5.6+1.5*fbm(U*.35,0*V,S+21,3)*1.6+.5*fbm(U*1.6,0*V+4,S+25,3)   # la crête
    ht=ht+np.interp(y,[-14,-3,2,8,20,44],[1.4,.5,.3,.9,2.4,5.])[:,None]
    x=.95*pil+.36*pil2
    # strates : marches en retrait
    st=0
    for f,a,g0 in ((1.05,.20,31),(2.9,.085,33),(8.5,.030,35)):
        w=gv*f+.35*fbm(U*.6*f**.5,V*.2,S+g0,2);i=np.floor(w);t=w-i;r=np.random.default_rng(S+g0).random(400).astype(np.float32);p=r[np.mod(i.astype(int),400)];p1=r[np.mod(i.astype(int)+1,400)];q=np.clip((t-.86)/.14,0,1);st=st+a*(p+(p1-p)*q*q*(3-2*q)-.5)*2
    x=x+st*(.75+.35*fbm(U*.9,V*.4,S+41,2))
    # blocs fracturés, plus hauts que larges
    for fu,fv,a,g0 in ((1.55,.42,.36,71),(3.9,1.55,.17,73),(9.5,4.6,.066,75),(24,14,.022,77),(56,38,.0075,79)):
        d,h,pl=cellules(gu*fu,gv*fv,S+g0);x=x+a*(h-.5)*1.1+a*1.3*pl-a*.62*np.exp(-(d/.040)**2)
    x=x+.055*fbm(U*3,V*2.2,S+81,6,.55)+.012*fbm(U*30,V*24,S+91,4,.6)
    # recul avec la hauteur, puis plateau
    rec=.10*Z+.018*Z**2;au=np.clip(Z-ht,0,None);rec=rec+au*2.6+.35*(1-np.exp(-au*3))
    pied=.55*np.exp(-np.clip(Z,0,None)/.35)*(.6+.8*fbm(U*1.3,0*V,S+95,3))   # éboulis au ras de l'eau
    X=c*(largeur(Y,c)-x*.62*np.clip(.5+e*.5,1,2)+rec-pied)+axe(Y)
    i=np.arange(NY-1)[:,None]*NZ;k=np.arange(NZ-1)[None];f=np.stack([i+k,i+k+NZ,i+k+NZ+1,i+k+1],-1).reshape(-1,4)
    if c>0:f=f[:,::-1]
    return np.stack([X,Y,Z],-1).reshape(-1,3).astype(np.float32),f.astype(np.int32)
if __name__=='__main__':
    import time;q=float(sys.argv[1]) if len(sys.argv)>1 else 1
    for c,n in ((-1,'g'),(1,'d')):
        t=time.time();v,f=paroi(c,int(1500*q),int(1100*q),graine=int(sys.argv[2]) if len(sys.argv)>2 else 3);np.savez(f'/tmp/st/paroi_{n}.npz',v=v,t=f);print(n,len(v),v.min(0),v.max(0),round(time.time()-t))
