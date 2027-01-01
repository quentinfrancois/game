import sys; sys.path.insert(0,'/tmp')
import json,numpy as np
D='/home/user/game/troie/donnees/'
def P_(n):
    for f in('heros','soldats'):
        m=json.load(open(D+f+'.json'))
        if n in m['types']:return m,open(D+f+'.bin','rb').read()
def lire(q,k):
    m,b=q;o,n,t=m['table'][k];return np.frombuffer(b,{'Int16Array':'i2','Int8Array':'i1','Uint16Array':'u2','Uint8Array':'u1'}[t],n,o)
if __name__=='__main__':
    for n in sys.argv[1:]:
        q=P_(n);p=lire(q,n+'_p').reshape(-1,4)[:,:3]/32767*3.2;u=lire(q,n+'_u').reshape(-1,2)/65535*2048;j=lire(q,n+'_j').reshape(-1,4)[:,0];i=lire(q,n+'_i0').reshape(-1,3);J=j[i[:,0]];U=u[i].mean(1)//128*128
        print('##',n,len(p),len(i))
        for g,s in(('tete',J==5),('arme',J>=22),('corps',(J!=5)&(J<22))):
            z,c=np.unique(U[s],axis=0,return_counts=True);o=np.argsort(-c)[:14];print(g,s.sum(),' '.join(f'({int(z[k,0])},{int(z[k,1])}):{c[k]}' for k in o));
        print('os',{int(a):int(b) for a,b in zip(*np.unique(J[J>=22],return_counts=True))})
