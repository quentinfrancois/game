# 1. Le corps : base MakeHuman (CC0, données du paquet « anny »), morphée puis mise dans la pose de repos du jeu, doigts posés
import json,gzip,sys,numpy as np
S='/tmp/mh3/anny/data/mpfb2/'; J='/home/user/game/troie/donnees/'
FEMME_={'caucasian-female-young':1.,'universal-female-young-averagemuscle-averageweight':.55,'universal-female-young-averagemuscle-minweight':.45,'female-young-averagemuscle-averageweight-idealproportions':.55,'female-young-averagemuscle-minweight-idealproportions':.45}
def base():
    V=[];VT=[];F=[];FT=[];G={};g=''
    for l in open(S+'3dobjs/base.obj'):
        if l.startswith('v '):V.append([float(x) for x in l.split()[1:4]])
        elif l.startswith('vt '):VT.append([float(x) for x in l.split()[1:3]])
        elif l.startswith('g '):g=l.split()[1]
        elif l.startswith('f '):
            q=[x.split('/') for x in l.split()[1:]]
            if g=='body':F.append([int(a[0])-1 for a in q]);FT.append([int(a[1])-1 for a in q])
            elif g.startswith('joint'):G.setdefault(g,set()).update(int(a[0])-1 for a in q)
    return np.array(V),np.array(VT),F,FT,G
import glob
CH={p.split('/')[-1][:-10]:p for p in glob.glob(S+'targets/**/*.target.gz',recursive=True)}
def cible(V,n,k):
    for l in gzip.open(CH[n],'rt'):
        if l[0]=='#' or not l.strip():continue
        a=l.split();V[int(a[0])]+=k*np.array([float(x) for x in a[1:4]])
def rot(a,b):
    a=a/np.linalg.norm(a);b=b/np.linalg.norm(b);v=np.cross(a,b);c=a@b;K=np.array([[0,-v[2],v[1]],[v[2],0,-v[0]],[-v[1],v[0],0]]);return np.eye(3)+K+K@K/(1+c)
def axe(u,a):
    u=np.array(u,float);u/=np.linalg.norm(u);a=np.radians(a);K=np.array([[0,-u[2],u[1]],[u[2],0,-u[0]],[-u[1],u[0],0]]);return np.eye(3)+np.sin(a)*K+(1-np.cos(a))*K@K
