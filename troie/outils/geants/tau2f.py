# outils de maillage
import numpy as np
def sub(v,f):   # chaque triangle en quatre, puis un peu de lissage
    E=np.sort(np.concatenate([f[:,[0,1]],f[:,[1,2]],f[:,[2,0]]]),1);k=E[:,0].astype(np.int64)*len(v)+E[:,1];u,ix,inv=np.unique(k,return_index=True,return_inverse=True);m=inv.reshape(3,-1).T+len(v);V=np.r_[v,(v[E[ix,0]]+v[E[ix,1]])/2];a,b,c=f.T;x,y,w=m.T;return V,np.concatenate([np.c_[a,x,w],np.c_[x,b,y],np.c_[w,y,c],np.c_[x,y,w]])
def adoucir(v,f,n,l=.5):
    from scipy.sparse import coo_matrix
    E=np.concatenate([f[:,[0,1]],f[:,[1,2]],f[:,[2,0]]]);A=coo_matrix((np.ones(len(E)*2),(np.r_[E[:,0],E[:,1]],np.r_[E[:,1],E[:,0]])),(len(v),)*2).tocsr();A.data[:]=1;d=np.asarray(A.sum(1)).ravel()[:,None]
    for i in range(n*2):v=v+(l if i%2==0 else -l*1.02)*((A@v)/d-v)
    return v,A,d
