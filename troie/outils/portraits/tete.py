# le buste : corps MakeHuman (CC0), traits réglés un par un
import numpy as np,os,glob
S='/tmp/mh/src/';T='/tmp/mh/makehuman/makehuman/data/targets/'
def lire():
    V=[];VT=[];G={};g=''
    for l in open(S+'base.obj'):
        if l.startswith('v '):V.append([float(x) for x in l.split()[1:4]])
        elif l.startswith('vt '):VT.append([float(x) for x in l.split()[1:3]])
        elif l.startswith('g '):g=l.split()[1]
        elif l.startswith('f '):
            q=[x.split('/') for x in l.split()[1:]];G.setdefault(g,([],[]));G[g][0].append([int(a[0])-1 for a in q]);G[g][1].append([int(a[1])-1 for a in q])
    return np.array(V),np.array(VT),G
C={}
def cible(n):
    if n in C:return C[n]
    p=glob.glob(T+'**/'+n+'.target',recursive=True);p=p or [S+n+'.target'];I=[];D=[]
    for l in open(p[0]):
        if l[0]=='#' or not l.strip():continue
        a=l.split();I.append(int(a[0]));D.append([float(x) for x in a[1:4]])
    C[n]=(np.array(I,int),np.array(D).reshape(-1,3));return C[n]
BASE=lire()
ECH=1.
def buste(R):
    V,VT,G=BASE;V=V.copy()
    for n,k in R.items():
        for m in ([n] if not n.startswith('*') else ['l'+n[1:],'r'+n[1:]]):I,D=cible(m);V[I]+=D*k
    b=np.unique(G['body'][0]);e=V[np.unique(np.concatenate([G['helper-l-eye'][0],G['helper-r-eye'][0]]))].mean(0);h=V[b];t=h[abs(h[:,0])<.05][:,1].max()-e[1];global ECH;ECH=1.078/t;V=(V-[0,e[1],e[2]])*ECH+[0,8.068,1.267]  # toutes les têtes à la même échelle, les yeux au même endroit
    J={k:V[np.unique(G[k][0])].mean(0) for k in('joint-head','joint-neck','joint-l-eye','joint-r-eye','joint-jaw','joint-mouth')}
    return V,VT,G,J
