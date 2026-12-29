# parures.py : bandeaux, diadèmes et lauriers, posés au plus près de la chevelure ; leur image tient dans un coin libre de la planche
from outils3d import *
import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter as gf
ZU,ZV,ZW,ZH=690,12,322,420 # le coin libre, en points sur 1024
def tour(n,haut,tilt,M,marge=.0060,ep=.012,K=72):
    # contour de la tête et des cheveux, à cette hauteur, angle par angle (0 = devant)
    z=np.load(f'/tmp/tete3d/r/{n}-tete.npz');P=[z['p']];F=[z['i0']];S=[]
    for p,f in zip(P,F):a,b,c=p[f[:,0]],p[f[:,1]],p[f[:,2]];S+=[a,b,c,(a+b)/2,(b+c)/2,(a+c)/2,(a+b+c)/3]
    S=np.concatenate(S);an=np.arctan2(S[:,0],S[:,2]+.02);th=np.linspace(-np.pi,np.pi,K+1);y=haut+tilt*(np.cos(th)-1)/2*1.;r=np.zeros(K+1)
    for i,t in enumerate(th):
        d=np.abs((an-t+np.pi)%(2*np.pi)-np.pi);m=(d<.075)&(abs(S[:,1]-y[i])<ep);r[i]=np.hypot(S[m,0],S[m,2]+.02).max() if m.any() else 0
    r[r==0]=np.interp(th[r==0],th[r>0],r[r>0]);r[-1]=r[0]=max(r[0],r[-1]);R=np.r_[r[:-1]]*1.;R=np.minimum(R,gf(R,4,mode='wrap')*1.03);R=np.maximum(R,gf(R,2.5,mode='wrap'));R=gf(R,2.0,mode='wrap');r=np.r_[R,R[0]]+marge;return th,y,r
def bande(n,haut,tilt,M,large=.022,ligne=0,hl=60,bombe=.002,relief=None):
    # un ruban de métal : bord bas, milieu bombé, bord haut, et sa tranche
    th,y,r=tour(n,haut,tilt,M,ep=large*.6);K=len(th);e=.0022;prof=[(-.5,0),(-.5,e),(0,e+bombe),(.5,e),(.5,0)];pv=[.02,.10,.5,.90,.98];P=[];U=[]
    for (a,b),v in zip(prof,pv):
        l=large*(relief(th) if relief is not None else 1);P.append(np.c_[np.sin(th)*(r+b),y+a*l+(0 if relief is None else (l-large)/2),np.cos(th)*(r+b)-.02]);U.append(np.c_[(ZU+(th+np.pi)/(2*np.pi)*ZW)/1024,np.full(K,(ZV+ligne+v*hl)/1024)])
    F=[]
    for i in range(len(prof)-1):
        for k in range(K-1):q=i*K+k;F+=[(q,q+1,q+K),(q+1,q+K+1,q+K)]
    if 1:P0=np.concatenate(P);f0=np.array(F);c=(P0[f0].mean(1)-[0,haut,-.02])*[1,0,1];n0=np.cross(P0[f0[:,1]]-P0[f0[:,0]],P0[f0[:,2]]-P0[f0[:,0]]);F=f0 if (n0*c).sum()>0 else f0[:,::-1]
    P=np.concatenate(P);F=np.array(F);return P,F,np.concatenate(U)
def feuille(c,dir_,nor,l,w,ligne,hl,u0=0.,u1=.5,plie=.35):
    # une feuille de laurier : quatre losanges pliés sur la nervure
    s=np.cross(nor,dir_);s/=np.linalg.norm(s)+1e-9;T=[(0,0,0),(.35,.5,-plie),(.35,0,.12),(.35,-.5,-plie),(.7,.38,-plie),(.7,0,.12),(.7,-.38,-plie),(1,0,.0)];P=np.array([c+dir_*a*l+s*b*w+nor*h*w*.5 for a,b,h in T]);F=np.array([(0,2,1),(0,3,2),(1,2,5),(1,5,4),(2,3,6),(2,6,5),(4,5,7),(5,6,7)]);U=np.array([((ZU+(u0+(u1-u0)*a)*ZW)/1024,(ZV+ligne+(.5+b*.9)*hl)/1024) for a,b,_ in T]);return P,F,U
def boule(c,r,ligne,hl,u=.75,n=6):
    P=[c+[0,r,0]];
    for j in(1,2):
        for i in range(n):a=2*np.pi*i/n;s=np.sin(np.pi*j/3)*r;P.append(c+[np.cos(a)*s,np.cos(np.pi*j/3)*r,np.sin(a)*s])
    P.append(c-[0,r,0]);P=np.array(P);F=[]
    for i in range(n):k=(i+1)%n;F+=[(0,1+k,1+i),(1+i,1+k,1+n+i),(1+k,1+n+k,1+n+i),(1+n+i,1+n+k,2*n+1)]
    q=(P-c)/r;U=np.c_[(ZU+(u+q[:,0]*.06)*ZW)/1024,(ZV+ligne+(.5-q[:,1]*.45)*hl)/1024];return P,np.array(F),U
