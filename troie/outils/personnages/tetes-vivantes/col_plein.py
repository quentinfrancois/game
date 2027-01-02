# Le haut du buste des hommes : la peau rangée sous l'étoffe laissait, au ras du col, des dents et des trous par où l'on voyait le décor. Chaque creux du bord reçoit son triangle.
import json,sys,numpy as np
D=sys.argv[1] if len(sys.argv)>1 else '/home/user/game/troie/donnees/'
Ty={'Int16Array':'i2','Int8Array':'i1','Uint16Array':'u2','Uint8Array':'u1'}
m=json.load(open(D+'hommes.json'));b=open(D+'hommes.bin','rb').read();T={k:np.frombuffer(b,Ty[c],n,o).copy() for k,(o,n,c) in m['table'].items()}
def combler(p,nr,peau,I,tours=3):
    cle=np.unique(np.round(p*4e3).astype('i8'),axis=0,return_inverse=True)[1].ravel();ajout=[]
    for _ in range(tours):
        F=np.concatenate([I]+[np.array(a).reshape(-1,3) for a in ajout]).astype('i8');F=F[peau[F].all(1)];E={}
        for f in F:
            for a,c in((0,1),(1,2),(2,0)):E[(cle[f[a]],cle[f[c]])]=(f[a],f[c])
        B={k:v for k,v in E.items() if (k[1],k[0]) not in E};suite={}
        for k,v in B.items():suite.setdefault(k[0],[]).append((k,v))
        neufs=[];pris=set()
        cand=[]
        for k,v in B.items():
            for k2,v2 in suite.get(k[1],[]):
                if k2[1]==k[0]:continue
                A,M,C=p[v[0]],p[v[1]],p[v2[1]];q=p[[v[0],v[1],v2[1]]]
                if q[:,1].min()<1.40 or q[:,1].max()>1.60 or abs(q[:,0]).max()>.17 or np.linalg.norm(A-C)>.075:continue
                g=np.cross(M-C,A-C);s=np.linalg.norm(g)
                if s<4e-6:continue
                n=nr[[v[0],v[1],v2[1]]].mean(0);d=(g/s)@(n/max(np.linalg.norm(n),1e-6))
                if d>.62:cand.append((np.linalg.norm(A-C),k,k2,(v2[1],v[1],v[0])))
        for l,k,k2,t in sorted(cand,key=lambda a:a[0]):
            if k in pris or k2 in pris:continue
            pris|={k,k2};neufs.append(t)
        if not neufs:break
        ajout.append(neufs)
    return np.array([t for a in ajout for t in a],int).reshape(-1,3)
for n in sorted({t['tenue'] for t in m['types'].values() if 'tenue' in t}):
    p=T[n+'_p'].reshape(-1,4)[:,:3]/32767*3.2;nr=T[n+'_n'].reshape(-1,4)[:,:3]/127.;peau=abs(T[n+'_t'].reshape(-1,4)[:,0].astype(int)-8192)<2000
    for l in('_i0','_is','_i1'):
        I=T[n+l].reshape(-1,3);a=combler(p,nr,peau,I);print(n,l,len(I),'+',len(a));T[n+l]=np.concatenate([I,a.astype(I.dtype)]).ravel()
B=bytearray();tb={}
for k,(o,n,c) in m['table'].items():
    while len(B)%4:B.append(0)
    tb[k]=[len(B),int(T[k].size),c];B.extend(T[k].tobytes())
m['table']=tb;open(D+'hommes.bin','wb').write(bytes(B));json.dump(m,open(D+'hommes.json','w'),separators=(',',':'));print(len(b),'->',len(B))
