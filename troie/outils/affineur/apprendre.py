# apprendre.py scenes(,) époques sortie.npz [départ.npz]
import sys,time,optax; from modele import *; from mesurer import psnr,ssim
RF=jnp.array([1.6,6.,.004,14.,.55,.5,0.])
def neuf(c=8,cles=(0,1,2)):
    k=[jax.random.PRNGKey(i) for i in cles]; p={}
    for i,(a,b) in enumerate(((8,c),(c,c))): p[f'k{i}']=jax.random.normal(k[i],(3,3,a,b))*.12; p[f'b{i}']=jnp.full(b,.1)
    p['k2']=jnp.zeros((3,3,c,4)); p['b2']=jnp.zeros(4); p['pq']=jnp.array([1.5]); return p
pasn=jax.jit(lambda h,l,m,J,n,p: pas(h,l,m,J,n,p,RF))
def derouler(p,S,jusqua=None):
    I,F=S; h=jnp.zeros((H,W,4)); O={}
    for i,(l,m,J) in enumerate(I[:jusqua]):
        h,q=pasn(h,l/255.,m,J,i==0,p)
        if i in F: O[i]=np.asarray(piquer(h[...,:3],q)*255+.5).astype(np.uint8)
    return h,O
def noter(p,S):
    _,O=derouler(p,S); F=S[1]; return '%.2f %.4f %.2f'%(psnr(O[31],F[31]),ssim(O[31],F[31]),np.abs((O[31].astype(float)-O[30])-(F[31].astype(float)-F[30])).mean())
M=16
def perte1(p,h,L,V,Js,F):
    e=0.; av=None
    for t in range(L.shape[0]):
        h,q=pas(h,L[t],V[t],Js[t],False,p,RF); o=piquer(h[...,:3],q)[M:-M,M:-M]; r=F[t][M:-M,M:-M]; d=o-r; s=lambda x:jnp.sqrt(x*x+1e-6).mean()
        e+=s(d)+.6*(s(jnp.diff(d,axis=0))+s(jnp.diff(d,axis=1)))
        if av is not None: e+=.35*s(d-av)
        av=d
    return e/L.shape[0]
perte=lambda p,*a: jax.vmap(perte1,(None,0,0,0,0,0))(p,*a).mean()
if __name__=='__main__':
    noms=sys.argv[1].split(','); D=[scene(s,'a50') for s in noms]; p=neuf() if len(sys.argv)<5 else {k:jnp.array(v) for k,v in np.load(sys.argv[4]).items()}; op=optax.chain(optax.clip_by_global_norm(1.),optax.adam(optax.cosine_decay_schedule(4e-3,int(sys.argv[2])*40,.03))); st=op.init(p); rng=np.random.default_rng(0); N=96
    @jax.jit
    def maj(p,st,*a): v,g=jax.value_and_grad(perte)(p,*a); u,st=op.update(g,st,p); return optax.apply_updates(p,u),st,v
    t0=time.time()
    for ep in range(int(sys.argv[2])):
        hs=[np.asarray(derouler(p,S,28)[0]) for S in D]; v=0
        for k in range(40):
            B=[]
            for b in range(6):
                s=rng.integers(len(D)); I,F=D[s]; 
                for _ in range(4): # de préférence là où quelque chose bouge
                    y,x=rng.integers(0,400-N),rng.integers(0,640-N)
                    if b%2 or I[30][0][y:y+N,x:x+N].std()>28: break
                z=np.s_[y:y+N,x:x+N]; Z=np.s_[2*y:2*y+2*N,2*x:2*x+2*N]; B.append((hs[s][Z],np.stack([I[i][0][z]/255. for i in range(28,32)]).astype(np.float32),np.stack([I[i][1][z] for i in range(28,32)]),np.stack([I[i][2] for i in range(28,32)]),np.stack([F[i][Z]/255. for i in range(28,32)]).astype(np.float32)))
            p,st,l=maj(p,st,*[np.stack(q) for q in zip(*B)]); v+=float(l)
        print(ep,'perte %.5f'%(v/40),int(time.time()-t0),'s',flush=True); np.savez(sys.argv[3],**p)
    for s,S in zip(noms,D): print(s,'sans réseau',noter(None,S),'| avec',noter(p,S),flush=True)