def joindre(L):
    P,F,U=[],[],[];o=0
    for p,f,u in L:P.append(p);F.append(f+o);U.append(u);o+=len(p)
    return np.concatenate(P),np.concatenate(F),np.concatenate(U)
OR,BRONZE=np.array([.80,.47,.12]),np.array([.52,.30,.11])
def metal(h,w,c,g=1,grain=.05):
    r=np.random.default_rng(g);x=np.linspace(0,1,h)[:,None];l=.62+.38*np.sin(np.pi*np.clip(x*1.0,0,1))**.7;n=gf(r.normal(size=(h,w)),1.2);n/=n.std();return (l*(1+grain*n))[...,None]*c
def grave(a,pas=18,force=.45):
    # frise : deux filets et une suite d'ondes
    h,w=a.shape[:2];y,x=np.mgrid[0:h,0:w];y=y/h;d=np.abs(y-.5-.16*np.sin(x/pas*2*np.pi));m=np.exp(-(d/.035)**2)+np.exp(-((y-.17)/.03)**2)+np.exp(-((y-.83)/.03)**2);return a*(1-force*np.clip(m,0,1))[...,None]*(1+.35*np.exp(-((d-.08)/.03)**2))[...,None]
def tresse(h,w,c,pas=11):
    y,x=np.mgrid[0:h,0:w];y=y/h;a=.5+.5*np.sin((x/pas+(y-.5)*1.3*np.sign(y-.5))*2*np.pi);l=.45+.6*a**.6;l*=.6+.4*np.sin(np.pi*y);return l[...,None]*c
