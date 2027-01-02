# affiner.py entrée sortie : deux fois plus de finesse, deux fois, tout autour du nez du corps de départ (les points d'avant gardent leur numéro)
import sys,numpy as np
def bouche(B):
    """l'intérieur de la bouche passe derrière le nez : on n'y touche pas"""
    from scipy.sparse import csr_matrix;from scipy.sparse.csgraph import connected_components
    q=B['vt'][B['ft']].mean(1);D=(q[:,0]>.755)&(q[:,1]<.145)&(abs(B['x'][B['f']].mean(1)[:,0])<.1);f=B['f'][D];n=len(B['x']);a=np.r_[f[:,0],f[:,1],f[:,2]];b=np.r_[f[:,1],f[:,2],f[:,3]];c=connected_components(csr_matrix((np.ones(len(a)),(a,b)),(n,n)),directed=False)[1][f[:,0]];k,m=np.unique(c,return_counts=True);print('pièces',m);r=D.copy();r[D]=c==k[m.argmax()];return r
def diviser(B,zone):
    """coupe en quatre les carrés de la zone ; les voisins sont raccordés sans jour"""
    f=B['f'];ft=B['ft'];x=B['x'];N=len(x);nt=len(B['vt']);tr=f[:,2]==f[:,3];dans=zone(x[f]).all(1)&~tr&~bouche(B)
    ar={};Px=[];tx={};Pt=[]
    def mi(a,b):
        k=(min(a,b),max(a,b))
        if k not in ar:ar[k]=N+len(Px);Px.append([k[0],k[1],k[0],k[1]])
        return ar[k]
    def mt(a,b):
        k=(min(a,b),max(a,b))
        if k not in tx:tx[k]=nt+len(Pt);Pt.append([k[0],k[1],k[0],k[1]])
        return tx[k]
    nf=[];nft=[]
    for q,u in zip(f[dans],ft[dans]):
        m=[mi(q[i],q[(i+1)%4]) for i in range(4)];w=[mt(u[i],u[(i+1)%4]) for i in range(4)];c=N+len(Px);Px.append(list(q));ct=nt+len(Pt);Pt.append(list(u))
        for i in range(4):nf.append([q[i],m[i],c,m[i-1]]);nft.append([u[i],w[i],ct,w[i-1]])
    rf=[];rft=[];de=[]
    for k,(q,u) in enumerate(zip(f[~dans],ft[~dans])):
        co=[i for i in range(4) if (min(q[i],q[(i+1)%4]),max(q[i],q[(i+1)%4])) in ar and q[i]!=q[(i+1)%4]]
        if not co:rf.append(q);rft.append(u);continue
        # un éventail autour d'un point au milieu
        bo=[];bt=[]
        for i in range(4):
            if q[i]==q[(i+1)%4]:continue
            bo.append(q[i]);bt.append(u[i])
            if i in co:bo.append(mi(q[i],q[(i+1)%4]));bt.append(mt(u[i],u[(i+1)%4]))
        n=len(bo);c=N+len(Px);Px.append([q[0],q[1],q[2],q[3]]);ct=nt+len(Pt);Pt.append(list(u))
        for i in range(n):rf.append([bo[i],bo[(i+1)%n],c,c]);rft.append([bt[i],bt[(i+1)%n],ct,ct])
    Px=np.array(Px);Pt=np.array(Pt);C=dict(B);F=np.array(rf+nf);T=np.array(rft+nft);C['f']=F;C['ft']=T
    if 'g_body' in C and len(C['g_body'])==len(f):C['g_body']=F
    for k,a in B.items():
        if a.ndim and len(a)==N and k not in('f','ft'):C[k]=np.r_[a,a[Px].mean(1).astype(a.dtype)] if k!='vt' else a
    C['vt']=np.r_[B['vt'],B['vt'][Pt].mean(1)];return C
if __name__=='__main__':
    B=dict(np.load(sys.argv[1]));na=np.load('/tmp/mh2/narines0.npy');B['narines']=na.astype('f4');x=B['x']
    # le nez : autour de sa pointe, sans les yeux ni la bouche
    nb=np.unique(B['f']);k=nb[(abs(x[nb,0])<.004)&(x[nb,1]>1.60)&(x[nb,1]<1.68)];T=x[k[x[k,2].argmax()]];print('pointe',T)
    z1=lambda p:(abs(p[...,0])<.0275)&(p[...,1]>T[1]-.0235)&(p[...,1]<T[1]+.026)&(p[...,2]>T[2]-.041)
    z2=lambda p:(abs(p[...,0])<.0245)&(p[...,1]>T[1]-.0205)&(p[...,1]<T[1]+.018)&(p[...,2]>T[2]-.038)
    for z in(z1,z2):
        n0=len(B['x']),len(B['f']);B=diviser(B,z);print(n0,'->',len(B['x']),len(B['f']))
    np.savez_compressed(sys.argv[2],**B)
