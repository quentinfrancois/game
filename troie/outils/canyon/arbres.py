import json,numpy as np
B='/home/user/game/troie/donnees/'
A=json.load(open(B+'arbres.json'));b=open(B+'arbres.bin','rb').read()
def arbre(n,l=0):
    L=A[n]['lod'][l];g=lambda k,T:np.frombuffer(b,T,L[k][1],L[k][0])
    p=g('p',np.int16).reshape(-1,4)[:,:3]/32767*24;u=g('u',np.float16).reshape(-1,2).astype(float);q=g('q',np.uint8).reshape(-1,4)/255;i=g('i',np.uint16).reshape(-1,3).astype(int)
    v=np.stack([p[:,0],-p[:,2],p[:,1]],1);feu=q[:,0]>.5;f=feu[i[:,0]];uv=np.stack([u[:,0],1-u[:,1]],1);return v,i,uv[i],f,q[i][...,2]
def semer(v,NY,NZ,graine,n,zmin=.06,nzmin=.72):
    P=v.reshape(NY,NZ,3);du=P[2:,1:-1]-P[:-2,1:-1];dv=P[1:-1,2:]-P[1:-1,:-2];N=np.cross(du,dv);N/=np.linalg.norm(N,axis=-1,keepdims=True)+1e-9;N*=np.sign(N[...,2:3]+1e-9);C=P[1:-1,1:-1]
    ar=np.linalg.norm(np.cross(du,dv),axis=-1);ok=(C[...,2]>zmin)&(N[...,2]>nzmin)&(C[...,1]>-6)&(C[...,1]<34);w=(ar*ok).ravel();r=np.random.default_rng(graine);k=r.choice(len(w),n,p=w/w.sum(),replace=False);return C.reshape(-1,3)[k],r
