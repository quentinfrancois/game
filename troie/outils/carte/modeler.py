# le terrain autour des lieux : terrasses, collines, volcans, anneaux. h en unités de la carte ; renvoie h, mer, et une carte de matières
from lieux3d import *
def modeler(h,mer,rgb,lo,la,b):
    x0,x1,y0,y1,pas=b; My,Mx=h.shape; P=places(lo,la,b); mat=np.zeros((My,Mx,4),np.float32) # terre battue, lave, marais, brulé
    rng=np.random.default_rng(5); br=np.zeros((My,Mx),np.float32)
    for m,a in [(60,.4),(160,.3),(420,.2),(1000,.1)]: br+=a*cv2.resize(rng.random((int(m*My/Mx),m),np.float32),(Mx,My),interpolation=cv2.INTER_CUBIC)
    def W(k,r,dx=0,dy=0):
        x,y=P[k] if isinstance(k,str) else k; x+=dx; y+=dy; i=(x-x0)/pas; j=(y1-y)/pas; R=int(r/pas)+2; s=np.s_[max(0,int(j)-R):min(My,int(j)+R),max(0,int(i)-R):min(Mx,int(i)+R)]; jj,ii=np.mgrid[s]; X=(ii-i)*pas; Y=-(jj-j)*pas; return s,X,Y,np.hypot(X,Y)
    def plat(k,r,niv=None,bord=1.6,dx=0,dy=0,terre=False):
        s,X,Y,d=W(k,r*bord*1.05,dx,dy); H=h[s]; d=d*(1+.35*(br[s]-.5)); t=1-doux(r,r*bord,d); m=~mer[s]; z=niv if niv is not None else float(np.median(H[(d<r)&m])) if ((d<r)&m).any() else .01
        if terre: c=d<r*1.12; mer[s]=mer[s]&~c; H=np.where(c&(H<.003),.006,H); m=~mer[s]
        h[s]=np.where(m,H*(1-t)+z*t,H); return z
    def bute(k,r,haut,raide=.35,dx=0,dy=0,ex=1.,rot=0.,rug=.5):
        s,X,Y,d=W(k,r*1.7*max(1,ex),dx,dy); c,q=math.cos(rot),math.sin(rot); d=np.hypot((X*c+Y*q)/ex,-X*q+Y*c)*(1+rug*(br[s]-.5)*1.6); t=1-doux(r*(1-raide),r*1.02,d); m=~mer[s]; h[s]=np.where(m,h[s]+haut*t,h[s])
    def teinte(k,r,c,f=1.,dx=0,dy=0,ex=1.):
        s,X,Y,d=W(k,r*1.6*max(1,ex),dx,dy); d=np.hypot(X/ex,Y)*(1+.9*(br[s]-.5)); mat[s][...,c]=np.maximum(mat[s][...,c],f*(1-doux(r*.55,r*1.25,d)))
    # Troie : une plaine, un plateau, la citadelle
    plat('troie',.47,.030,1.3,terre=True); bute('troie',.40,.018,.12,rug=.1); bute('troie',.165,.055,.35,dx=.02,dy=.05,rug=.25); teinte('troie',.52,0,.9)
    z=plat('athenes',.25,.022,1.4,terre=True); bute('athenes',.105,.085,.28,dy=.02,ex=1.45,rug=.35); teinte('athenes',.27,0,.8)
    plat('thebes',.19,None,1.4); bute('thebes',.17,.02,.2,rug=.1); teinte('thebes',.21,0,.8)
    plat('mycenes',.13,None,1.5); bute('mycenes',.135,.085,.6,rug=.3); teinte('mycenes',.17,0,.6)
    plat('sparte',.20,None,1.4); teinte('sparte',.21,0,.7)
    plat('delphes',.15,None,1.5); teinte('delphes',.16,0,.6)
    plat('phthie',.15,None,1.5); bute('phthie',.12,.03,.5,rug=.2); teinte('phthie',.15,0,.6)
    plat('iolcos',.14,.014,1.4,terre=False); teinte('iolcos',.15,0,.7); plat('aulis',.13,.012,1.4); teinte('aulis',.16,0,.7)
    plat('ephese',.20,.02,1.4); teinte('ephese',.23,0,.7); plat('crete',.23,.03,1.35,terre=True); teinte('crete',.24,0,.7)
    plat('rhodes',.13,.016,1.4,terre=True); teinte('rhodes',.15,0,.7); plat('naxos',.10,None,1.4); bute('naxos',.09,.03,.5); plat('ithaque',.08,None,1.5,terre=True); teinte('ithaque',.08,0,.5)
    plat('amazones',.18,None,1.5); teinte('amazones',.19,0,.8); plat('midas',.20,None,1.5); teinte('midas',.22,0,.8); plat('gorgones',.13,.05,1.5); teinte('gorgones',.15,0,.5)
    # Olympe : un sommet qui domine tout
    s,X,Y,d=W('olympe',.55); a=np.arctan2(Y,X); r=d*(1+.5*(br[s]-.5)); c=np.clip(1-r/.40,0,1); cr=1-np.abs(2*((np.sin(a*5+br[s]*9)*.5+.5))-1); H=.44*c**1.25*(1-.24*cr*np.clip(r/.12,0,1))+(br[s]-.5)*.05*c; a1=cv2.resize(rng.random((44,44),np.float32),(X.shape[1],X.shape[0]),interpolation=cv2.INTER_CUBIC); a2=cv2.resize(rng.random((110,110),np.float32),(X.shape[1],X.shape[0]),interpolation=cv2.INTER_CUBIC); H=H-np.clip(c*3,0,1)*(.055*np.abs(2*a1-1)+.024*np.abs(2*a2-1))*np.clip(r/.10,0,1); h[s]=np.where(mer[s],h[s],np.maximum(h[s],H)); plat('olympe',.075,.40,1.35)
    # Lemnos : le volcan de la forge
    s,X,Y,d=W('lemnos',.36); a=np.arctan2(Y,X); r=d*(1+.45*(br[s]-.5)); c=np.clip(1-r/.24,0,1); H=.235*c**1.35*(1-.12*np.abs(np.sin(a*7+br[s]*6))); a1=cv2.resize(rng.random((40,40),np.float32),(X.shape[1],X.shape[0]),interpolation=cv2.INTER_CUBIC); H=H-.016*np.abs(2*a1-1)*np.clip(c*4,0,1); H=np.where(r<.040,H.max()*(.70+.30*(r/.040)**2)*.86,H); h[s]=np.where(mer[s],h[s],np.maximum(h[s],H)); teinte('lemnos',.20,3,1.)
    lv=np.zeros_like(H)
    for g,q in [(-1.9,.9),(-1.2,.55),(-2.7,.6)]: aa=np.angle(np.exp(1j*(a-g-.35*np.sin(r*34+g)*np.clip(r*6,0,1)))); lv=np.maximum(lv,np.exp(-(aa*r/.0065)**2)*(r<.20*q+.04)*(r>.03))
    lv=np.maximum(lv,(r<.034)*.9); mat[s][...,1]=np.maximum(mat[s][...,1],lv*(~mer[s]))
    # Phlégra : la terre fendue
    plat('phlegra',.17,None,1.5); teinte('phlegra',.24,3,1.); s,X,Y,d=W('phlegra',.3); n=np.abs(cv2.resize(rng.random((9,9),np.float32),(X.shape[1],X.shape[0]),interpolation=cv2.INTER_CUBIC)-.5)+.25*np.abs(cv2.resize(rng.random((26,26),np.float32),(X.shape[1],X.shape[0]),interpolation=cv2.INTER_CUBIC)-.5); f=np.exp(-(n/.032)**2)*(1-doux(.09,.21,d)); mat[s][...,1]=np.maximum(mat[s][...,1],f*.8*(~mer[s])); h[s]=np.where(mer[s],h[s],h[s]-.012*f+.02*(br[s]-.5)*(1-doux(.12,.24,d)))
    # la Chimère : une montagne qui brûle
    plat('chimere',.10,None,1.6); teinte('chimere',.17,3,.9); s,X,Y,d=W('chimere',.2); n=np.abs(cv2.resize(rng.random((14,14),np.float32),(X.shape[1],X.shape[0]),interpolation=cv2.INTER_CUBIC)-.5); mat[s][...,1]=np.maximum(mat[s][...,1],np.exp(-(n/.03)**2)*(1-doux(.05,.12,d))*.8*(~mer[s]))
    # les Enfers : une gorge noire
    s,X,Y,d=W('enfers',.42); g=np.exp(-((X+.03*np.sin(Y*22))/.050)**2)*(1-doux(.05,.20,np.abs(Y+.09))); fa=np.clip(1-d/.30,0,1)**.8; h[s]=np.where(mer[s],h[s],np.maximum(h[s],.21*fa*(1+.5*(br[s]-.5)))-g*h[s]*.96); h[s]=np.where(mer[s],h[s],np.maximum(h[s],.004)); teinte('enfers',.24,3,.9)
    # Lerne : le marais
    s,X,Y,d=W('lerne',.3); plat('lerne',.17,.006,1.4); m=doux(.40,.62,br[s])*(1-doux(.12,.19,d)); mat[s][...,2]=np.maximum(mat[s][...,2],np.where(mer[s],0,m)); teinte('lerne',.20,3,.35)
    # l'Atlantide : trois anneaux
    s,X,Y,d=W('atlantide',.62); d=d*(1+.05*(br[s]-.5)); old=d<.60; mer[s]=mer[s]|old; h[s]=np.where(old,-.02,h[s])
    def an(r0,r1,z): t=(d>r0)&(d<r1)&~((np.abs(X)<.016)&(Y<0)); mer[s]=mer[s]&~t; h[s]=np.where(t,z*np.minimum(1,np.minimum(d-r0+.004,r1-d+.004)/.012)+.004*(br[s]-.5),h[s])
    an(-1,.125,.026); an(.180,.245,.022); an(.300,.375,.024); mat[s][...,0]=np.maximum(mat[s][...,0],np.where(mer[s],0,.45))
    # les îles des récits
    teinte('cyclope',.20,3,.75,dx=.0,dy=.06)
    return h,mer,mat,P,br
