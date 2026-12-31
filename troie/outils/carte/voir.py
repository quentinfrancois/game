import sys,OpenEXR,numpy as np,cv2
def lire(f,n='Combined'):
    for p in OpenEXR.File(f).parts:
        for k,v in p.channels.items():
            if k.endswith(n) or p.name().endswith(n): a=v.pixels.astype(np.float32); return a[...,:3] if a.ndim==3 else a
if __name__=='__main__':
    c=lire(sys.argv[1]); g=float(sys.argv[3]) if len(sys.argv)>3 else 1.25; c=c*g; c=np.where(c>.6,.6+(1-np.exp(-(c-.6)/.4))*.4,c); cv2.imwrite(sys.argv[2],((np.clip(c,0,1)**(1/2.2)*255)[...,::-1]).astype(np.uint8),[1,92])
