# masque.png : rouge = distance au rivage (sur la mer), vert = lave et feux, bleu = mer
import sys; sys.path.insert(0,'/tmp/w'); from coudre import coudre; import numpy as np, cv2; from scipy.ndimage import distance_transform_edt as edt, gaussian_filter as gf, label
c=coudre('/tmp/w/masq'); mer=c[...,2]>.5; W=2048; m=cv2.resize(mer.astype(np.float32),(W,W*3//4),interpolation=cv2.INTER_AREA); 
t=~mer; lb,n=label(t); ta=np.bincount(lb.ravel()); gros=ta>260; gros[0]=False; cote=gros[lb]   # les nefs ne font pas de rivage
d=edt(~cote)*(1024/mer.shape[1]); d=cv2.resize(d.astype(np.float32),(W,W*3//4),interpolation=cv2.INTER_AREA); f=gf(cv2.resize(c[...,1],(W,W*3//4),interpolation=cv2.INTER_AREA),.6)
R=np.sqrt(np.clip(d/64,0,1)); o=np.stack([R,np.clip(f,0,1),m],-1); cv2.imwrite(sys.argv[1],(o*255).round().astype(np.uint8)[...,::-1],[16,9]); print(o.shape,d.max(),f.max())
