# couleur du sol : le satellite, débarrassé des villes d'aujourd'hui, dans des tons sourds et chauds ; neige des sommets ; profondeur de la mer
import sys; sys.path.insert(0,'/tmp/w')
from geo import *; from scipy.ndimage import gaussian_filter as gf, distance_transform_edt as edt, map_coordinates as mc
import cv2
Z=np.load('sol.npz'); h=Z['h'].copy(); rgb=Z['rgb'].astype(np.float32); mer=Z['mer'].copy(); lac=Z['lac']; vu=Z['vu']; x0,x1,y0,y1,pas=Z['b']; My,Mx=h.shape
def px(u,v): x,y=sol(u,v); return (x-x0)/pas,(y1-y)/pas
ZS=7.6/82000  # hauteur : le vrai relief, neuf fois plus haut
R=np.random.default_rng(3)
def bruit(n,oct=6,g=.5,cr=False,s=0):
    r=np.random.default_rng(s); o=np.zeros((n,n),np.float32); a=1; t=0
    for k in range(oct):
        m=4*2**k+1; b=cv2.resize(r.random((m,m),np.float32),(n,n),interpolation=cv2.INTER_CUBIC); b=1-abs(2*b-1) if cr else b; o+=a*b; t+=a; a*=g
    return o/t
# --- les îles des récits, prises au vrai relief des Éoliennes ---
E=np.load('dem_eoles.npz'); Eh=E['h']; En=2**int(E['z'])*256; ES=np.load('sat_eoles.npy').astype(np.float32)/10000
def ile(u,v,lon,lat,km,ray,haut,rot=0.,seuil=1.):
    global h,rgb,mer
    cx,cy=px(u,v); r=ray/pas; j0,j1,i0,i1=int(cy-r*1.1),int(cy+r*1.1),int(cx-r*1.1),int(cx+r*1.1); jj,ii=np.mgrid[j0:j1,i0:i1]; dx=(ii-cx)/r; dy=(jj-cy)/r; c,s=math.cos(rot),math.sin(rot); ex=(dx*c-dy*s)*km; ey=-(dx*s+dy*c)*km
    lo=lon+ex/(111.3*math.cos(math.radians(lat))); la=lat+ey/111.; qx=(lo+180)/360*En-int(E['x0'])*256; qy=(1-np.arcsinh(np.tan(np.radians(la)))/np.pi)/2*En-int(E['y0'])*256
    a=mc(gf(Eh,1.),[qy,qx],order=1); co=np.stack([mc(ES[...,k],[(39-la)*750,(lo-14)*750],order=1) for k in range(3)],-1); a=np.where((dx**2+dy**2)<1,a,0); t=a>seuil; hh=a/a.max()*haut/ZS
    H=h[j0:j1,i0:i1]; H[t]=hh[t]; rgb[j0:j1,i0:i1][t]=co[t]; mer[j0:j1,i0:i1][t]=False
def rochers(u,v,L,s=0):
    'des écueils : (dx,dy,rayon,hauteur)'
    cx,cy=px(u,v)
    for k,(dx,dy,ray,haut) in enumerate(L):
        r=ray/pas; X,Y=cx+dx/pas,cy-dy/pas; n=int(r*1.4)*2; j0=int(Y)-n//2; i0=int(X)-n//2; jj,ii=np.mgrid[0:n,0:n]; d=np.hypot(ii-n/2,(jj-n/2)*1.1)/r; b=bruit(n,5,.55,False,s*10+k); c=bruit(n,6,.6,True,s*10+k+5); a=1-d+(b-.5)*1.1; t=a>.18; hh=np.clip((a-.18)/.8,0,1)**.62*(.45+.9*c)*haut/ZS
        t&=hh>0; H=h[j0:j0+n,i0:i0+n]; t&=(H<1)|(hh>H); H[t]=hh[t]; g=(.13+.10*c+.05*b)[...,None]*np.array([1.05,1.,.9]); rgb[j0:j0+n,i0:i0+n][t]=g[t]; mer[j0:j0+n,i0:i0+n][t]=False
ile(.0640,.6000,15.213,38.793,3.1,.44,.30,.4)          # le Cyclope : Stromboli
ile(.3380,.9000,14.838,38.560,4.6,.40,.17,.2)          # les Gorgones : Salina
rochers(.0840,.7750,[(0,0,.17,.30),(-.22,.03,.11,.20),(.20,-.05,.10,.17),(.05,.17,.07,.12),(-.10,-.17,.06,.08),(.29,.08,.04,.06)],1)   # les Sirènes
rochers(.8830,.9250,[(.16,0,.15,.22),(-.02,-.09,.06,.09),(.31,-.06,.05,.08)],2)   # Andromède
rochers(.1220,.4180,[(0,0,.09,.20),(.10,-.02,.04,.08)],3)   # Scylla, face à Charybde
from modeler import modeler
hu,mer,MAT,PL,BR=modeler(np.where(mer,h,np.maximum(h,0))*ZS,mer,rgb,Z['lo'],Z['la'],Z['b']); h=np.where(mer,np.minimum(h,-1),hu/ZS); rgb[(~mer)&(rgb[...,1]<.004)]=(.14,.12,.085)
recit=np.zeros_like(mer); 
for (u,v,r) in [(.567,.27,.3),(.424,.235,.3),(.064,.6,.6),(.338,.9,.5),(.084,.775,.6),(.883,.925,.6),(.122,.418,.25)]:
    cx,cy=px(u,v); jj,ii=np.ogrid[0:My,0:Mx]; recit|=np.hypot(ii-cx,jj-cy)<r/pas
