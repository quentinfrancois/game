import json,sys,numpy as np
D='/home/user/game/troie/donnees/'
M=json.load(open(D+'soldats.json'));H=json.load(open(D+'heros.json'));bM=open(D+'soldats.bin','rb').read();bH=open(D+'heros.bin','rb').read()
Ty={'Int16Array':np.int16,'Int8Array':np.int8,'Uint16Array':np.uint16,'Uint8Array':np.uint8}
def lire(k):
    q,b=(M,bM) if k in M['table'] else (H,bH);o,n,c=q['table'][k];return np.frombuffer(b,Ty[c],n,o)
def poser(n,clip,f=0):
    T=M['types'].get(n) or H['types'][n];r=T['rig'];os=np.frombuffer(lire('os_'+r).tobytes(),np.float16).astype(float).reshape(-1,35,3,4)
    C=M['rigs'][r]['clips'][clip];X=os[C['start']+f]
    p=lire(n+'_p').reshape(-1,4)[:,:3]/32767*3.2;j=lire(n+'_j').reshape(-1,4);w=lire(n+'_w').reshape(-1,4)/255.;w=w/w.sum(1,keepdims=True)
    A=(X[j]*w[:,:,None,None]).sum(1);P=np.concatenate([p,np.ones((len(p),1))],1);q=np.einsum('nij,nj->ni',A,P)
    I=lire(n+'_i0').reshape(-1,3);uv=lire(n+'_u').reshape(-1,2)/65535.
    return q,I,uv,p,j,w
if __name__=='__main__':
    for n in sys.argv[1:]:
        q,I,uv,p,j,w=poser(n,'lanceRepos');print(n,q.min(0),q.max(0),len(I))
