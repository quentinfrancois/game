# finition des toiles : grain de papier, nuages d'encre, contours légèrement chargés, puis compression
import cv2,numpy as np,sys,os,glob
os.makedirs('img',exist_ok=True)
H,W=900,3600
def fbm(seed):
    r=np.random.default_rng(seed);o=np.zeros((H,W),np.float32);a=1
    for k in(5,10,20,40,90,200):
        h=max(2,k*H//W*2+2);n=r.random((h,k)).astype(np.float32);n=np.concatenate([n,n[:,:1]],1);o+=a*cv2.resize(n,(W+W//k,H),interpolation=cv2.INTER_CUBIC)[:,:W];a*=.6
    return (o-o.mean())/o.std()
def fin(i,pl):
    x=cv2.imread('brut/%d-%s.png'%(i,pl),cv2.IMREAD_UNCHANGED).astype(np.float32);al=x[...,3:]/255 if x.shape[2]==4 else np.ones((H,W,1),np.float32);c=x[...,:3]
    n=fbm(i*9+len(pl));g=np.random.default_rng(3).normal(0,1,(H,W)).astype(np.float32);g=cv2.GaussianBlur(g,(0,0),.8)
    force={'loin':.045,'moyen':.05,'proche':.045,'devant':.0}[pl]
    l=c.mean(2);d=cv2.GaussianBlur(l,(0,0),5)-l;enc=np.clip(d,0,30)*.22      # encre qui s'accumule côté sombre
    c=c*(1+force*n[...,None])+g[...,None]*2.6-enc[...,None]
    sat={(8,'loin'):.42,(8,'moyen'):.8,(6,'proche'):.78,(6,'moyen'):.72,(1,'moyen'):.85,(3,'proche'):.9}.get((i,pl),1)
    if sat<1:
        gr=c.mean(2,keepdims=True)*np.float32([.955,.985,1.0]);c=gr+(c-gr)*sat
    if (i,pl)==(8,'loin'):c=c*.86
    c=np.clip(c,0,255);o=np.concatenate([c,al*255],2).astype(np.uint8) if pl!='loin' else c.astype(np.uint8)
    q={'loin':80,'moyen':80,'proche':84,'devant':60}[pl]
    if pl=='devant':o=cv2.resize(o,(W//2,H//2),interpolation=cv2.INTER_AREA)
    cv2.imwrite('img/%d-%s.webp'%(i,pl),o,[cv2.IMWRITE_WEBP_QUALITY,q])
L=[int(a) for a in sys.argv[1].split(',')] if len(sys.argv)>1 else range(10)
for i in L:
    for pl in('loin','moyen','proche','devant'):fin(i,pl)
def vue(i,cam=300,w=1350):
    def bande(pl,v):
        x=cv2.imread('img/%d-%s.webp'%(i,pl),cv2.IMREAD_UNCHANGED);x=cv2.resize(x,(W,H)) if x.shape[1]!=W else x;s=int(cam*v*1.5)%W;return np.roll(x,-s,1)[:,:w].astype(np.float32)
    o=bande('loin',.15)[...,:3]
    for pl,v in(('moyen',.45),('proche',1),('devant',1.3)):
        x=bande(pl,v);a=x[...,3:]/255;o=o*(1-a)+x[...,:3]*a
    return o[60:60+760].astype(np.uint8)
r=[vue(i) for i in L];rows=[np.hstack(r[k:k+2]+([np.zeros_like(r[0])] if len(r[k:k+2])<2 else [])) for k in range(0,len(r),2)];o=np.vstack(rows);cv2.imwrite('apercu.jpg',cv2.resize(o,None,fx=.68,fy=.68,interpolation=cv2.INTER_AREA),[1,88])
print(sum(os.path.getsize(f) for f in glob.glob('img/*'))//1024,'Ko')
