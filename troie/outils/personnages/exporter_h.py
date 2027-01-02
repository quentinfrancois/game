# 7. Les hommes : chaque type reçoit un corps neuf et garde casque, armes, bouclier et carquois ; les anciens corps quittent les vieux paquets
import sys,json,pickle,subprocess,numpy as np; sys.path.insert(0,'/tmp/pj')
import exporter as X,zones as Z,comps as Co
D=X.D
# les modèles d'origine viennent de la version en ligne : la chaîne se relance autant de fois que l'on veut
import io
OLD={}
for f in('soldats','heros'):g=lambda e:subprocess.check_output(['git','-C',D,'show',f'e746f4b:troie/donnees/{f}.{e}']);OLD[f]=(json.loads(g('json')),g('bin'))
Z.P_=Co.P_=lambda n:next(v for v in OLD.values() if n in v[0]['types'])
TENUE=dict(achille='apparat',agamemnon='apparat',menelas='bronze',ajax='bronze',diomede='bronze',patrocle='bronze',ulysse='lin',hector='apparat',enee='bronze',paris='lin',nestor='lin',idomenee='bronze',hoplite='bronze',myrmidon='apparat',cavalier='cuir',garde='lin',dardanien='bronze',archer='tunique',archerTroyen='tunique',cocher='tunique')
def ancien(n):
    q,p,u,j,i0,L=Co.comps(n);T=q[0]['types'][n];nr=Z.lire(q,n+'_n').reshape(-1,4)[:,:3]/127.;J4=Z.lire(q,n+'_j').reshape(-1,4);W4=Z.lire(q,n+'_w').reshape(-1,4)
    dos=set()
    for k in np.unique(L):
        f=i0[L==k];a=p[f].reshape(-1,3)
        if (j[f]<22).all() and not (j[f]==5).any() and a[:,2].mean()<-.17 and a[:,1].min()>.9:dos|=set(f.ravel().tolist())
    x,y=u.T;peau=(x<1024)&(y<1024)|(x<512)&(y>=1024)&(y<1536);yeux=(x>=1792)&(y>=1280)&(y<1536)|(x>=1536)&(x<1664)&(y>=1920);poil=(x>=1536)&(y>=1024)&(y<1536)|(x>=1024)&(x<1536)&(y>=1920)&(n in X.__dict__.get('_',()))
    ok=((j>=22)|(j==5)&~peau&~yeux&~poil);ok[list(dos)]=True;out=[]
    for l in range(3):
        k=f'{n}_i{l}' if f'{n}_i{l}' in q[0]['table'] and l<T.get('lods',3) else f"{n}_i{T.get('lods',3)-1}";i=Z.lire(q,k).reshape(-1,3);out.append(i[ok[i].all(1)])
    # ces pièces se dessinent des deux côtés : une seule peau, tournée comme ses normales
    def une(f):
        g=np.cross(p[f[:,1]]-p[f[:,0]],p[f[:,2]]-p[f[:,0]]);d=(g*nr[f].sum(1)).sum(1);b=np.sort(np.unique(np.round(p*2e3).astype('i8'),axis=0,return_inverse=True)[1].ravel()[f],axis=1);ok=set(map(tuple,b[d>=0]));g_=np.array([d[i]>=0 or tuple(b[i]) not in ok for i in range(len(f))],bool);f=f.copy();r=d<0;f[r]=f[r][:,[0,2,1]];return f[g_]
    out=[une(o) if len(o) else o for o in out]
    s=np.unique(np.concatenate([o.ravel() for o in out]));vers=np.zeros(len(p),int);vers[s]=np.arange(len(s));out=[vers[o] for o in out];print('   ancien',n,len(s),[len(o) for o in out],'dos',len(dos))
    return dict(v=p[s],f=out[0],lod=out[1:],n=nr[s],uv=u[s]/2048,j=J4[s],w8=W4[s],cl=5,s=np.zeros(len(s)))
def retirer(f,types):
    m,b=OLD[f];B=bytearray();T={}
    for k,(o,n,t) in m['table'].items():
        if any(k.startswith(x+'_') for x in types):continue
        while len(B)%4:B.append(0)
        T[k]=[len(B),n,t];B.extend(b[o:o+n*(2 if '16' in t else 1)])
    m=dict(m,table=T,types={k:v for k,v in m['types'].items() if k not in types});open(D+f+'.bin','wb').write(bytes(B));json.dump(m,open(D+f+'.json','w'),separators=(',',':'));print(f,len(b)/1e6,'->',len(B)/1e6)
