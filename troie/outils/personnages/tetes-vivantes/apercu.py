import sys;sys.path.insert(0,'/tmp/mh2')
from essai import *
from outils3d import raster,interp,bil,normales
S=2;R=[]
import assemble as AS
import peau3;peindre=peau3.peindre
for n in sys.argv[1:]:
    t=fabriquer(n);v=t['v'];U=t['U'];F=tri(B['f'][~DEDANS]);h=(v[F][:,:,1].min(1)>1.43)&(abs(v[F][:,:,0]).max(1)<.12);f=F[h];import essai;essai.VU=t['vu'];uv,c=couture(v,f);f=f[~c];fe=f
    M=[np.r_[v[ME['h1']],v[ME['h-1']]],np.r_[v[ME['b1']],v[ME['b-1']]]];I,m=peindre(t,v,f,uv,CHV.get(n,CHV["thetis"]),M);lin=lambda s:np.where(s<=.04045,s/12.92,((s+.055)/1.055)**2.4);tx=lin(I/255.)
    de=np.r_[tri(B['g_helper-upper-teeth']),tri(B['g_helper-lower-teeth'])];din=tri(B['f'][DEDANS])
    ci=AS.cils2(t,np.random.default_rng(4))
    def app(v,a,pc=(),E=4300.*S/2,N_=620*S,cy=1.634):
        GL=[globe(*o) for o in t['O']];nv=len(v);ng=len(GL[0][0]);cv=ci['v']+sum((ci['de'][:,AS.FORMES.index(e)]*w for e,w in pc),0*ci['v']);uv_=np.r_[uv,np.zeros((ng*2+len(cv),2))];v=np.r_[v,GL[0][0],GL[1][0],cv];T=np.r_[fe,GL[0][1]+nv,GL[1][1]+nv+ng,de,din,ci['f']+nv+2*ng];c_,s_=np.cos(a),np.sin(a);x=v[:,0]*c_+v[:,2]*s_-.030*s_;z=-v[:,0]*s_+v[:,2]*c_;P=np.c_[N_/2+x*E,N_/2-(v[:,1]-cy)*E];n_=normales(v,T);t_,Bc,Z=raster(P,T,N_,z=z);nn=interp(t_,Bc,T,n_);nn/=np.linalg.norm(nn,axis=-1,keepdims=True)+1e-9;uu=interp(t_,Bc,T,uv_);pp=interp(t_,Bc,T,v);k=bil(tx,uu[...,0].ravel()*N,uu[...,1].ravel()*N).reshape(N_,N_,3);a0=len(fe);a1=a0+2*len(GL[0][1]);a2=a1+len(de);oe=(t_>=a0)&(t_<a1)
        k[(t_>=a1)&(t_<a2)]=[.60,.54,.47];k[t_>=a2]=[.07,.015,.013];a3=a2+len(din);k[t_>=a3]=[.010,.006,.005]
        for c0,r in t['O']:
            d=np.hypot(pp[...,0]-c0[0],pp[...,1]-c0[1]);z_=oe&(abs(pp[...,0]-c0[0])<.02);o=(pp[...,1]-c0[1]);k[z_]=(np.array([.50,.46,.43])*(1-.45*np.clip((o+.001)/.006,0,1))[...,None])[z_];i=z_&(d<.0062);k[i]=(np.array([.13,.075,.036])*(1.5-.9*(d/.0062))[...,None])[i];k[z_&(d<.0025)]=.003
        V_=np.array([-s_,0,c_]);L1=np.array([c_,0,s_])*-.5+np.array([0,.5,0])+V_*.75;L1/=np.linalg.norm(L1);w=nn@L1;l=np.clip((w+.35)/1.35,0,1)[...,None]**np.array([.85,1.05,1.15]);H=L1+V_;H/=np.linalg.norm(H);sp=np.clip(nn@H,0,1);br=(.05*sp**18+.05*sp**60)[...,None]*(t_<a1)[...,None]+(oe*.8)[...,None]*(sp[...,None]**400);im=k*(l*1.05+.20)+br;im[t_<0]=[.030,.034,.045];g=(np.clip(srgb(im*1.1),0,1)*255).astype('u1');return np.asarray(Image.fromarray(g).resize((620,620),Image.LANCZOS))
    c_=lambda g:g[150:520,110:480] if 0 else g
    q=[app(v,0.,(),E=6300.,cy=1.630),app(v+U['cligne'],0.,(('cligne',1.),),E=6300.,cy=1.630)]
    R.append(np.hstack(q))
Image.fromarray(np.vstack(R)).save('/tmp/vues/AP_'+sys.argv[1]+'.jpg',quality=93)
