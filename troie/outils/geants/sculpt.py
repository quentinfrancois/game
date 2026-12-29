# 2. la sculpture du corps : on subdivise, on creuse les muscles, on ajoute veines, plis et cicatrices
import bpy,numpy as np,scipy.sparse as sp,sys,time
from scipy.spatial import cKDTree
t0=time.time();d=np.load('pose.npz');v=d['v'];f=d['f'];ft=d['ft'];vt=d['vt'];NIV=int(sys.argv[1]) if len(sys.argv)>1 else 3
u=np.unique(f);r=np.full(len(v),-1);r[u]=np.arange(len(u));me=bpy.data.meshes.new('a');me.from_pydata(v[u].tolist(),[],r[f].tolist());uv=me.uv_layers.new(name='u');uv.data.foreach_set('uv',vt[ft].reshape(-1).astype('f4'))
o=bpy.data.objects.new('a',me);bpy.context.scene.collection.objects.link(o);m=o.modifiers.new('s','SUBSURF');m.levels=NIV
e=o.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh();n=len(e.vertices);X=np.empty(n*3);e.vertices.foreach_get('co',X);X=X.reshape(-1,3);nl=len(e.loops);LV=np.empty(nl,'i4');e.loops.foreach_get('vertex_index',LV);UV=np.empty(nl*2,'f4');e.uv_layers[0].data.foreach_get('uv',UV);UV=UV.reshape(-1,2);uvv=np.zeros((n,2),'f4');uvv[LV]=UV;Q=LV.reshape(-1,4)
F=np.concatenate([Q[:,[0,1,2]],Q[:,[0,2,3]]]);E=np.concatenate([Q[:,[0,1]],Q[:,[1,2]],Q[:,[2,3]],Q[:,[3,0]]]);A=sp.coo_matrix((np.ones(len(E)*2,'f4'),(np.r_[E[:,0],E[:,1]],np.r_[E[:,1],E[:,0]])),(n,n)).tocsr();A.data[:]=1;D=sp.diags(1/np.maximum(np.asarray(A.sum(1)).ravel(),1));LA=(D@A).astype('f8')
def lisser(Y,k,l=.5):
    for _ in range(k):Y=Y+l*(LA@Y-Y)
    return Y
def normales(X):
    a=np.cross(X[F[:,1]]-X[F[:,0]],X[F[:,2]]-X[F[:,0]]);N=np.zeros_like(X)
    for k in range(3):
        for c in range(3):N[:,c]+=np.bincount(F[:,k],a[:,c],n)
    return N/(np.linalg.norm(N,axis=1,keepdims=True)+1e-12)
print('subdivise',n,time.time()-t0)
q=4**(NIV-3)
S1=lisser(X,int(18*q)+1);S2=lisser(S1,int(170*q)+1);S3=lisser(S2,int(700*q)+1);N=normales(S1)
co=lambda a,b,x:np.clip((x-a)/(b-a),0,1)**2*(3-2*np.clip((x-a)/(b-a),0,1))
x,y,z=X.T;ax=abs(x)
tete=co(1.56,1.62,y)*(ax<.13);main=co(.66,.72,ax);pied=1-co(.05,.12,y);entre=np.exp(-(x/.05)**2)*((y>.80)&(y<.93))
g=(1-tete)*(1-main)*(1-pied)*(1-np.clip(entre,0,1))
# le relief des muscles, deux fois plus marqué
d2=((S1-S2)*N).sum(1);d3=((S2-S3)*N).sum(1);h=g*(1.05*np.clip(d2,-.012,.014)+.42*np.clip(d3,-.02,.02))+.25*((X-S1)*N).sum(1)*(1-tete)
def long(P):  # distance à une ligne brisée, et abscisse
    P=np.array(P,float);return P
def ligne(P,l,prof,sym=True,cote=0,ef=.15,maxd=.10):
    # creuse (prof<0) ou soulève le long d'une ligne ; l = largeur ; elle meurt aux deux bouts
    global h
    P=np.array(P,float)
    from numpy.linalg import norm
    K=[];n_=24
    for i in range(len(P)-1):
        p0=P[max(i-1,0)];p1,p2=P[i],P[i+1];p3=P[min(i+2,len(P)-1)]
        for t in np.linspace(0,1,n_,endpoint=i==len(P)-2):K.append(.5*((2*p1)+(p2-p0)*t+(2*p0-5*p1+4*p2-p3)*t*t+(3*p1-p0-3*p2+p3)*t**3))
    K=np.array(K);T=np.linspace(0,1,len(K))
    for s in ((1,-1) if sym else (1,)):
        Y=X*[s,1,1];b0=K.min(0)-l*4;b1=K.max(0)+l*4;i=np.nonzero(((Y>b0)&(Y<b1)).all(1))[0]
        if not len(i):continue
        dd,j=cKDTree(K).query(Y[i],distance_upper_bound=l*4);ok=np.isfinite(dd);i=i[ok];dd=dd[ok];j=j[ok];w=np.minimum(co(0,ef,T[j]),co(0,ef,1-T[j])) if ef else 1;h[i]+=prof*np.exp(-(dd/l)**2)*w
def bosse(c,ray,ht,sym=True,p=2):
    global h
    for s in ((1,-1) if sym else (1,)):
        q=(X*[s,1,1]-c)/ray;h+=ht*np.exp(-(q**2).sum(1)**(p/2))
rng=np.random.default_rng(4)
def h3(i,s=0):
    i=i.astype(np.int64);a=(i[...,0]*374761393+i[...,1]*668265263+i[...,2]*2147483647+s*1274126177)&0xffffffff;a=((a^(a>>13))*1274126177)&0xffffffff;return ((a^(a>>16))&0xffff)/65535.
def bruit(P,s=0):
    i=np.floor(P);f=P-i;f=f*f*(3-2*f);R=0
    for a in(0,1):
        for b in(0,1):
            for c in(0,1):R=R+h3(i+[a,b,c],s)*(f[:,0] if a else 1-f[:,0])*(f[:,1] if b else 1-f[:,1])*(f[:,2] if c else 1-f[:,2])
    return R*2-1
exec(open('details.py').read())
Y=S1+(X-S1)+N*h[:,None]
Y=lisser(Y,1,.35)
N=normales(Y)
np.savez('/tmp/ge/bas0.npz',v=Y[:len(u)],idx=u,f=r[f],ft=ft,vt=vt,w=d['w'][u]);kt=cKDTree(d['v'][u]);wh=d['w'][u][:,5];dd,ii=kt.query(X,k=3);ww=1/(dd+1e-5);te=(wh[ii]*ww).sum(1)/ww.sum(1)
assert np.abs(X[:len(u)]-v[u]).max()<.05
np.savez('/tmp/ge/corps.npz',te=te.astype('f4'),v=np.c_[Y[:,0],-Y[:,2],Y[:,1]].astype('f4'),f=F.astype('i4'),uv=uvv,h=h.astype('f4'));print('fini',time.time()-t0)
