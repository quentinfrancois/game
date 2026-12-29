# les cornes : une courbe qui sort, avance et remonte ; stries d'accroissement à la base, pointe polie, un éclat manquant
import numpy as np
from scipy.interpolate import CubicSpline
from scipy.ndimage import gaussian_filter as gf
TAU=2*np.pi;co=lambda a,b,x:np.clip((x-a)/(b-a),0,1)**2*(3-2*np.clip((x-a)/(b-a),0,1))
def corne(s,U=700,V=1500,nu=16,nv=26,graine=1):
    R=np.random.default_rng(graine);PT=np.array([[.070,1.815,.000],[.150,1.838,.005],[.255,1.850,.035],[.345,1.880,.095],[.392,1.955,.150],[.398,2.050,.165]])
    l=np.r_[0,np.cumsum(np.linalg.norm(np.diff(PT,axis=0),axis=1))];l/=l[-1];C=CubicSpline(l,PT);t=np.linspace(0,1,V);c=C(t);d=C(t,1);d/=np.linalg.norm(d,axis=1,keepdims=True);e1=np.cross(d,[0,0,1.]);e1/=np.linalg.norm(e1,axis=1,keepdims=True);e2=np.cross(d,e1)
    TH,T=np.meshgrid(np.arange(U)/U*TAU,t,indexing='ij');r=.062*(1-T**1.55*.93)*(1+.10*co(.10,0,T));r=r*np.sqrt(np.clip(1-co(.965,1,T)**2*.99,0,1))*np.sqrt(np.clip(1-co(.030,0,T)**2*.99,0,1));lic=lambda a,b:(lambda q:q/q.std())(gf(R.normal(size=(U,V)),(a,b),mode=('wrap','nearest')))
    an=co(.62,.10,T)*(.0030*np.sin(T*150+.9*np.sin(TH+1)+.5*lic(30,40))+.0016*np.sin(T*310+lic(30,50)));st=lic(3.,60);ca=lic(1.6,12);H=an+.0010*st*(1-.6*T)+.0004*ca
    ecl=0*T
    if s<0:ecl=co(.0,.35,np.cos(TH-1.0)-.2)*co(.73,.76,T)*co(.86,.82,T);H=H-.013*ecl
    X=c[None]+(e1[None]*np.cos(TH)[...,None]*1.04+e2[None]*np.sin(TH)[...,None]*.94)*r[...,None];n=(X-c[None]);n/=np.linalg.norm(n,axis=2,keepdims=True)+1e-9;X=X*[s,1,1];n=n*[s,1,1];ce=np.broadcast_to(c[None]*[s,1,1],X.shape)
    cl=np.array([.40,.315,.205]);fo=np.array([.060,.043,.032]);m=co(.42,.86,T+.03*st)[...,None];ba=co(.16,.02,T+.02*ca)[...,None];K=cl*(1-m)+fo*m;K=K*(1-.55*ba)+np.array([.10,.07,.045])*.55*ba;K=K*np.clip(.86+.10*st+.06*ca+70*an,.35,1.35)[...,None];K=K*(1-ecl[...,None])+np.array([.50,.42,.30])*ecl[...,None]
    return X,H,K,ce,T
