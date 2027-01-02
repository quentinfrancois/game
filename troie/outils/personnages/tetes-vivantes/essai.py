import sys;sys.path.insert(0,'/tmp/mh2')
from tete2 import *;from peau2 import *;from vue import vue;from PIL import Image
CHV=dict(thetis=((.036,.0165,.0082),(.300,.155,.078)),idaia=((.050,.0125,.0045),(.420,.135,.042)),naiade=((.0095,.0062,.0052),(.088,.058,.046)),dryade=((.0100,.0060,.0044),(.105,.062,.040)),oreade=((.070,.0135,.0040),(.560,.150,.036)),charite=((.120,.060,.021),(.700,.440,.190)),baigneuse=((.018,.0080,.0040),(.165,.080,.038)),ondine=((.034,.0095,.0042),(.290,.092,.034)))
ME=np.load('/tmp/mh2/marges.npz')
VU=None
def couture(v,f):
    """les faces à cheval sur l'arrière de la tête reçoivent leurs propres sommets"""
    uv=depliage(VU if VU is not None and len(VU)==len(v) else v);u=uv[f][:,:,0];c=(u.max(1)-u.min(1))>.5;return uv,c
if __name__=='__main__':
    R=[];PL=[]
    for n in sys.argv[1:]:
        t=fabriquer(n);v=t['v'];F=tri(B['f'][~DEDANS]);h=(v[F][:,:,1].min(1)>1.45)&(abs(v[F][:,:,0]).max(1)<.11);f=F[h];uv,c=couture(v,f);f=f[~c]
        M=[np.r_[v[ME['h1']],v[ME['h-1']]],np.r_[v[ME['b1']],v[ME['b-1']]]]
        I,m=peindre(t,v,f,uv,CHV[n],M);Image.fromarray(I).save(f'/tmp/mh2/r/{n}-peau.png');PL.append(I[::2,::2])
        lin=lambda s:np.where(s<=.04045,s/12.92,((s+.055)/1.055)**2.4);tx=lin(I/255.)
        # aperçu : couleur lue par pixel
        from outils3d import raster,interp,bil,normales
        def app(v,a,E=3600.,N_=640,cy=1.625):
            GL=[globe(*o) for o in t['O']];nv=len(v);uv_=np.r_[uv,np.zeros((len(GL[0][0])*2,2))];v=np.r_[v,GL[0][0],GL[1][0]];T=np.r_[f,GL[0][1]+nv,GL[1][1]+nv+len(GL[0][0])];c_,s_=np.cos(a),np.sin(a);x=v[:,0]*c_+v[:,2]*s_;z=-v[:,0]*s_+v[:,2]*c_;x=x-.04*s_;P=np.c_[N_/2+x*E,N_/2-(v[:,1]-cy)*E];n_=normales(v,T);t_,Bc,Z=raster(P,T,N_,z=z);nn=interp(t_,Bc,T,n_);uu=interp(t_,Bc,T,uv_);pp=interp(t_,Bc,T,v);k=bil(tx,uu[...,0].ravel()*N,uu[...,1].ravel()*N).reshape(N_,N_,3);oe=t_>=len(f)
            for c0,r in t['O']:d=np.hypot(pp[...,0]-c0[0],pp[...,1]-c0[1]);k[oe&(abs(pp[...,0]-c0[0])<.02)]=[.45,.42,.40];
            for c0,r in t['O']:d=np.hypot(pp[...,0]-c0[0],pp[...,1]-c0[1]);k[oe&(d<.0060)]=np.array([.10,.13,.11]);k[oe&(d<.0026)]=.004
            L1=np.array([-.5*c_-.0,.45,.0])+np.array([-s_,0,c_])*.75;L1/=np.linalg.norm(L1);w=nn@L1;l=np.clip((w+.35)/1.35,0,1)[...,None]**np.array([.85,1.05,1.15]);im=k*(l*1.0+.22);im[t_<0]=.12;return (np.clip(srgb(im*1.15),0,1)*255).astype('u1')
        U=t['U'];R.append(np.hstack([app(v,0),app(v,-.3,8000.,cy=1.648),app(v+U['sourire'],.35),app(v+U['cligne'],0)]))
    Image.fromarray(np.vstack(R)).save('/tmp/vues/Z.jpg',quality=93);Image.fromarray(np.hstack(PL)).save('/tmp/vues/Y.jpg',quality=92)
