# retire des corps des dix héros ce que leur nouvelle tête porte désormais : cheveux, barbes, bandeaux, couronnes, casques
import sys,json,numpy as np;sys.path[:0]=['/home/user/game/troie/outils/personnages']
D='/home/user/game/troie/donnees/';m=json.load(open(D+'hommes.json'));b=bytearray(open(D+'hommes.bin','rb').read());T={'f':np.float32}
from visages import lire
for n in ('achille','hector','agamemnon','diomede','enee','menelas','patrocle','ulysse','paris','ajax'):
    L=lambda k:lire(m,bytes(b),n+k);p=L('_p').reshape(-1,4)[:,:3]/32767*3.2;t=L('_t').reshape(-1,4)/65535;j=L('_j').reshape(-1,4);w=L('_w').reshape(-1,4).astype(float);N=lire(m,bytes(b),m['types'][n]['tenue']+'_p').size//4;te=(w*(j==5)).sum(1)/w.sum(1)
    for l in range(3):
        e=m['table'][n+'_i%d'%l];f0=lire(m,bytes(b),n+'_i%d'%l);f=f0.reshape(-1,3).astype(int);a=N if f.min()>=N else 0;q=f-a;ote=(te[q]>.85).all(1)&(p[q][:,:,1]>1.14).all(1)&(t[q][:,:,0]>.5).all(1);g=f[~ote].astype(f0.dtype)
        if l==0:print(n,e,f0.dtype,'retirés',ote.sum(),'sur',len(f),'reste avec la tête',((te[q]>.5).all(1)&~ote).sum(),'zones t.x retirées',np.unique(t[q][ote][:,:,0].round(2)))
        if '--ecrire' in sys.argv:r=g.tobytes();b[e[0]:e[0]+f0.nbytes]=r+bytes(f0.nbytes-len(r));e[1]=int(g.size)
if '--ecrire' in sys.argv:open(D+'hommes.bin','wb').write(bytes(b));json.dump(m,open(D+'hommes.json','w'),separators=(',',':'));print('écrit')
