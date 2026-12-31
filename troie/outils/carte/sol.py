# le terrain dans le plan de la carte : hauteur, couleur, mer, neige
import sys; sys.path.insert(0,'/tmp/w')
from geo import *; from scipy.ndimage import map_coordinates as mc, gaussian_filter as gf, median_filter as mf, distance_transform_edt as edt, label
import cv2
F,(x0,x1,y0,y1)=champ(.02); N=int(sys.argv[1]) if len(sys.argv)>1 else 3600; pas=(x1-x0)/N; Mx=N; My=int((y1-y0)/pas); X=x0+(np.arange(Mx)+.5)*pas; Y=y1-(np.arange(My)+.5)*pas
print('grille',Mx,My,(x0,x1,y0,y1),'pas',pas)
k=12; gx,gy=np.meshgrid(X[::k].tolist()+[X[-1]],Y[::k].tolist()+[Y[-1]]); L=F(np.stack([gx.ravel(),gy.ravel()],1)).reshape(gx.shape+(2,))
ix=np.arange(Mx)/k; iy=np.arange(My)/k; ix=np.minimum(ix,gx.shape[1]-1); iy=np.minimum(iy,gx.shape[0]-1); JJ,II=np.meshgrid(iy,ix,indexing='ij')
lo=mc(L[...,0],[JJ,II],order=1); la=mc(L[...,1],[JJ,II],order=1)
# relief
D=np.load('dem_egee.npz'); z=int(D['z']); n=2**z*256; H=D['h']; H=np.where((H>5500)|(H<-5200),0,H)
px=(lo+180)/360*n-int(D['x0'])*256-.5; py=(1-np.arcsinh(np.tan(np.radians(la)))/np.pi)/2*n-int(D['y0'])*256-.5
Hs=cv2.resize(gf(H,1.0),None,fx=.5,fy=.5,interpolation=cv2.INTER_AREA); h=mc(Hs,[py/2-.25,px/2-.25],order=1,mode='nearest').astype(np.float32)
# couleur
S=np.load('sat_egee.npy',mmap_mode='r'); f2=2; S=np.array(S).astype(np.float32); S=cv2.resize(S,None,fx=.5,fy=.5,interpolation=cv2.INTER_AREA)/10000; P=375
C4=np.stack([mc(S[...,c],[(43-la)*P-.5,(lo-18)*P-.5],order=1,mode='constant') for c in range(4)],-1).astype(np.float32)
vu=C4[...,1]>.002; ndwi=(C4[...,1]-C4[...,3])/(C4[...,1]+C4[...,3]+1e-4); eau=(~vu)|(ndwi>.0)|(h<-12)

# le ciel de l'image : trous à l'intérieur des terres (tuiles absentes) -> selon le relief
eau&=~((~vu)&(h>8)); lb,nb=label(eau); t=np.bincount(lb.ravel()); petit=t<30; petit[0]=False; eau&=~petit[lb]
eau|=(lo<19.05)&(la<41.2)|(lo<18.3)
lb,nb=label(~eau); t=np.bincount(lb.ravel()); petit=t<14; petit[0]=False; eau|=petit[lb]
# mer ou lac : la mer touche le bord ou est grande et basse
lb,nb=label(eau); mer=np.zeros_like(eau); t=np.bincount(lb.ravel()); hm=np.bincount(lb.ravel(),h.ravel())/np.maximum(t,1); ok=(t>4000)&(hm<3); ok[0]=False; mer=ok[lb]; lac=eau&~mer
print('mer',mer.mean(),'lacs',lac.mean())
np.savez('sol.npz',h=h.astype(np.float32),rgb=C4[...,:3],nir=C4[...,3],mer=mer,lac=lac,vu=vu,lo=lo.astype(np.float32),la=la.astype(np.float32),b=(x0,x1,y0,y1,pas))
im=np.clip(C4[...,:3]*3.2,0,1)**(1/1.8); im[mer]=(.05,.12,.2); im[lac]=(.1,.3,.4); cv2.imwrite('sol.jpg',cv2.resize((im[...,::-1]*255).astype(np.uint8),(1500,int(1500*My/Mx)),interpolation=cv2.INTER_AREA))
