# la tête f03 garde aux tempes une trace bleue de sa photo d'origine : on la remplace par la peau voisine
import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter,binary_dilation,binary_closing
P='/home/user/game/troie/donnees/tetes/f03-peau.webp';I=np.array(Image.open(P).convert('RGB')).astype(float);H,W,_=I.shape;s=W/640;y,x=np.mgrid[:H,:W]/s
R,G,B=I.transpose(2,0,1);zone=((x>198)&(x<246)&(y>138)&(y<292))|((x>392)&(x<440)&(y>138)&(y<292));zone|=((x>225)&(x<262)&(y>146)&(y<166))|((x>378)&(x<412)&(y>146)&(y<166))
m=zone&((R-B<78)|(R-G<38));sour=(y>150)&(((x>240)&(x<300))|((x>340)&(x<397)))&(R<110);m&=~sour;m=binary_closing(m,iterations=3);m=binary_dilation(m,iterations=5)&binary_dilation(zone,iterations=3)&~binary_dilation(sour,iterations=2)
k=(~m).astype(float)*((R-B)>60)
out=I.copy();acc=np.zeros_like(I);w=np.zeros((H,W));
for sg in(3,6,12,24):
    a=np.dstack([gaussian_filter(I[...,c]*k,sg) for c in range(3)]);b=gaussian_filter(k,sg);f=(b>.02)&(w==0);acc[f]=a[f]/b[f][:,None];w[f]=1
d=gaussian_filter(m.astype(float),2.5)[...,None];grain=I-np.dstack([gaussian_filter(I[...,c],2) for c in range(3)]);out=I*(1-d)+d*(acc+grain*.25);out=np.clip(out,0,255).astype('u1');Image.fromarray(out).save(P,quality=88,method=6);Image.fromarray(out).resize((640,640)).save('tx2.png')
