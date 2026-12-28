import numpy as np, sys
sys.path.insert(0,'/tmp/st')
from pose import poser,M
from sq import *
def u(v): v=np.array(v,float); return v/np.linalg.norm(v)
def vers(a,b):
    a,b=u(a),u(b);c=np.cross(a,b);s=np.linalg.norm(c);return np.eye(3) if s<1e-9 else rot(c,np.degrees(np.arctan2(s,a@b)))
def bras(R,cote,cible,pole,main):
    """IK deux os : cible = poignet, pole = où va le coude, main = (direction de la main, axe de la prise) dans le monde"""
    s=1 if cote=='l' else -1;o,G=pose_libre(R);cl=G['clavicle_'+cote];P=cl[0]@J['upperarm_'+cote]+cl[1]
    L1=np.linalg.norm(J['lowerarm_'+cote]-J['upperarm_'+cote]);L2=np.linalg.norm(J['hand_'+cote]-J['lowerarm_'+cote]);d=np.array(cible,float)-P;D=min(np.linalg.norm(d),(L1+L2)*.998);d=u(d)
    a=np.arccos(np.clip((L1*L1+D*D-L2*L2)/(2*L1*D),-1,1));n=np.array(pole,float);n=u(n-d*(n@d));E=P+L1*(np.cos(a)*d+np.sin(a)*n);W=P+D*d
    ax=np.array([s,0,0.]);Ru=vers(ax,E-P);Rw1=Ru;Rf=vers(Ru@ax,W-E)@Ru
    dm,gr=main;gr=u(gr);dm=np.array(dm,float);dm=u(dm-gr*(gr@dm));  # repos : main vers s·x, prise selon z
    Rh=np.stack([s*dm,np.cross(gr,s*dm),gr],1)
    # la torsion se répartit sur l'avant-bras
    f=u(W-E);rel=Rh@Rf.T;tw=np.degrees(np.arctan2(np.array([rel[2,1]-rel[1,2],rel[0,2]-rel[2,0],rel[1,0]-rel[0,1]])@f,1+np.trace(rel)-1)) ;Rf=rot(f,tw*.6)@Rf
    R['upperarm_'+cote]=cl[0].T@Rw1;R['lowerarm_'+cote]=Rw1.T@Rf;R['hand_'+cote]=Rf.T@Rh;return W
def statue(nom='hoplite',lance=(-.60,1.50,.30),ecu=(.60,1.10,.16)):
    R={};R['spine_02']=rot([0,1,0],-2);R['clavicle_r']=rot([0,0,1],-6);R['clavicle_l']=rot([0,0,1],-5)
    R['pelvis']=rot([0,0,1],1.5);R['spine_01']=rot([0,0,1],-2.2)
    R['thigh_r']=rot([0,0,1],-5)@rot([0,1,0],-10);R['thigh_l']=rot([0,0,1],6)@rot([0,1,0],16)@rot([1,0,0],-9);R['calf_l']=rot([1,0,0],7);R['foot_l']=rot([0,0,1],-5)@rot([1,0,0],2);R['foot_r']=rot([0,0,1],4)
    Wr=bras(R,'r',lance,(-.7,-.6,-.35),((-.25,.15,1),(0,1,0)))
    Wl=bras(R,'l',ecu,(.8,.0,-.7),((.25,-.10,1),(1,0,-.2)))
    O,G=pose_libre(R);q,I,uv,p,j,w=poser(nom,'repos');A=(O[j]*w[:,:,None,None]).sum(1);q=np.einsum('nij,nj->ni',A,np.concatenate([p,np.ones((len(p),1))],1))
    d=j[np.arange(len(j)),w.argmax(1)];X=[ID['bouclier'],ID['arme'],ID['Head']];g=~np.isin(d,X)
    return q,I[g[I].all(1)],p,d,G,Wr,Wl
if __name__=='__main__':
    q,I,p,d,G,Wr,Wl=statue();print(Wr,Wl,q[np.unique(I)].min(0),q[np.unique(I)].max(0))
