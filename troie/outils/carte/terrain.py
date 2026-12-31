# tout le terrain repeint en photographie aérienne, par carrés de 1024 qui se recouvrent : python terrain.py graine -> tr/x_y.png, puis coller()
import sys; sys.path.insert(0,'/tmp/w'); from geo import *
import numpy as np, cv2, os, time
from voir import lire
def tout(nom='base',A=4,B=3):
    P=lambda q: (lambda z:z.reshape(z.shape[0],z.shape[1],-1)[...,0])(q)
    c=np.concatenate([np.concatenate([lire(f'{nom}_{a}_{b}.exr')[...,:3] for a in range(A)],1) for b in range(B)],0).astype(np.float32)
    z=np.concatenate([np.concatenate([P(lire(f'{nom}_{a}_{b}.exr','Depth')) for a in range(A)],1) for b in range(B)],0).astype(np.float32)
    u,v=np.meshgrid((np.arange(LG)+.5)/LG,(np.arange(HG)+.5)/HG); x,y=sol(u[::8,::8],v[::8,::8]); p=(np.stack([x,y,0*x],-1)-C)@av
    p=cv2.resize(p.astype(np.float32),(LG,HG),interpolation=cv2.INTER_LINEAR); c=c*1.25; c=np.where(c>.6,.6+(1-np.exp(-(c-.6)/.4))*.4,c)
    return (np.clip(c,0,1)**(1/2.2)*255).astype(np.uint8),np.clip(p-z,0,None)
LG,HG=4096,3072; XS=[0,768,1536,2304,3072]; YS=[0,680,1368,2048]
T='satellite photograph of rugged mediterranean mountain ranges and coastline, pine forests, maquis, rocky ridges, scree, eroded ravines, dry meadows, some snow on the highest peaks, low golden sun, long shadows, photorealistic, highly detailed natural terrain'
def terre():
    from coudre import coudre
    from scipy.ndimage import distance_transform_edt as edt, label
    mer=coudre('/tmp/w/masq')[...,2]>.5; lb,n=label(~mer); ta=np.bincount(lb.ravel()); g=ta>260; g[0]=False; return edt(~g[lb]).astype(np.float32)
def coller(base,d):
    'les carrés, fondus les uns dans les autres, sur la terre et le bord de l eau ; la neige reste'
    s=np.zeros(base.shape,np.float32); w=np.zeros(base.shape[:2],np.float32)
    for y in YS:
        for x in XS:
            f=f'/tmp/w/tr/{x}_{y}.png'
            if not os.path.exists(f): continue
            a=cv2.imread(f)[...,::-1].astype(np.float32); t=np.arange(1024); bx=np.minimum(t+1 if x else 1e4,1024-t if x<XS[-1] else 1e4); by=np.minimum(t+1 if y else 1e4,1024-t if y<YS[-1] else 1e4); q=np.minimum.outer(np.broadcast_to(by,1024),np.broadcast_to(bx,1024)); q=np.clip((q-60)/70,1e-4,1).astype(np.float32); s[y:y+1024,x:x+1024]+=a*q[...,None]; w[y:y+1024,x:x+1024]+=q
    s/=np.maximum(w,1e-4)[...,None]; mn=base.min(-1); sat=base.max(-1)-mn; ng=cv2.GaussianBlur(np.clip((mn-120)/60,0,1)*np.clip((62-sat)/30,0,1),(0,0),1.5)[...,None]
    fl=lambda q,e: cv2.GaussianBlur(q,(0,0),e); neige=fl(base,3.)+(s-fl(s,3.))*1.25; s=s*(1-ng)+neige*ng
    m=(np.clip((30-d)/18,0,1)*(w>0))[...,None]; return base*(1-m)+s*m
if __name__=='__main__':
    if not os.path.exists('tout.npz'): c,h=tout(); np.savez('tout.npz',c=c,h=h)
    from ia import *; import diffusers.pipelines.controlnet.pipeline_controlnet_union_sd_xl_img2img as M
    g=int(sys.argv[1]); Z=np.load('tout.npz'); c,h=Z['c'],Z['h']; q=np.clip(h/np.percentile(h,99.7),0,1)**.8; d=terre(); os.makedirs('tr',exist_ok=True); s=IA(); B=torch.randn(1,4,HG//8,LG//8,generator=torch.Generator().manual_seed(g)); vrai=M.randn_tensor
    for y in sorted(YS,key=lambda y:abs(y-900)):
        for x in XS:
            f=f'tr/{x}_{y}.png'; part=(d[y:y+1024,x:x+1024]<20).mean()
            if os.path.exists(f) or part<.02: print('saute',x,y,round(float(part),3),flush=True); continue
            M.randn_tensor=lambda shape,**k: B[:,:,y//8:y//8+128,x//8:x//8+128].to(k.get('dtype') or torch.float32) if tuple(shape)==(1,4,128,128) else vrai(shape,**k)
            t=time.time(); im=Image.fromarray(c[y:y+1024,x:x+1024]); pr=Image.fromarray((np.stack([q[y:y+1024,x:x+1024]]*3,-1)*255).astype(np.uint8)); fondre(im,s.peindre(im,pr,T,.5,4,g,1.5,.6),20).save(f); print('terre',x,y,round(float(part),2),round(time.time()-t),flush=True)
