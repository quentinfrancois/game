import sys; sys.path.insert(0,'/tmp/pj')
from zones import *
from scipy.sparse import coo_matrix;from scipy.sparse.csgraph import connected_components as cc
def comps(n,lod=0):
    q=P_(n);p=lire(q,n+'_p').reshape(-1,4)[:,:3]/32767*3.2;u=lire(q,n+'_u').reshape(-1,2)/65535*2048;j=lire(q,n+'_j').reshape(-1,4)[:,0];i=lire(q,n+f'_i{lod}').reshape(-1,3);_,id=np.unique(np.round(p*4000).astype(int),axis=0,return_inverse=True);id=id.ravel();G=id[i];N=id.max()+1;A=coo_matrix((np.ones(2*len(i)),(np.r_[G[:,0],G[:,1]],np.r_[G[:,1],G[:,2]])),shape=(N,N));_,l=cc(A,directed=False);return q,p,u,j,i,l[G[:,0]]
if __name__=='__main__':
    for n in sys.argv[1:]:
        q,p,u,j,i,L=comps(n);print('##',n)
        for k in np.unique(L):
            f=i[L==k];a=p[f].reshape(-1,3);J=j[f[:,0]]
            if (J==5).all() or (J>=22).all():continue
            print(len(f),'uv',(np.median(u[f].reshape(-1,2),0)//128*128).astype(int),'min',a.min(0).round(2),'max',a.max(0).round(2),'os',np.bincount(J).argmax())
