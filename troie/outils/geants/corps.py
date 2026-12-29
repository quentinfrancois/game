# 1. le corps : base MakeHuman (CC0) morphée en colosse, puis mise dans la pose de repos du jeu
import json,numpy as np,sys
S='/tmp/mh/src/';J='/home/user/game/troie/donnees/'
V=[];VT=[];F=[];FT=[];g=''
for l in open(S+'base.obj'):
    if l.startswith('v '):V.append([float(x) for x in l.split()[1:4]])
    elif l.startswith('vt '):VT.append([float(x) for x in l.split()[1:3]])
    elif l.startswith('g '):g=l.split()[1]
    elif l.startswith('f ') and g=='body':
        q=[x.split('/') for x in l.split()[1:]];F.append([int(a[0])-1 for a in q]);FT.append([int(a[1])-1 for a in q])
V=np.array(V);VT=np.array(VT);print('base',V.shape,len(F),sorted(set(map(len,F))))
def cible(n,k):
    D=np.zeros_like(V)
    for l in open(S+n+'.target'):
        if l[0]=='#' or not l.strip():continue
        a=l.split();D[int(a[0])]=[float(x) for x in a[1:4]]
    V[:]+=D*k
cible('caucasian-male-old',.55);cible('caucasian-male-young',.45);cible('universal-male-old-maxmuscle-averageweight',.35);cible('universal-male-young-maxmuscle-averageweight',.25);cible('universal-male-young-maxmuscle-maxweight',.40)
for c in 'lr':
    for n,k in dict(**{'upperarm-muscle':.8,'upperarm-shoulder-muscle':.8,'lowerarm-muscle':1.,'upperleg-muscle':.6,'lowerleg-muscle':.9,'hand-scale':.55,'foot-scale':.35,'hand-fingers-diameter':.6,'lowerarm-scale-horiz':.35,'lowerarm-scale-depth':.35,'lowerleg-scale-horiz':.3,'lowerleg-scale-depth':.3}).items():cible(f'{c}-{n}-incr',k)
R=json.load(open(S+'rig.json'));W=json.load(open(S+'weights.json'));print(R.keys() if 'bones' in R else list(R)[:5]);B=R.get('bones',R);print({k:B[k] for k in list(B)[:2]});print(list(W)[:5],list(W['weights'])[:60] if 'weights' in W else '')
np.savez('/tmp/ge/mh.npz',v=V,f=np.array(F),ft=np.array(FT),vt=VT)
# ---- articulations
G={};g=''
for l in open(S+'base.obj'):
    if l.startswith('g '):g=l.split()[1]
    elif l.startswith('f ') and g.startswith('joint'):G.setdefault(g,set()).update(int(x.split('/')[0])-1 for x in l.split()[1:])
def pos(e):
    if e['strategy']=='CUBE':return V[sorted(G[e['cube_name']])].mean(0)
    if e['strategy']=='MEAN':return V[e['vertex_indices']].mean(0)
    if e['strategy']=='VERTEX':return V[e['vertex_index']]
    raise Exception(e['strategy'])
P={b:pos(B[b]['head']) for b in B if b!='Root'};Qe={b:pos(B[b]['tail']) for b in B if b!='Root'}
C=json.load(open(J+'chutes.json'))['h']['repos'];N='pelvis spine_01 spine_02 spine_03 neck_01 head clavicle_l upperarm_l lowerarm_l hand_l clavicle_r upperarm_r lowerarm_r hand_r thigh_l calf_l foot_l ball_l thigh_r calf_r foot_r ball_r'.split();Q={n:np.array(c) for n,c in zip(N,C)}
body=np.unique(np.array(F));H=np.ptp(V[body,1]);k=1.89/H;print('taille',H,k)
def rot(a,b):
    a=a/np.linalg.norm(a);b=b/np.linalg.norm(b);v=np.cross(a,b);c=a@b;K=np.array([[0,-v[2],v[1]],[v[2],0,-v[0]],[-v[1],v[0],0]]);return np.eye(3)+K+K@K/(1+c)