SOLDATS=set('hoplite myrmidon cavalier garde dardanien archer archerTroyen cocher'.split())
def ecrire(MO):
    """chaque tenue n'est écrite qu'une fois ; un type = une tenue + ses pièces à lui (casque, armes, bouclier, carquois)"""
    B=bytearray();T={};Ty={}
    def met(k,a):
        while len(B)%4:B.append(0)
        T[k]=[len(B),int(a.size),{'i2':'Int16Array','i1':'Int8Array','u2':'Uint16Array','u1':'Uint8Array'}[a.dtype.str[1:]]];B.extend(a.tobytes())
    def bloc(nom,L,lods):
        V=[];N=[];U=[];J=[];W=[];TE=[];VI=[];I=[[] for _ in lods];n0=0;L=[a for q in L for a in([q]+[dict(p,seul=l) for l,p in q.get('loin',{}).items()])]
        for q in L:
            n=len(q['v']);j,w=(q['j'],q['w8']) if 'j' in q else X.quatre(q['w']);cl=q['cl'];t=np.zeros((n,4),'u2');t[:,0]=round(cl/8*65535);vi=np.zeros((n,4),'i1')
            if cl==2:vi[:,0]=np.clip(q['s'],0,1)*127;vi[:,3]=6 if q['s'].max()>0 else 0
            V.append(q['v']);N.append(q['n']);U.append(q['uv']);J.append(j);W.append(w);TE.append(t);VI.append(vi)
            for m,l in enumerate(lods):
                if 'seul' in q:f=q['f'] if l==q['seul'] else q['f'][:0]
                elif 'loin' in q and l>=1:f=q['f'][:0]
                elif 'lod' in q:f=q['f'] if l==0 else q['lod'][l-1]
                elif l==0:f=q['f']
                elif l==.5:f=X.simpl(q['v'],q['n'],q['uv'],q['f'],int(len(q['f'])*.62),cl) if len(q['f'])>90 else q['f']
                else:f=X.simpl(q['v'],q['n'],q['uv'],q['f'],int(q.get('bud',{}).get(l,X.BUD[l][cl])*(.62 if l==1 else .5)),cl)
                I[m].append(f+n0)
            n0+=n
        v=np.concatenate(V);p=np.zeros((n0,4),'i2');p[:,:3]=np.round(v/3.2*32767);nn=np.zeros((n0,4),'i1');no=np.concatenate(N);nn[:,:3]=np.round(no/np.maximum(np.linalg.norm(no,axis=1,keepdims=True),1e-9)*127);idx=[np.concatenate(i).astype('i8') for i in I];tout=np.concatenate([i.ravel() for i in idx]);_,pr=np.unique(tout,return_index=True);s=tout[np.sort(pr)];vers=np.zeros(n0,'i8');vers[s]=np.arange(len(s))
        met(nom+'_p',p[s]);met(nom+'_n',nn[s]);met(nom+'_u',np.round(np.clip(np.concatenate(U),0,1)*65535).astype('u2')[s]);met(nom+'_j',np.concatenate(J).astype('u1')[s]);met(nom+'_w',np.concatenate(W).astype('u1')[s]);met(nom+'_t',np.concatenate(TE)[s]);met(nom+'_v',np.concatenate(VI)[s])
        for l,i in zip(lods,idx):met(nom+('_is' if l==.5 else f'_i{l}'),vers[i].astype('u2'))
        return len(s),[len(i) for i in idx]
    te={k:bloc('t'+k,L,(0,.5,1,2)) for k,L in MO.items()};print(te)
    for n,t in TENUE.items():
        a=bloc(n,[ancien(n)],(0,1,2));k=te[t];Ty[n]=dict(sommets=k[0]+a[0],rig='h',lods=3,neuf=1,tenue='t'+t,**({'s':1} if n in SOLDATS else {}));print(n,Ty[n]['sommets'],[k[1][1 if n in SOLDATS else 0]+a[1][0],k[1][2]+a[1][1],k[1][3]+a[1][2]])
    open(D+'hommes.bin','wb').write(bytes(B));json.dump(dict(table=T,types=Ty),open(D+'hommes.json','w'),separators=(',',':'));print('hommes',len(B)/1e6,'Mo')
if __name__=='__main__':
    ecrire(pickle.load(open('/tmp/pj/hommes.pkl','rb')));X.images('/tmp/pj/hommes-im.npz','hommes',c=2048,r=2048,m=1024)
    for f in OLD:retirer(f,[n for n in TENUE if n in OLD[f][0]['types']])