N='pelvis spine_01 spine_02 spine_03 neck_01 head clavicle_l upperarm_l lowerarm_l hand_l clavicle_r upperarm_r lowerarm_r hand_r thigh_l calf_l foot_l ball_l thigh_r calf_r foot_r ball_r'.split()
SUI={'clavicle_l':'upperarm_l','upperarm_l':'lowerarm_l','lowerarm_l':'hand_l','thigh_l':'calf_l','calf_l':'foot_l'}
SUI.update({a.replace('_l','_r'):b.replace('_l','_r') for a,b in list(SUI.items())})
def corps(rig,cibles,doigts,haut,tronc=(1,1),gros={},pied=1.,main=1.):
    V,VT,F,FT,G=base()
    for n,k in cibles.items():cible(V,n,k)
    B=json.load(open(S+'rigs/standard/rig.game_engine.json'));B=B.get('bones',B);W=json.load(open(S+'rigs/standard/weights.game_engine.json'))['weights']
    def pos(e):
        if e['strategy']=='CUBE':return V[sorted(G[e['cube_name']])].mean(0)
        if e['strategy']=='MEAN':return V[e['vertex_indices']].mean(0)
        return V[e['vertex_index']]
    P={b:pos(B[b]['head']) for b in B if b!='Root'};Qe={b:pos(B[b]['tail']) for b in B if b!='Root'}
    C=json.load(open(J+'chutes.json'))[rig]['repos'];Q={n:np.array(c) for n,c in zip(N,C)}
    body=np.unique(np.array(F));H=np.ptp(V[body,1]);k=haut/H
    yh,ys=P['thigh_l'][1],P['upperarm_l'][1];ky=(Q['upperarm_l'][1]-Q['thigh_l'][1])/(ys-yh);kx=k*tronc[0];kz=k*tronc[1]
    zc=(P['thigh_l'][2]+P['upperarm_l'][2])/2;zq=(Q['thigh_l'][2]+Q['upperarm_l'][2])/2
    def tr(p):return np.array([p[0]*kx,Q['thigh_l'][1]+(p[1]-yh)*ky,zq+(p[2]-zc)*kz])
    TR=np.diag([kx,ky,kz]);PO={}
    for b in N[:5]+['clavicle_l','clavicle_r']:PO[b]=(TR,tr(P[b]),P[b])
    PO['head']=(np.eye(3)*k,tr(P['head']),P['head'])
    for b in N[6:]:
        c=b[-2:]
        if b.startswith('clavicle'):continue
        g=gros.get(b[:-2],1.)
        if b.startswith(('foot','ball')):
            PO[b]=(np.eye(3)*k*pied,Q['foot'+c]+(P[b]-P['foot'+c])*k*pied,P[b]);continue
        if b.startswith('hand'):
            s=1. if b[-1]=='l' else -1.;d=P['middle_01'+c]-P[b];t=np.array([s,-.02,.02]);R0=rot(d,t);w=R0@(P['index_01'+c]-P['pinky_01'+c]);t/=np.linalg.norm(t)
            vise=np.array(doigts.get('paume',[0,0,1.]));vise=vise-(vise@t)*t;a=np.degrees(np.arctan2(np.cross(w,vise)@t,w@vise));PO[b]=(axe(t,a)@R0*k*main,Q[b],P[b]);continue
        d=P[SUI[b]]-P[b];q=Q[SUI[b]]-Q[b];u=d/np.linalg.norm(d);sl=np.linalg.norm(q)/np.linalg.norm(d);PO[b]=(rot(d,q)@(np.eye(3)*k*g+np.outer(u,u)*(sl-k*g)),Q[b],P[b])
    for c in 'lr':
        m=PO['hand_'+c];sg=1 if c=='l' else -1;D=doigts[c]
        for f in 'index middle ring pinky thumb'.split():
            A=m[0];o=m[1]+m[0]@(P[f'{f}_01_{c}']-m[2])
            long=m[0]@(P['middle_01_'+c]-P['hand_'+c]);long/=np.linalg.norm(long);trav=m[0]@(P['index_01_'+c]-P['pinky_01_'+c]);trav-=(trav@long)*long;trav/=np.linalg.norm(trav);paume=np.cross(trav,long)*(1 if c=='l' else -1)
            # la paume regarde le sol : fléchir un doigt, c'est le tourner vers le bas
            paume=np.array([0,-1.,0]);paume-=(paume@long)*long;paume/=np.linalg.norm(paume);ax=np.cross(long,paume)
            for i in (1,2,3):
                b=f'{f}_0{i}_{c}';p=P[b];an=D[f][i-1]
                if f=='thumb':r=D.get('pouce',[(0,0,0)]*3)[i-1];A=axe(paume,r[0]*sg)@axe(ax,r[1])@axe(long,r[2]*sg)@A
                else:
                    A=axe(ax,an)@A
                    if i==1 and len(D[f])>3:A=axe(paume,D[f][3]*sg)@A
                PO[b]=(A,o,p)
                if i<3:o=o+A@(P[f'{f}_0{i+1}_{c}']-p)
    L=list(PO);WW=np.zeros((len(V),len(L)))
    for b,w in W.items():
        if b in PO:
            for i,x in w:WW[i,L.index(b)]+=x
    WW/=np.maximum(WW.sum(1),1e-9)[:,None];X=np.zeros_like(V)
    for i,b in enumerate(L):
        m,q,p=PO[b];X+=WW[:,i:i+1]*((V-p)@m.T+q)
    w22=np.zeros((len(V),22))
    for i,b in enumerate(L):w22[:,N.index(b if b in N else 'hand_'+b[-1])]+=WW[:,i]
    M=body.max()+1;y0=X[body,1].min();print(rig,'taille',X[body,1].max()-y0,'sol',y0)
    tr_=[];
    return dict(v=X[:M],f=np.array(F),ft=np.array(FT),vt=VT,w=w22[:M],ferme=PO,tout=X,poids=w22,k=k)
if __name__=='__main__':
    dF={c:dict(index=(8,14,10,4),middle=(14,20,14,1),ring=(20,24,16,-2),pinky=(24,26,18,-6),thumb=(0,0,0),pouce=[(12,14,0),(6,2,0),(4,6,0)]) for c in 'lr'}
    F=corps('f',{'caucasian-female-young':1.,'universal-female-young-averagemuscle-averageweight':.55,'universal-female-young-averagemuscle-minweight':.45,'female-young-averagemuscle-averageweight-idealproportions':.55,'female-young-averagemuscle-minweight-idealproportions':.45},dF,1.70,tronc=(1.03,1.0))
    np.savez('f.npz',**{k:v for k,v in F.items() if k!='ferme'})
    dH={'r':dict(index=(62,80,55),middle=(66,84,58),ring=(68,86,58),pinky=(70,84,58),thumb=(0,0,0),pouce=[(18,34,0),(0,-34,0),(0,-38,0)]),'l':dict(index=(76,92,56),middle=(78,94,58),ring=(78,94,58),pinky=(78,90,58),thumb=(0,0,0),pouce=[(0,-10,30),(0,-45,0),(0,-40,0)])}
    H=corps('h',{'caucasian-male-young':1.,'universal-male-young-maxmuscle-averageweight':.75,'universal-male-young-averagemuscle-averageweight':.25,'male-young-maxmuscle-averageweight-idealproportions':.75,'male-young-averagemuscle-averageweight-idealproportions':.25},dH,1.80,tronc=(1.04,1.0),gros={'calf':1.05})
    np.savez('h.npz',**{k:v for k,v in H.items() if k!='ferme'})
