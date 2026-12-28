# squelette : positions des articulations au repos, retrouvées depuis les poses du jeu ; puis pose libre
import numpy as np, sys
sys.path.insert(0,'/tmp/st')
from pose import M,lire,H
NOMS=M['noms'];ID={n:i for i,n in enumerate(NOMS)}
PAR={'spine_01':'pelvis','spine_02':'spine_01','spine_03':'spine_02','neck_01':'spine_03','Head':'neck_01','clavicle_l':'spine_03','upperarm_l':'clavicle_l','lowerarm_l':'upperarm_l','hand_l':'lowerarm_l','clavicle_r':'spine_03','upperarm_r':'clavicle_r','lowerarm_r':'upperarm_r','hand_r':'lowerarm_r','thigh_l':'pelvis','calf_l':'thigh_l','foot_l':'calf_l','ball_l':'foot_l','thigh_r':'pelvis','calf_r':'thigh_r','foot_r':'calf_r','ball_r':'foot_r','arme':'hand_r','bouclier':'lowerarm_l'}
OS=np.frombuffer(lire('os_h').tobytes(),np.float16).astype(float).reshape(-1,35,3,4)
J={}
for c,p in PAR.items():
    A=OS[::7,ID[c]]-OS[::7,ID[p]];a=A[:,:,:3].reshape(-1,3);b=-A[:,:,3].reshape(-1);x,r,_,s=np.linalg.lstsq(a,b,rcond=None);J[c]=x
def rot(axe,deg):
    a=np.array(axe,float);a/=np.linalg.norm(a);t=np.radians(deg);K=np.array([[0,-a[2],a[1]],[a[2],0,-a[0]],[-a[1],a[0],0]]);return np.eye(3)+np.sin(t)*K+(1-np.cos(t))*K@K
def pose_libre(R):
    """R: nom -> matrice 3x3 dans le repère du monde au repos, appliquée autour de l'articulation après le parent"""
    G={'pelvis':(R.get('pelvis',np.eye(3)),np.zeros(3))};out=np.zeros((35,3,4));
    def g(n):
        if n in G: return G[n]
        Rp,tp=g(PAR[n]);r=R.get(n,np.eye(3));Rn=Rp@r;j=J[n];t=Rp@j+tp-Rn@j;G[n]=(Rn,t);return G[n]
    for n in NOMS:
        if n=='pelvis' or n in PAR: a,b=g(n)
        else: a,b=np.eye(3),np.array([0,-99,0.])
        out[ID[n],:,:3]=a;out[ID[n],:,3]=b
    return out,G
if __name__=='__main__':
    for k,v in J.items(): print(k,np.round(v,3))
