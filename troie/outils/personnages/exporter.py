# 5. Du modèle au jeu : sommets, poids, niveaux de détail, dans un paquet lu par chargerSoldats ; et les trois images
import sys,json,pickle,ctypes,numpy as np,meshoptimizer as mo; sys.path.insert(0,'/tmp/pj')
from PIL import Image
D='/home/user/game/troie/donnees/'
BUD={1:{'corps':900,2:1500,1:900,4:1300,0:520,'tete':800,3:600,5:900},2:{'corps':250,2:480,1:260,4:380,0:90,'tete':260,3:200,5:300}}
from meshoptimizer._loader import lib as L_
SIMP=L_.meshopt_simplifyWithAttributes;_p=ctypes.c_void_p;_z=ctypes.c_size_t;SIMP.restype=_z;SIMP.argtypes=[_p,_p,_z,_p,_z,_z,_p,_z,_p,_z,_p,_z,ctypes.c_float,ctypes.c_uint,_p]
def simpl(v,n,uv,f,cible,classe):
    if len(f)<=cible:return f
    if cible==0:return f[:0]
    f=np.ascontiguousarray(f.astype('u4'));at=np.ascontiguousarray(np.c_[n,uv*2].astype('f4'));out=np.zeros(f.size,'u4');er=np.zeros(1,'f4')
    p=np.ascontiguousarray(v.astype('f4'));w=np.array([.25]*3+[.4]*2,'f4');k=SIMP(out.ctypes.data,f.ctypes.data,f.size,p.ctypes.data,len(p),12,at.ctypes.data,20,w.ctypes.data,5,None,cible*3,.25,0 if classe==1 else 8,None);r=out[:k].reshape(-1,3).copy()
    return r
def quatre(w):
    i=np.argsort(-w,1)[:,:4];q=np.take_along_axis(w,i,1);q=q/q.sum(1,keepdims=True);b=np.floor(q*255).astype(int);b[:,0]+=255-b.sum(1);i=np.where(b>0,i,0);return i.astype('u1'),b.astype('u1')