def axe(u,a):
    u=np.array(u,float);u/=np.linalg.norm(u);a=np.radians(a);K=np.array([[0,-u[2],u[1]],[u[2],0,-u[0]],[-u[1],u[0],0]]);return np.eye(3)+np.sin(a)*K+(1-np.cos(a))*K@K
SUI={'pelvis':'spine_01','spine_01':'spine_02','spine_02':'spine_03','spine_03':'neck_01','neck_01':'head','clavicle_l':'upperarm_l','upperarm_l':'lowerarm_l','lowerarm_l':'hand_l','thigh_l':'calf_l','calf_l':'foot_l','foot_l':'ball_l'}
SUI.update({a.replace('_l','_r'):b.replace('_l','_r') for a,b in list(SUI.items()) if a.endswith('_l')})
LAT={'pelvis':1.10,'spine_01':1.10,'spine_02':1.14,'spine_03':1.17,'neck_01':1.22,'clavicle':1.17,'upperarm':1.20,'lowerarm':1.22,'thigh':1.13,'calf':1.18,'foot':1.18}
for b in N[:12]+['thigh_l','calf_l','foot_l','ball_l','hand_l']:print(b,(P[b]*k).round(3),Q[b].round(3))
M={}
# tout le tronc suit une seule et même transformation : hanches et épaules tombent sur les articulations du jeu
yh,ys=P['thigh_l'][1],P['upperarm_l'][1];ky=(Q['upperarm_l'][1]-Q['thigh_l'][1])/(ys-yh);kx=k*1.14;kz=k*1.18;PZ=-.075
def tronc(p):return np.array([p[0]*kx,Q['thigh_l'][1]+(p[1]-yh)*ky,Q['thigh_l'][2]+(p[2]-P['thigh_l'][2])*kz+PZ*(p[1]-yh)*ky])
TR=np.diag([kx,ky,kz]);TR[2,1]=PZ*ky;PO={}
for b in N[:5]+['clavicle_l','clavicle_r']:PO[b]=(TR@np.diag([1.18,1,1.12]) if b=='neck_01' else TR,tronc(P[b]),P[b])
hq=tronc(P['head'])+[0,-.02,-.02];PO['head']=(np.eye(3)*k,hq,P['head']);print('tete',hq,'epaule',tronc(P['upperarm_l']))
for b in N[7:10]+N[11:]:
    s=k*LAT.get(b.replace('_l','').replace('_r',''),1.18)
    if b.startswith('foot') or b.startswith('ball'):M[b]=np.eye(3)*k*1.30;continue
    if b.startswith('hand'):
        c=b[-1];d=P['middle_01_'+c]-P[b];t=np.array([1. if c=='l' else -1.,-.02,.03]);R0=rot(d,t);w=R0@(P['index_01_'+c]-P['pinky_01_'+c]);t/=np.linalg.norm(t);a=np.degrees(np.arctan2(np.cross(w,[0,0,1.])@t,w@np.array([0,0,1.])));M[b]=axe(t,a)@R0*k*1.42;continue
    d=P[SUI[b]]-P[b];q=Q[SUI[b]]-Q[b];u=d/np.linalg.norm(d);sl=np.linalg.norm(q)/np.linalg.norm(d);M[b]=rot(d,q)@(np.eye(3)*s+np.outer(u,u)*(sl-s))
PO.update({b:(M[b],Q[b],P[b]) for b in M})
# la sole du pied reste au sol
FERME={'r':(62,88,62),'l':(38,52,34)};POUCE={'r':(22,30,38),'l':(8,18,22)}
for c in 'lr':
    m=PO['hand_'+c];sg=1 if c=='l' else -1
    for f in 'index middle ring pinky thumb'.split():
        A=m[0];o=m[1]+m[0]@(P[f'{f}_01_{c}']-m[2]);
        for i in (1,2,3):
            b=f'{f}_0{i}_{c}';p=P[b]
            if f!='thumb':ax=np.array([.30*sg*-1*0-.10,0,1.]);an=-sg*FERME[c][i-1]*{'index':.93,'middle':1.,'ring':1.04,'pinky':1.08}[f]
            else:ax=np.array([.75*sg,.35,-.35]) if i==1 else np.array([.25*sg,.75,-.55]);an=(1 if 1 else 1)*POUCE[c][i-1]*(-sg if i>1 else 1)
            A=axe(ax,an)@A;PO[b]=(A,o,p)
            if i<3:o=o+A@(P[f'{f}_0{i+1}_{c}']-p)
