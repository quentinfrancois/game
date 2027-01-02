# paupieres.py nom … : des paupières de peau, qui se ferment jusqu'en bas ; plus d'iris peint dessus. Reprend r/<nom>-tete.npz et r/<nom>-peau.png
import sys;sys.path.insert(0,'/tmp/tete3d')
from visage import *
import os
from skimage.draw import polygon2mask
OD=[33,246,161,160,159,158,157,173,133,155,154,153,145,144,163,7];OG=[263,466,388,387,386,385,384,398,362,382,381,380,374,373,390,249]
def seg(P,Q):
    # distance de chaque point P à la ligne brisée Q
    d=np.full(len(P),1e9)
    for a,b in zip(Q[:-1],Q[1:]):u=b-a;t=np.clip(((P-a)@u)/max(u@u,1e-9),0,1);d=np.minimum(d,np.linalg.norm(P-a-t[:,None]*u,axis=1))
    return d
def paupieres(n):
    ft,fp=f'/tmp/tete3d/r/{n}-tete.npz',f'/tmp/tete3d/r/{n}-peau.png';z=dict(np.load(ft))
    if 'v0' not in z:z['v0']=z['v'].copy();Image.open(fp).save(fp.replace('-peau','-peau0'))
    im=Image.open(fp.replace('-peau','-peau0')).convert('RGB');X=lin(np.asarray(im).astype('f4')/255);N=len(X);O=PERSOS[n];f=str(z['rig'])=='f'
    v=z['v0'].astype(float);p=z['p'].astype(float);k=np.round(v[:,3]).astype(int);F=z['i0'];uv=z['uv']*N;nz=z['n'][:,2];u=24/127/1000;part=np.zeros(len(p));bords=[];bas=[]
    for s in(-1,1):
        o=z['o']*[s,1,1];x=(p[:,0]-o[0])*s*1000;y=(p[:,1]-o[1])*1000;zz=(p[:,2]-o[2])*1000;S=np.where((k==1)&(p[:,0]*s>0))[0];dy=-v[S,1]*u*1000
        c=np.where(((k==0)|(k==3))&(p[:,0]*s>0)&(abs(x)<13.5)&(y<.3)&(y>-8)&(zz>3))[0];xs=np.linspace(-11,12.5,16);yb=np.array([y[c][abs(x[c]-a)<2.6].max() for a in xs]);bq=np.polyfit(xs,yb,3)
        inn=S[(nz[S]<.52)&(abs(x[S])<13.5)&(dy>4)];av=S[nz[S]>=.52];m=np.unique([av[np.linalg.norm(p[av]-p[a],axis=1).argmin()] for a in inn]);m=m[np.argsort(x[m])];hq=np.polyfit(x[m],y[m],2);dm=np.polyfit(x[m],-v[m,1]*u*1000,2);co_=[S[(x[S]<-8.4)&(nz[S]>.6)][np.argmin(y[S[(x[S]<-8.4)&(nz[S]>.6)]])],S[(x[S]>12.3)&(nz[S]>.6)][np.argmin(y[S[(x[S]>12.3)&(nz[S]>.6)]])]]
        for i,d in zip(S,dy):
            a=np.clip(x[i],-11,12.5);r=np.clip(d/max(np.polyval(dm,a),1.2),0,1.12);cib=max(np.polyval(hq,a)-np.polyval(bq,a)+.5,.8);part[i]=r;v[i,1]=-round(r*cib/(u*1000));v[i,2]=round(r*.7/(u*1000))
        bords.append(np.r_[co_[0],m,co_[1]]);print(n,s,'bord',len(m),'chute avant',np.round(-z['v0'][m,1].astype(float)*u*1000,1),'après',np.round(-v[m,1]*u*1000,1),'à couvrir',np.round(np.polyval(hq,x[m])-np.polyval(bq,x[m]),1))
    TU,BU,_=raster(uv,F,N,z=p[:,2]*0+1);mu=TU>=0;pu=interp(TU,BU,F,p);oe=interp(TU,BU,F,(k==2)*1.)>.02;pa=interp(TU,BU,F,part);q=z['q'];Y=X.copy();MW=np.zeros((N,N));yy,xx=np.mgrid[0:N,0:N]
    for s,m in zip((-1,1),bords):
        cot=OG if q[OG,0].mean()*s>0 else OD;C=q[cot][:,:2];cc=C.mean(0);C=cc+(C-cc)*[1.10,1.35];g=lambda a:((a-np.array([-.12,1.40]))*4000)
        M=polygon2mask((960,1600),g(C)[:,::-1]);M=gf(M*1.,3);pp=g(pu[...,:2]);dans=np.zeros((N,N));ok=mu&~oe&(pu[...,0]*s>0)&(pu[...,2]>z['o'][2]-.012);dans[ok]=bil(M[...,None],pp[ok][:,0],pp[ok][:,1])[:,0]
        o=z['o']*[s,1,1];ex=(pu[...,0]-o[0])*s*1000;ey=(pu[...,1]-o[1])*1000;ref=ok&(abs(ex)<14)&(ey<-15)&(ey>-32);co=np.percentile(X[ref],58,axis=0);ha=ok&(ey>5)&(ey<11)&(abs(ex)<10);lu=X[ref]@[.3,.55,.15]
        w=np.maximum(lisser(pa,.10,.42),lisser(dans,.25,.75))*ok;w=np.clip(gf(w,.8),0,1)*ok
        # la peau d'une paupière : un peu plus sombre et plus rose que la joue, ourlée de cils
        teinte=co*np.array([.98,.90,.88]);om=.92+.12*lisser(pa,.35,.9);gr=np.random.default_rng(3).normal(0,.03,(N,N));L=teinte*(om+gf(gr,.8))[...,None]
        MW=np.maximum(MW,w);dc=np.full((N,N),1e3);t=w>.01;P=np.c_[xx[t]+.5,yy[t]+.5];dc[t]=seg(P,uv[m]);cil=np.exp(-(dc/(1.8 if f else 1.5))**2)*(.95 if f else .88);L=L*(1-cil[...,None])+np.array([.012,.008,.006])*cil[...,None]
        # sous le bord, l'intérieur rosé reste dans l'ombre
        Y=Y*(1-w[...,None])+L*w[...,None]
    np.save(f'/tmp/tete3d/r/{n}-paup.npy',np.clip(gf(MW,1.5)*1.5,0,1).astype('f2'));mu0=mu.copy()
    for _ in range(3):
        kk=binary_dilation(mu)&~mu;g_=gf(Y*mu[...,None],(1,1,0))/(gf(mu*1.,1)[...,None]+1e-6);Y[kk]=g_[kk];mu=mu|kk
    Y=np.where(mu0[...,None]|(mu&~mu0)[...,None],Y,X);Image.fromarray((np.clip(srgb(Y),0,1)*255).round().astype('u1')).save(fp);z['v']=v.astype(z['v0'].dtype);z['bord0'],z['bord1']=[np.array(b) for b in bords];np.savez_compressed(ft,**z)
if __name__=='__main__':
    for n in sys.argv[1:]:paupieres(n)