# --- terres ---
terre=~mer; h=np.where(terre,np.maximum(h,6),np.minimum(h,-1)); 
L=rgb@np.array([.3,.55,.15]); trou=terre&(rgb[...,1]<.004)
m=gf(rgb*(terre&~trou)[...,None],(9,9,0))/np.maximum(gf((terre&~trou).astype(np.float32),9),1e-3)[...,None]; rgb[trou]=m[trou]
q=(rgb*255*2.5).clip(0,255).astype(np.uint8); med=cv2.medianBlur(q,9).astype(np.float32)/637.5; Lm=med@np.array([.3,.55,.15]); L=rgb@np.array([.3,.55,.15]); w=np.clip((L/np.maximum(Lm,.01)-1.12)/.25,0,1)*(h<1900); rgb=rgb*(1-w[...,None])+med*w[...,None]   # villes, carrières : on les efface
gros=np.stack([gf(rgb[...,k],14) for k in range(3)],-1); Lg=gros@np.array([.3,.55,.15]); L=rgb@np.array([.3,.55,.15]); w=np.clip((L-.125)/.06,0,1)*(h<1500); rgb*=(1-.42*w)[...,None]   # l'Anatolie trop claire
c=np.clip(rgb*2.3,0,1.2); g=c@np.array([.3,.55,.15]); c=g[...,None]+(c-g[...,None])*1.35; c*=np.array([1.04,1.0,.86]); 
# plus de forêts : l'Antiquité était plus verte, surtout sur les pentes moyennes
gy,gx=np.gradient(gf(h,1.5)); pente=np.hypot(gx,gy); n=np.zeros_like(h); 
for k,(m_,a) in enumerate([(30,.5),(90,.3),(260,.2)]): n+=a*cv2.resize(R.random((int(m_*My/Mx),m_),np.float32),(Mx,My),interpolation=cv2.INTER_CUBIC)
veg=np.clip((c[...,1]-c[...,0])*14+.55,0,1)*np.clip((1900-h)/500,0,1); foret=np.clip((n-.42)*6+(veg-.5)*2.2,0,1)*np.clip(pente/14,.15,1)*np.clip((h-40)/160,0,1); c=c*(1-.55*foret[...,None])+np.array([.050,.072,.030])*.55*foret[...,None]
# la roche à nu sur les fortes pentes, la neige en haut
ro=np.clip((pente-75)/90,0,1)*np.clip((h-500)/900,0,1)[...]; c=c*(1-.5*ro[...,None])+np.array([.25,.215,.17])*.5*ro[...,None]
lim=1780+260*(n-.5)*4+np.clip(-gy*4,-250,250); lim+=420*np.clip((Z['lo']-26)/2,0,1); ne=np.clip((h-lim)/330,0,1)*(~recit)*np.clip(1.25-pente/330,.25,1); c=c*(1-ne[...,None])+np.array([.80,.83,.88])*ne[...,None]
# plages et falaises claires au ras de l'eau
de=edt(terre); pl=np.clip(1.6-de/1.6,0,1)*np.clip((60-h)/60,0,1); c=c*(1-.45*pl[...,None])+np.array([.36,.30,.21])*.45*pl[...,None]
c[lac&~mer]=(.03,.075,.085)
f3=BR[...,None]; k=MAT[...,0:1]*(.45+.8*f3); k=np.clip(k,0,.85); c=c*(1-k)+np.array([.30,.225,.145])*(.75+.5*f3)*k          # terre battue
k=np.clip(MAT[...,3:4]*(.7+.6*f3),0,.93); c=c*(1-k)+np.array([.052,.043,.037])*(.55+.9*f3)*k          # terre brûlée
k=MAT[...,2:3]; c=c*(1-k)+np.array([.018,.030,.022])*k; h=np.where(MAT[...,2]>.6,np.minimum(h,.0045/ZS),h)   # marais
# --- mer --- : la profondeur près des côtes, puis le large
dm=edt(~terre); ouest=np.clip((21-Z['lo'])/1.,0,1)*np.clip((Z['la']-37.5),0,1); pr=np.where(terre,0,np.maximum(-gf(np.minimum(h,0),3)*(1-ouest),dm*(1.4+5*ouest))); a=np.exp(-pr/9.)[...,None]; b=np.exp(-pr/70.)[...,None]; e=np.exp(-pr/900.)[...,None]
large=np.array([.0085,.026,.042]); milieu=np.array([.011,.045,.062]); bord=np.array([.026,.098,.105]); sable=np.array([.13,.19,.16]); M=large*(1-e)+milieu*e; M=M*(1-b)+bord*b; M=M*(1-a*.7)+sable*a*.7; 
c=np.where(terre[...,None],c,M).clip(0,1).astype(np.float32)
hz=np.where(terre,h,0)*ZS; hz=np.where(terre,gf(hz,.7)+.0015,-.004).astype(np.float32); np.savez('pret.npz',h=hz,terre=terre,dm=dm.astype(np.float32),b=Z['b']); 
cv2.imwrite('couleur.exr' if 0 else 'couleur.png',(np.clip(c,0,1)**(1/2.2)*65535)[...,::-1].astype(np.uint16)); cv2.imwrite('lave.png',(np.clip(MAT[...,1],0,1)*65535).astype(np.uint16)); import json; json.dump(PL,open('places.json','w'))
cv2.imwrite('couleur.jpg',cv2.resize((np.clip(c*1.2,0,1)**(1/2.2)*255)[...,::-1].astype(np.uint8),(1500,int(1500*My/Mx)),interpolation=cv2.INTER_AREA)); print('hauteur max',hz.max())
