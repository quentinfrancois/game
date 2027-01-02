# la tête de départ : celle du corps MakeHuman lui-même, avec yeux, dents, langue, et ses repères du visage
import sys;sys.path.insert(0,'/tmp/mh2');sys.path.insert(0,'/tmp/tete3d');sys.path.insert(0,'/home/user/game/troie/outils/personnages')
import numpy as np,corps as C;from outils3d import *;from PIL import Image
S=C.S;FU='/tmp/mh3/anny/data/faceunits01/targets/faceunits/'
dF={c:dict(index=(8,14,10,4),middle=(14,20,14,1),ring=(20,24,16,-2),pinky=(24,26,18,-6),thumb=(0,0,0),pouce=[(12,14,0),(6,2,0),(4,6,0)]) for c in 'lr'}
def groupes():
    G={};g='';F=[]
    for l in open(S+'3dobjs/base.obj'):
        if l.startswith('g '):g=l.split()[1]
        elif l.startswith('f '):G.setdefault(g,[]).append([int(x.split('/')[0])-1 for x in l.split()[1:]])
    return {k:np.array(v) for k,v in G.items() if not k.startswith('joint')}
def unite(n,N):
    d=np.zeros((N,3))
    for l in open(FU+n+'.target'):
        if l[0]=='#' or not l.strip():continue
        a=l.split();d[int(a[0])]+=[float(x) for x in a[1:4]]
    return d
def tri(f):
    t=np.r_[f[:,[0,1,2]],f[:,[0,2,3]]];return t[(t[:,0]!=t[:,1])&(t[:,1]!=t[:,2])&(t[:,2]!=t[:,0])] # les éventails ont des carrés à trois coins
if __name__=='__main__':
    B=C.corps('f',dict(C.FEMME_,**{f'{c}-ear-{k}':a for c in 'lr' for k,a in (('wing-decr',1.),('scale-decr',.6),('lobe-decr',.5))}),dF,1.70,tronc=(1.03,1.0));G=groupes();x=B['tout'];N=len(x);print({k:v.shape for k,v in G.items()})
    for k in('helper-l-eye','helper-upper-teeth','helper-lower-teeth','helper-tongue'):q=x[np.unique(G[k])];print(k,len(q),q.min(0).round(4),q.max(0).round(4))
    U={}
    import os
    for f in sorted(os.listdir(FU)):U[f[:-7]]=(unite(f[:-7],N)*B['k']).astype('f4')
    np.savez_compressed('/tmp/mh2/base.npz',x=x,w=B['poids'],f=B['f'],ft=B['ft'],vt=B['vt'],**{'g_'+k:v for k,v in G.items()},**{'u_'+k:v for k,v in U.items()})
    from vue import vue
    T=np.r_[tri(B['f']),tri(G['helper-l-eye']),tri(G['helper-r-eye']),tri(G['helper-upper-teeth']),tri(G['helper-lower-teeth']),tri(G['helper-tongue'])];h=(x[T][:,:,1].min(1)>1.40)&(abs(x[T][:,:,0]).max(1)<.14);T=T[h]
    R=[]
    for d in({},dict(jawOpen=.7),dict(mouthSmileLeft=1,mouthSmileRight=1),dict(mouthPucker=1),dict(eyeBlinkLeft=1,eyeBlinkRight=1),dict(mouthStretchLeft=1,mouthStretchRight=1),dict(mouthLowerDownLeft=1,mouthLowerDownRight=1,mouthUpperUpLeft=1,mouthUpperUpRight=1),dict(mouthPressLeft=1,mouthPressRight=1,mouthRollLower=.5),dict(browInnerUp=1,browOuterUpLeft=1,browOuterUpRight=1)):
        v=x+sum([U[k]*a for k,a in d.items()],np.zeros_like(x));R.append(vue(v,T,1.64,3000,N=500,a=.35))
    Image.fromarray(np.vstack([np.hstack(R[i:i+3]) for i in(0,3,6)])).save('/tmp/vues/Z.jpg')