def parure(n,M):
    # rend les pièces et peint leur métal dans la planche des cheveux
    if n=='diomede':
        g=joindre([bande(n,1.7420,.006,M,.024,0,60,relief=lambda t:1+.55*np.exp(-(t/.11)**2))]);T=np.zeros((ZH,ZW,3));T[:60]=grave(metal(60,ZW,BRONZE,3));x=np.arange(ZW);k=np.exp(-((x-ZW/2)/5)**2);T[:60]=T[:60]*(1+.5*k)[None,:,None];return g,T
    if n=='penthesilee':
        g=joindre([bande(n,1.7300,.012,M,.0095,0,40,bombe=.0025)]);T=np.zeros((ZH,ZW,3));T[:40]=tresse(40,ZW,OR);return g,T
    if n=='quentin':
        # une couronne de lauriers d'or, ouverte sur le front
        h,ti=1.7560,-.014;th,y,r=tour(n,h,ti,None,marge=.0035,ep=.010);L=[bande(n,h,ti,None,.0045,60,50,bombe=.0015)];K=15
        for sg in(-1,1):
            for q in range(K):
                a=sg*(np.pi*.985-(q/(K-1))*np.pi*.875)
                for d in(1,-1):
                    A=a-sg*(0 if d>0 else .05);R=np.interp(A,th,r)+.002;Y=np.interp(A,th,y);n_=np.array([np.sin(A),0,np.cos(A)]);tg=np.array([np.cos(A),0,-np.sin(A)])*-sg;dr=tg*.80+np.array([0,d*.52,0])+n_*(.30 if d>0 else .22);dr/=np.linalg.norm(dr);c=n_*R+[0,Y+d*.0015,-.02];no=n_-dr*(n_@dr);no/=np.linalg.norm(no);L.append(feuille(c,dr,no,.040 if d>0 else .035,.0180,60,50))
        g=joindre(L);T=np.zeros((ZH,ZW,3));f=metal(50,ZW,OR,5,.04);yy=np.linspace(0,1,50)[:,None];f=f*(1-.55*np.exp(-((yy-.5)/.05)**2))[...,None];T[60:110]=f;return g,T
    if n=='elena':
        h,ti=1.7270,.022;th,y,r=tour(n,h,ti,None,ep=.010);L=[bande(n,h,ti,M,.0155,0,60,bombe=.0018)];R=r[len(r)//2]+.004;Y=y[len(y)//2];c=np.array([0,Y+.003,R-.02])
        for a,l in((0,.030),(.55,.025),(-.55,.025),(1.1,.020),(-1.1,.020)):
            d=np.array([np.sin(a),np.cos(a),.10]);d/=np.linalg.norm(d);no=np.array([0,0,1.])-d*d[2];L.append(feuille(c,d,no/np.linalg.norm(no),l,.0125,60,50))
        L.append(boule(c+[0,.001,.003],.0058,150,40))
        # des fils de perles d'or tombent de chaque côté, posés sur les cheveux
        z=np.load(f'/tmp/tete3d/r/{n}-tete.npz');S=[z['p']];q=serrer(M['p'],(th,y,r,.0155));f=M['i0'];S+=[q,(q[f[:,0]]+q[f[:,1]]+q[f[:,2]])/3,(q[f[:,0]]+q[f[:,1]])/2,(q[f[:,2]]+q[f[:,1]])/2];S=np.concatenate(S)
        for sg in(-1,1):
            for m,(a,lo) in enumerate(((.98,.070),(1.14,.085),(1.30,.098),(1.46,.108),(1.62,.112))):
                A=sg*a;an=np.arctan2(S[:,0],S[:,2]+.02);C=S[np.abs(an-A)<.09];ys=np.linspace(0,1,9);y0=np.interp(A,th,y);rr=np.array([max([np.hypot(*(C[abs(C[:,1]-(y0-t*lo))<.008][:,[0,2]]+[0,.02]).T).max() if (abs(C[:,1]-(y0-t*lo))<.008).any() else 0]) for t in ys]);rr[0]=np.interp(A,th,r);rr=np.maximum(gf(np.maximum.accumulate(rr),1.),.05)+.0025;P=[];U=[]
                tg=np.array([np.cos(A),0,-np.sin(A)])
                for t,R_ in zip(ys,rr):
                    c0=np.array([np.sin(A)*R_,y0-t*lo,np.cos(A)*R_-.02])
                    for e in(-1,1):P.append(c0+tg*e*.0024);U.append(((ZU+t*ZW*.62)/1024,(ZV+120+(.5+e*.46)*28)/1024))
                F=[]
                for w in range(8):F+=[(2*w,2*w+1,2*w+2),(2*w+1,2*w+3,2*w+2)]
                F=np.array(F);P=np.array(P);n0=np.cross(P[F[0,1]]-P[F[0,0]],P[F[0,2]]-P[F[0,0]]);F=F if n0@[np.sin(A),0,np.cos(A)]>0 else F[:,::-1];L.append((P,F,np.array(U)))
        g=joindre(L);T=np.zeros((ZH,ZW,3));TU=np.array([.02,.30,.33]);BL=np.array([.02,.07,.26]);b=metal(60,ZW,OR,3);yy,xx=np.mgrid[0:60,0:ZW];ca=((xx%14)>2)&(yy>17)&(yy<43);co=np.where(((xx//14)%3==0)[...,None],BL,TU);b=np.where(ca[...,None],co*(1.1-.5*((xx%14)/14.))[...,None],b);T[:60]=b;T[60:110]=metal(50,ZW,OR,5,.04);yy,xx=np.mgrid[0:28,0:ZW];pe=np.sqrt(np.clip(1-((xx%9-4)/4.6)**2-((yy-14)/13.)**2,0,1));T[120:148]=(.12+1.0*pe)[...,None]*OR;yy,xx=np.mgrid[0:40,0:ZW];T[150:190]=TU*(.6+1.2*np.exp(-((yy-13)/8.)**2-((xx/ZW-.73)/.02)**2))[...,None];return g,T
    return None
def serrer(p,g):
    # les cheveux se tassent sous le bandeau et ressortent autour
    th,y,r,l=g;an=np.arctan2(p[:,0],p[:,2]+.02);yb=np.interp(an,th,y);rb=np.interp(an,th,r);R=np.hypot(p[:,0],p[:,2]+.02);d=np.maximum(np.abs(p[:,1]-yb)-l*.45,0);m=rb-.0015+.0+(d/.022)**1.6*.016;k=np.where((d<.03)&(R>m),m/np.maximum(R,1e-6),1);h=p[:,1]-yb;pl=rb-.0012-np.maximum(h,0)**2*5.5;ok=(h>-l)&(h<.05)&(R>.02);k=np.where(ok&(h>-l*.3),np.maximum(k,np.minimum(pl/np.maximum(R,1e-6),1.35)*1.),k);k=np.where(ok&(h<=l*.6),np.minimum(k,(rb-.0012)/np.maximum(R,1e-6)),k);q=p.copy();q[:,0]*=k;q[:,2]=(p[:,2]+.02)*k-.02;return q
SERRE=dict(diomede=(1.7420,.006,.024),penthesilee=(1.7300,.012,.0095),elena=(1.7270,.022,.0155))
def cercle(n):
    if n not in SERRE:return None
    h,t,l=SERRE[n];th,y,r=tour(n,h,t,None,ep=l*.6);return th,y,r,l
