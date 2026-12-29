# 6. l'écriture : un fichier de nombres, sa table, et deux images par géant
import numpy as np,pickle,json,sys
from PIL import Image
D='/home/user/game/troie/donnees/';B=bytearray();T={};Y={}
def mettre(k,a):
    while len(B)%4:B.append(0)
    T[k]=[len(B),int(a.size),{'int16':'Int16Array','uint16':'Uint16Array','uint8':'Uint8Array'}[a.dtype.name]];B.extend(a.tobytes())
srgb=lambda x:np.where(x<=.0031308,x*12.92,1.055*np.maximum(x,1e-9)**(1/2.4)-.055)
for nom in sys.argv[1:]:
    S=pickle.load(open('cuit_%s.pkl'%nom,'rb'));L=[]
    for l in range(4):
        q=S[l];p=np.c_[q['p'][:,0],q['p'][:,2],-q['p'][:,1]];n=np.c_[q['n'][:,0],q['n'][:,2],-q['n'][:,1]];w=q['w'];o=np.argsort(-w,1)[:,:4];g=np.take_along_axis(w,o,1);g=g/np.maximum(g.sum(1,keepdims=True),1e-6);e=np.floor(g*255);e[:,0]+=255-e.sum(1);k=f'{nom}{l}';assert abs(p).max()<2.5
        et=q['etoffe'] if 'etoffe' in q else np.zeros(len(p));i=q['i']
        # l'ordre des sommets suit celui des faces : la carte graphique les relit moins souvent
        u,ix=np.unique(i.ravel(),return_index=True);or_=u[np.argsort(ix)];r=np.full(len(p),-1);r[or_]=np.arange(len(or_));i=r[i];s=lambda a:a[or_]
        mettre(k+'_p',np.round(np.c_[s(p),np.zeros(len(or_))]/2.5*32767).astype('int16'));mettre(k+'_n',np.round(np.c_[s(n),s(et)]*32767).astype('int16'));mettre(k+'_u',np.round(np.clip(s(q['u']),0,1)*65535).astype('uint16'));mettre(k+'_j',s(o).astype('uint8'));mettre(k+'_w',s(e).astype('uint8'));mettre(k+'_i',i.astype('uint16'));L.append([len(or_),len(i)]);assert len(or_)<65535
    Y[nom]=dict(finesses=L);im=S['im'];ao=np.clip(im['ombre'].astype('f4')[:,:,:1],0,1);c=im['couleur'].astype('f4')*(.34+.66*ao)*{'minotaure':1.55}.get(nom,1.);c=np.clip(srgb(np.clip(c,0,1)),0,1);Image.fromarray((c*255+.5).astype('u1')).save(f'{D}geant-{nom}.webp',quality=86,method=6)
    n=im['normale'].astype('f4').copy();m_=im['matiere'].astype('f4')[:,:,0];n[:,:,2]=np.interp(m_,[0,.16,.34,.50,.70,.80,.84,.925,.96,1],[0,.10,.34,.50,.60,.74,.76,.76,1,1]);v=(n[:,:,:2].sum(2)==0);n[v]=(.5,.5,.52);Image.fromarray((np.clip(n,0,1)*255+.5).astype('u1')).save(f'{D}geant-{nom}-relief.webp',quality=90,method=6,exact=True)
    print(nom,L)
open(D+'geants.bin','wb').write(B);json.dump(dict(table=T,types=Y),open(D+'geants.json','w'),separators=(',',':'));print(len(B))
