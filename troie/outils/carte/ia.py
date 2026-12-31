# RealVisXL V5 Lightning + ControlNet Union (profondeur, tuile) sur processeur
import torch, time, sys, os, cv2, numpy as np; sys.path.insert(0,'/tmp/w'); from voir import lire; from scipy.ndimage import gaussian_filter as gf
from PIL import Image
from diffusers import ControlNetUnionModel, StableDiffusionXLControlNetUnionImg2ImgPipeline, StableDiffusionXLImg2ImgPipeline, StableDiffusionXLPipeline, DPMSolverMultistepScheduler, EulerDiscreteScheduler, AutoencoderKL, UNet2DConditionModel
from transformers import CLIPTextModel, CLIPTextModelWithProjection, CLIPTokenizer
torch.set_num_threads(4); D=torch.bfloat16; R='/tmp/w/rv'
NEG='cartoon, pixar, 3d render, toy, plastic, lowpoly, illustration, painting, drawing, anime, oversaturated, neon, modern buildings, cars, roads, power lines, text, watermark, frame, border, blurry, tilt shift, medieval gothic, people closeup'
class IA:
    def __init__(s,cn=True):
        t=time.time(); s.tk=[CLIPTokenizer.from_pretrained(R+'/tokenizer'),CLIPTokenizer.from_pretrained(R+'/tokenizer_2')]; s.te=[CLIPTextModel.from_pretrained(R+'/text_encoder',variant='fp16',dtype=D),CLIPTextModelWithProjection.from_pretrained(R+'/text_encoder_2',variant='fp16',dtype=D)]
        s.cn=ControlNetUnionModel.from_pretrained('/tmp/w/cn',torch_dtype=D,low_cpu_mem_usage=True) if cn else None; u=UNet2DConditionModel.from_pretrained(R+'/unet',variant='fp16',torch_dtype=D,low_cpu_mem_usage=True); v=AutoencoderKL.from_pretrained(R+'/vae',variant='fp16',torch_dtype=D); v.enable_tiling()
        sch=DPMSolverMultistepScheduler.from_pretrained(R+'/scheduler',algorithm_type='dpmsolver++',solver_order=2,use_karras_sigmas=False,timestep_spacing='trailing') if 0 else EulerDiscreteScheduler.from_pretrained(R+'/scheduler',timestep_spacing='trailing')
        k=dict(vae=v,text_encoder=s.te[0],text_encoder_2=s.te[1],tokenizer=s.tk[0],tokenizer_2=s.tk[1],unet=u,scheduler=sch)
        s.p=StableDiffusionXLControlNetUnionImg2ImgPipeline(controlnet=s.cn,**k) if cn else None; s.t2i=StableDiffusionXLPipeline(**k); s.i2i=StableDiffusionXLImg2ImgPipeline(**k)
        for q in (s.p,s.t2i,s.i2i):
            if q: q.set_progress_bar_config(disable=True)
        print('charge',round(time.time()-t),flush=True)
    def peindre(s,im,prof,texte,force=.6,pas=6,graine=1,cfg=1.5,poids=.7,tuile=None,ptuile=.4):
        'im : base ; prof : profondeur (clair = proche)'
        C=[prof]; m=[1]; w=[poids]
        if tuile is not None: C.append(tuile); m.append(6); w.append(ptuile)
        n=max(pas,int(round(pas/force))); return s.p(prompt=texte,negative_prompt=NEG,image=im,control_image=C,control_mode=m,strength=force,num_inference_steps=n,guidance_scale=cfg,controlnet_conditioning_scale=w if len(w)>1 else w[0],generator=torch.Generator().manual_seed(graine),height=im.size[1],width=im.size[0]).images[0]
    def creer(s,texte,W=1216,H=832,pas=6,graine=1,cfg=1.5): return s.t2i(prompt=texte,negative_prompt=NEG,width=W,height=H,num_inference_steps=pas,guidance_scale=cfg,generator=torch.Generator().manual_seed(graine)).images[0]
    def reprendre(s,im,texte,force=.5,pas=6,graine=1,cfg=1.5): return s.i2i(prompt=texte,negative_prompt=NEG,image=im,strength=force,num_inference_steps=max(pas,int(round(pas/force))),guidance_scale=cfg,generator=torch.Generator().manual_seed(graine)).images[0]
def base(n,g=1.25):
    'le rendu 3D et sa profondeur, prêts à repeindre'
    c=lire(f'/tmp/w/{n}.exr')*g; c=np.where(c>.6,.6+(1-np.exp(-(c-.6)/.4))*.4,c); a=(np.clip(c,0,1)**(1/2.2)*255).astype(np.uint8); z=lire(f'/tmp/w/{n}.exr','Depth'); z=z.squeeze() if z.ndim==3 else z; z=z[...,0] if z.ndim==3 else z; p=np.percentile(z,[.3,99.7]); q=np.clip((p[1]-z)/(p[1]-p[0]),0,1); return Image.fromarray(a),Image.fromarray((np.stack([q]*3,-1)*255).astype(np.uint8))
def fondre(a,b,s=26):
    'garde les tons de la base (basses fréquences) et la matière peinte'
    A=cv2.cvtColor(np.asarray(a),cv2.COLOR_RGB2LAB).astype(np.float32); Bb=cv2.cvtColor(np.asarray(b),cv2.COLOR_RGB2LAB).astype(np.float32); o=Bb+np.stack([(gf(A[...,k],s)-gf(Bb[...,k],s))*(.85 if k==0 else 1.) for k in range(3)],-1); return Image.fromarray(cv2.cvtColor(np.clip(o,0,255).astype(np.uint8),cv2.COLOR_LAB2RGB))
