# apercu.py nom … : la tête de face, de trois quarts et de profil, avec ses cheveux s'ils existent → /tmp/st/q.jpg
import sys,os;sys.path.insert(0,'/tmp/tete3d')
from outils3d import *
from PIL import Image
def vue(M,an,ta=0,N=420,E=1150.,cy=1.655):
    c,s=np.cos(an),np.sin(an);c2,s2=np.cos(ta),np.sin(ta);R=np.array([[c,0,s],[0,1,0],[-s,0,c]]).T@np.array([[1,0,0],[0,c2,-s2],[0,s2,c2]]).T;Zt=np.full((N,N),-9.);o=np.full((N,N,3),58.)
    for p,n,uv,F,tex in M:
        q=(p-[0,cy,-.02])@R;P=np.c_[N/2+q[:,0]*E,N/2-q[:,1]*E];al=None
        T_,B,Z=raster(P,F,N,z=q[:,2]);H,W=tex.shape[:2];u=interp(T_,B,F,uv);col=bil(tex,u[...,0]*W,u[...,1]*H);nn=interp(T_,B,F,n@R);nn/=np.linalg.norm(nn,axis=-1,keepdims=True)+1e-9;l=.62+.62*np.clip(nn@np.array([-.35,.45,.82]),0,1);m=(T_>=0)&(Z>Zt)
        if tex.shape[2]==4:m&=col[...,3]>107
        o[m]=(col[...,:3]*l[...,None])[m];Zt[m]=Z[m]
    return np.clip(o,0,255).astype('u1')
if __name__=='__main__':
    L=sys.argv[1:];V=[(0,0),(-.65,0),(.65,0),(1.5,0),(3.14,0),(.5,.75)];N=330;o=Image.new('RGB',((len(V)+1)*N,len(L)*N));from persos import PERSOS
    for r,n in enumerate(L):
        z=np.load(f'/tmp/tete3d/r/{n}-tete.npz');M=[(z['p'],z['n'],z['uv'],z['i0'],np.asarray(Image.open(f'/tmp/tete3d/r/{n}-peau.png')).astype('f4'))]
        if os.path.exists(f'/tmp/tete3d/r/{n}-chev.npz'):h=np.load(f'/tmp/tete3d/r/{n}-chev.npz');M.append((h['p'],h['n'],h['uv'],h['i0'],np.asarray(Image.open(f'/tmp/tete3d/r/{n}-meches.png')).astype('f4')))
        o.paste(Image.open(PERSOS[n]['image']).convert('RGB').resize((N,N)),(0,r*N))
        for i,(a,t) in enumerate(V):o.paste(Image.fromarray(vue(M,a,t,N,N*2.9)),((i+1)*N,r*N))
    o.save('/tmp/st/q.jpg',quality=92)