def meches_loin(f,n,garde,cible):pass
def ecrire(sortie,MO,atlas,rig,extra=None,tete_lod=None):
    B=bytearray();T={};Ty={}
    def met(k,a):
        while len(B)%4:B.append(0)
        T[k]=[len(B),int(a.size),{'i2':'Int16Array','i1':'Int8Array','u2':'Uint16Array','u1':'Uint8Array'}[a.dtype.str[1:]]];B.extend(a.tobytes())
    for nom,M in MO.items():
        V=[];N=[];U=[];J=[];W=[];TE=[];VI=[];I=[[],[],[]];n0=0
        for q in M['pieces']:
            if not len(q['v']):continue
            n=len(q['v']);j,w=(q['j'],q['w8']) if 'j' in q else quatre(q['w']);t=np.zeros((n,4),'u2');cl=q['cl'];t[:,0]=round(cl/8*65535);t[:,1]=np.clip(q['s'],0,1)*65535;vi=np.zeros((n,4),'i1')
            if cl in(2,3,4,5):vi[:,0]=np.clip(q['s'],0,1)*127;vi[:,3]=7 if cl==4 else 6
            V.append(q['v']);N.append(q['n']);U.append(q['uv']);J.append(j);W.append(w);TE.append(t);VI.append(vi);I[0].append(q['f']+n0)
            for l in(1,2):
              if 'lod' in q:I[l].append(q['lod'][l-1]+n0)
              else:I[l].append(simpl(q['v'],q['n'],q['uv'],q['f'],q.get('bud',{}).get(l,BUD[l][cl]),cl)+n0)
            n0+=n
        q=M['tete']
        if q is not None:
            n=len(q['v']);V.append(q['v']);N.append(q['n']);U.append(np.full((n,2),300/65535));J.append(q['j']);W.append(q['w8']);TE.append(q['t'].astype('u2'));VI.append(q['vie'].astype('i1'));I[0].append(q['f']+n0);tu=q['t'][:,:2]/65535.
            for l in(1,2):
              if 'lod' in q:I[l].append(q['lod'][l-1]+n0)
              else:I[l].append(simpl(q['v'],q['n'],tu,q['f'],BUD[l]['tete'],9)+n0)
            n0+=n
        v=np.concatenate(V);assert n0<65536,(nom,n0);p=np.zeros((n0,4),'i2');p[:,:3]=np.round(v/3.2*32767);nn=np.zeros((n0,4),'i1');no=np.concatenate(N);nn[:,:3]=np.round(no/np.maximum(np.linalg.norm(no,axis=1,keepdims=True),1e-9)*127)
        # sommets rangés dans l'ordre où les faces s'en servent : le paquet se serre mieux et la carte graphique lit mieux
        idx=[np.concatenate(i).astype('u4') for i in I];tout=np.concatenate([i.ravel() for i in idx]);_,pr=np.unique(idx[0].ravel(),return_index=True);ordre=idx[0].ravel()[np.sort(pr)];vers=np.zeros(n0,'i8')-1;vers[ordre]=np.arange(len(ordre));s=ordre
        met(nom+'_p',p[s]);met(nom+'_n',nn[s]);met(nom+'_u',np.round(np.clip(np.concatenate(U),0,1)*65535).astype('u2')[s]);met(nom+'_j',np.concatenate(J).astype('u1')[s]);met(nom+'_w',np.concatenate(W).astype('u1')[s]);met(nom+'_t',np.concatenate(TE)[s]);met(nom+'_v',np.concatenate(VI)[s])
        for l,i in enumerate(idx):r=vers[i];r=r[(r>=0).all(1)];met(f'{nom}_i{l}',r.astype('u2'));idx[l]=r
        Ty[nom]=dict(sommets=int(len(s)),rig=rig,lods=3,neuf=1,**({} if M['tete'] is None else {'entier':1}));print(nom,len(s),[len(i) for i in idx])
    meta=dict(table=T,types=Ty)
    if extra:extra(B,T,meta,met)
    open(D+sortie+'.bin','wb').write(bytes(B));json.dump(meta,open(D+sortie+'.json','w'),separators=(',',':'));print(sortie,len(B)/1e6,'Mo')
def images(npz,nom,c=2048,r=2048,m=1024,q=(84,86,80)):
    z=np.load(npz);a=z['a']
    im=Image.fromarray(np.dstack([z['c'],a])) if (a<255).any() else Image.fromarray(z['c'])
    im.resize((c,c),Image.LANCZOS).save(D+nom+'-couleur.webp',quality=q[0],method=6,exact=True,alpha_quality=90);Image.fromarray(z['r']).resize((r,r),Image.LANCZOS).save(D+nom+'-relief.webp',quality=q[1],method=6);Image.fromarray(z['m']).resize((m,m),Image.BOX).save(D+nom+'-matiere.webp',quality=q[2],method=6)
    import os
    for k in('couleur','relief','matiere'):print(nom,k,os.path.getsize(D+f'{nom}-{k}.webp')//1024,'Ko')
if __name__=='__main__':
    # les gestes des nymphes restent ceux d'avant : on les reprend dans l'ancien paquet
    import subprocess
    old=json.loads(subprocess.check_output(['git','-C',D,'show','e746f4b:troie/donnees/nymphes.json']));ob=subprocess.check_output(['git','-C',D,'show','e746f4b:troie/donnees/nymphes.bin']);o,n,_=old['table']['ex_f'];ex=np.frombuffer(ob,'u2',n,o)
    def extra(B,T,meta,met):met('ex_f',ex);meta['clips_f']=old['clips_f'];meta['images_f']=old['images_f']
    ecrire('nymphes',pickle.load(open('femmes.pkl','rb')),'femmes','f',extra);images('femmes-im.npz','femmes')
