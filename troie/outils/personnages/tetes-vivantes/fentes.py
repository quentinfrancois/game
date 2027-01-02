# fentes.py nom : bords libres et sommets jumeaux aux poids différents, par matière
import sys,json,numpy as np
D='/home/user/game/troie/donnees/';M=json.load(open(D+'nymphes.json'));b=open(D+'nymphes.bin','rb').read();n=sys.argv[1]
Ty=dict(Int16Array='i2',Int8Array='i1',Uint16Array='u2',Uint8Array='u1')
def L(k):o,c,t=M['table'][n+k];return np.frombuffer(b,Ty[t],c,o)
p=L('_p').reshape(-1,4)[:,:3];j=L('_j').reshape(-1,4);w=L('_w').reshape(-1,4);t=L('_t').reshape(-1,4);vi=L('_v').reshape(-1,4);I=L('_i0').reshape(-1,3).astype(int)
z=t[:,2]/65535;k=np.round(t[:,0]/65535*8).astype(int)
for nom,sel in dict(peau=(z>.34)&(z<.45),robe=(z<.3)&((k==2)|(k==3))).items():
    f=I[sel[I].all(1)];u,inv=np.unique(p,axis=0,return_inverse=True);inv=inv.ravel();g=inv[f];ok=(g[:,0]!=g[:,1])&(g[:,1]!=g[:,2])&(g[:,0]!=g[:,2]);f=f[ok];g=g[ok]
    e=np.sort(np.r_[g[:,[0,1]],g[:,[1,2]],g[:,[2,0]]],1);ue,c=np.unique(e,axis=0,return_counts=True);bo=ue[c==1];P=u/32767*3.2;mi=P[bo].mean(1);print(nom,len(f),'bords libres',len(bo),'hauteurs',np.round(np.percentile(mi[:,1],[0,10,25,50,75,90,100]),2) if len(bo) else '')
    # jumeaux
    v=np.unique(f);W=np.zeros((len(v),40));
    for a in range(4):np.add.at(W,(np.arange(len(v)),np.minimum(j[v,a],39)),w[v,a]/255.)
    o=np.argsort(inv[v],kind='stable');iv=inv[v][o];s=iv[1:]==iv[:-1];d=abs(W[o][1:]-W[o][:-1]).max(1)[s];dv=abs(vi[v][o][1:].astype(int)-vi[v][o][:-1]).max(1)[s];print('  jumeaux',s.sum(),'poids différents',(d>.005).sum(),d.max() if len(d) else 0,'vie différente',(dv>0).sum())
    # jumeaux presque : à moins de 0,4 mm sans être égaux
    from scipy.spatial import cKDTree
    bp=np.unique(bo);tr=cKDTree(P[bp]);q=tr.query_pairs(.0006);print('  presque jumeaux au bord',len(q))
