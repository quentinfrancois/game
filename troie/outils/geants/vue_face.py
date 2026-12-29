import numpy as np
from PIL import Image
d=np.load('t0.npz');v=d['v'];P=.02
D=np.full((350,350),np.nan)
def raster(v,f,P,x0,z0,n):
    D=np.full((n,n),-9.);T=v[f];g=(T[:,:,1].max(1)<1);T=T[g]
    for a,b in((0,0),(.33,.33),(.6,.2),(.2,.6),(.2,.2),(.5,.5),(.5,0),(0,.5),(1,0),(0,1)):
        p=T[:,0]*(1-a-b)+T[:,1]*a+T[:,2]*b;i=((p[:,0]-x0)/P).astype(int);j=((p[:,2]-z0)/P).astype(int);k=(i>=0)&(i<n)&(j>=0)&(j<n);np.maximum.at(D,(j[k],i[k]),-p[k,1])
    return D
if __name__=='__main__':
    D=raster(v,d['f'],P,-1.6,-1.2,160);np.save('prof.npy',D);print(D.shape,(D<-8).sum())
    gx=np.gradient(D,axis=1)/P;gz=np.gradient(D,axis=0)/P;s=np.clip((.8+.5*gx-.45*gz)/np.sqrt(1+gx**2+gz**2),0,1);im=Image.fromarray((s*255).astype('u1')[::-1]).resize((960,960),3)
    from PIL import ImageDraw
    q=ImageDraw.Draw(im)
    for t in np.arange(-1.6,1.6,.4):X=(t+1.6)/3.2*960;q.line((X,0,X,960),fill=90);q.text((X+2,2),f'{t:.1f}',fill=255)
    for t in np.arange(-1.2,2.0,.4):Y=960-(t+1.2)/3.2*960;q.line((0,Y,960,Y),fill=90);q.text((2,Y+2),f'{t:.1f}',fill=255)
    im.save('/tmp/st/vf.jpg')