# le pouce droit se referme sur le manche : on cherche la flexion qui le couche contre le bois, face aux autres doigts
from scipy.optimize import minimize
Kc=np.array([[-.062,-.949,-.306,-.788],[.996,-.061,-.014,1.419],[-.006,-.306,.951,-.059]]);ha=Kc[:,2]/np.linalg.norm(Kc[:,2]);ho=Kc[:,3];RM=.053
m=PO['hand_r'];T=[P[f'thumb_0{i}_r'] for i in(1,2,3)]+[Qe['thumb_03_r']];ind=PO['index_02_r'][1];o0=m[1]+m[0]@(T[0]-m[2])
def pouce(x):
    a=np.linalg.norm(x[:3])+1e-9;A=axe(x[:3]/a,np.degrees(a))@m[0];o=[o0];AA=[A];o.append(o[0]+A@(T[1]-T[0]));e=A@(T[2]-T[1]);r=ho+((o[1]-ho)@ha)*ha-o[1];ax=np.cross(e,r);ax/=np.linalg.norm(ax)+1e-9
    for i in(1,2):A=axe(ax,np.degrees(x[2+i]))@A;AA.append(A);o.append(o[i]+A@(T[i+1]-T[i]))
    return AA,o
loin=lambda p:np.linalg.norm((p-ho)-((p-ho)@ha)*ha)
def cout(x):
    AA,o=pouce(x);c=0
    for p,w in((o[1],1),(o[2],2),(o[3],2),((o[1]+o[2])/2,1),((o[2]+o[3])/2,1)):c+=w*((loin(p)-RM)/.01)**2
    c+=.6*((o[3]-ind)@(o[3]-ind))/.03**2;c+=.8*(x[:3]@x[:3])+2*max(0,-x[3])**2*50+2*max(0,-x[4])**2*50+max(0,x[3]-1.1)**2*50+max(0,x[4]-1.1)**2*50;return c
best=min((minimize(cout,np.r_[np.random.default_rng(i).normal(size=3)*.4,.4,.4],method='Nelder-Mead',options=dict(maxiter=3000,xatol=1e-4,fatol=1e-4)) for i in range(8)),key=lambda r:r.fun);AA,o=pouce(best.x)
print('pouce',best.fun.round(2),np.degrees(best.x).round(),[round(loin(p),3) for p in o])
for i in(1,2,3):PO[f'thumb_0{i}_r']=(AA[i-1],o[i-1],T[i-1])
WW=np.zeros((len(V),len(PO)));L=list(PO)
for b,w in W['weights'].items():
    if b in PO:
        for i,x in w:WW[i,L.index(b)]+=x
s=WW.sum(1);print('sans poids',(s[body]<.01).sum());WW/=np.maximum(s,1e-9)[:,None]
X=np.zeros_like(V)
for i,b in enumerate(L):
    m,q,p=PO[b];X+=WW[:,i:i+1]*((V-p)@m.T+q)
print('sol',X[body,1].min(),X[body,1].max(),X[body].min(0),X[body].max(0))
# poids rangés dans les 22 os du jeu : les doigts suivent la main
w22=np.zeros((len(V),22))
for i,b in enumerate(L):
    n=b if b in N else 'hand_'+b[-1];w22[:,N.index(n)]+=WW[:,i]
np.savez('/tmp/ge/pose.npz',v=X,f=np.array(F),ft=np.array(FT),vt=VT,w=w22)
f=np.array(F);t=np.concatenate([f[:,[0,1,2]],f[:,[0,2,3]]]);np.savez('/tmp/ge/p0.npz',v=np.c_[X[:,0],-X[:,2],X[:,1]].astype('f4')[:body.max()+1],f=t.astype('i4'))
