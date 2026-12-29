import json,numpy as np
D='/home/user/game/troie/donnees/';T=json.load(open(D+'tetes.json'));B=open(D+'tetes.bin','rb').read()
Ty={'Int16Array':'<i2','Int8Array':'i1','Uint16Array':'<u2','Uint8Array':'u1'}
def L(r):o,n,c=r;return np.frombuffer(B,Ty[c],n,o)
def base(k):
    # la tête sans ses mèches : positions, normales, repères d'image, os, poids, vie, triangles des trois finesses
    t=T[k];p=L(t['p']).reshape(-1,3)/32767*3.2;te=L(t['t']).reshape(-1,4);no=L(t['no']).reshape(-1,4)[:,:3]/127.;j=L(t['j']).reshape(-1,4);w=L(t['w']).reshape(-1,4);v=np.zeros((len(p),4),'i1');a=L(t['v']).reshape(-1,4);v[:len(a)]=a
    g=te[:,2]<50000;ix=np.cumsum(g)-1;I=[]
    for i in t['i']:f=L(i).reshape(-1,3);I.append(ix[f[g[f].all(1)]])
    return dict(p=p[g].astype('f8'),n=no[g].astype('f8'),t=te[g],j=j[g],w=w[g],v=v[g],i=I,o=t['o'],ton=t['ton'],rig=t['rig'])
