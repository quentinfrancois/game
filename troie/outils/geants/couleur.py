# couleur de la peau du corps
import numpy as np
from PIL import Image
exec(open('/tmp/ge/sculpt.py').read().split("rng=np.random.default_rng(4)\n")[1].split("exec(open('details")[0])
co=lambda a,b,x:np.clip((x-a)/(b-a),0,1)**2*(3-2*np.clip((x-a)/(b-a),0,1))
d=np.load('corps.npz');v=d['v'].astype(float);f=d['f'];uv=d['uv'];h=d['h'];n=len(v);x,y,z=v[:,0],-v[:,1],v[:,2]
im=np.asarray(Image.open('/tmp/mh/src/old_lightskinned_male_diffuse.png').convert('RGB')).astype(float)/255;im=im**2.2;H,W=im.shape[:2]
from scipy.ndimage import gaussian_filter
s=im[np.clip(((1-uv[:,1])*H).astype(int),0,H-1),np.clip((uv[:,0]*W).astype(int),0,W-1)]
med=np.median(s,0);r=np.clip(s/med,.35,1.7);print('teint',med)
pe=np.array([.330,.185,.118]);C=pe*r**.85
# hâle : le dos, les épaules et les avant-bras ont vu le soleil ; mains, pieds, genoux et coudes sont tannés
ha=.35*co(.35,.75,np.abs(x))+.25*co(1.40,1.58,z)+.18*co(.6,.0,z);C*=(1-.34*ha)[:,None]*np.array([1.,.95,.90])
g=v*1.;t=bruit(g*9,3)*.5+bruit(g*22,4)*.3+bruit(g*55,5)*.25;C*=(1+.13*t)[:,None];C*=1+(.10*bruit(g*14,6))[:,None]*np.array([1,-.5,-.6])
sale=co(.16,-.01,z)+.55*co(.74,.86,np.abs(x))+.30*np.clip(bruit(g*6,7)-.15,0,1)*co(.62,.30,z);sale=np.clip(sale*(.7+.4*bruit(g*30,8)),0,1);C=C*(1-.62*sale[:,None])+np.array([.075,.052,.033])*.62*sale[:,None]
# creux sombres, bosses claires : le relief se lit même de loin
import scipy.sparse as sp
E=np.concatenate([f[:,[0,1]],f[:,[1,2]],f[:,[2,0]]]);A=sp.coo_matrix((np.ones(len(E)*2),(np.r_[E[:,0],E[:,1]],np.r_[E[:,1],E[:,0]])),(n,n)).tocsr();A.data[:]=1;LA=sp.diags(1/np.asarray(A.sum(1)).ravel())@A
a=np.cross(v[f[:,1]]-v[f[:,0]],v[f[:,2]]-v[f[:,0]]);N=np.zeros_like(v)
for k in range(3):
    for c in range(3):N[:,c]+=np.bincount(f[:,k],a[:,c],n)
N/=np.linalg.norm(N,axis=1,keepdims=True)+1e-12;Y=v.copy();cr=0
for k in range(90):
    Y=Y+.6*(LA@Y-Y)
    if k in(5,24,89):cr=cr+np.clip(((v-Y)*N).sum(1)/{5:.0016,24:.0045,89:.011}[k],-1.6,1.6)*{5:.35,24:.5,89:.45}[k]
cr=np.clip(cr,-1.5,1.3);C*=np.clip(1+.30*cr,.42,1.35)[:,None];C*=1+np.clip(-cr,0,1)[:,None]*np.array([.12,-.06,-.10])
# poils : torse, avant-bras, tibias, bas du ventre
po=co(.17,.05,np.abs(x))*co(1.27,1.36,z)*co(1.52,1.42,z)*(N[:,1]<-.2)*.75+np.exp(-(x/.030)**2)*co(.97,1.02,z)*co(1.32,1.2,z)*(N[:,1]<-.3)*.6+co(.50,.58,np.abs(x))*co(.73,.66,np.abs(x))*.45+co(.10,.18,z)*co(.50,.40,z)*.45
q=np.c_[x*190,y*190,z*75];q=np.where((np.abs(x)>.3)[:,None],np.c_[x*75,y*190,z*190],q);br=np.clip(bruit(q,9)*1.3+bruit(q*2.1,10)*.9,0,1);C=C*(1-(po*br*.60)[:,None])+np.array([.030,.020,.014])*(po*br*.60)[:,None]
np.savez('coul.npz',c=np.clip(C,.002,1).astype('f4'),n=N.astype('f4'))
