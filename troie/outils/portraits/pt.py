import os,time,sys;os.environ.update(HF_HUB_OFFLINE='1',HF_HUB_DISABLE_TELEMETRY='1',DIFFUSERS_VERBOSITY='error')
import torch,numpy as np
from PIL import Image
from diffusers import StableDiffusionXLPipeline as T2I,StableDiffusionXLImg2ImgPipeline as I2I,StableDiffusionXLInpaintPipeline as INP,DPMSolverMultistepScheduler as DPM,DPMSolverSDEScheduler
torch.set_num_threads(4);torch.set_grad_enabled(False);B=torch.bfloat16
def charger(D='/tmp/dl/rv'):
    t=time.time();P=T2I.from_pretrained(D,variant='fp16',torch_dtype=B,use_safetensors=True,add_watermarker=False);P.vae.to(torch.float32);P.scheduler=DPM.from_config(P.scheduler.config,algorithm_type='sde-dpmsolver++',use_karras_sigmas=True,timestep_spacing='trailing')
    P.unet.to(memory_format=torch.channels_last);P.set_progress_bar_config(disable=True);print('chargé',round(time.time()-t,1),flush=True);return P
_c={}
def texte(P,q,neg=''):
    if (q,neg) not in _c:_c[q,neg]=P.encode_prompt(q,negative_prompt=neg,do_classifier_free_guidance=True)
    return _c[q,neg]
def image(P,L):
    v=P.vae;x=L.to(torch.float32)/v.config.scaling_factor;y=v.decode(x,return_dict=False)[0];return Image.fromarray(((y[0].permute(1,2,0).clamp(-1,1)+1)*127.5).round().byte().numpy())
def creer(P,q,neg='',graine=11,W=832,H=832,pas=6,cfg=1.):
    a,b,c,d=texte(P,q,neg);return image(P,P(prompt_embeds=a,negative_prompt_embeds=b,pooled_prompt_embeds=c,negative_pooled_prompt_embeds=d,num_inference_steps=pas,guidance_scale=cfg,width=W,height=H,generator=torch.Generator().manual_seed(graine),output_type='latent').images)
def refaire(P,q,im,force=.8,neg='',graine=11,W=832,H=832,pas=8):
    # part d'une image (la sculpture dans sa lumière) et la repeint
    if '_i' not in _c:_c['_i']=I2I(**{k:v for k,v in P.components.items() if k in('vae','text_encoder','text_encoder_2','tokenizer','tokenizer_2','unet','scheduler')},add_watermarker=False);_c['_i'].set_progress_bar_config(disable=True)
    x=torch.from_numpy(np.asarray(im.convert('RGB').resize((W,H),3)).copy()).permute(2,0,1)[None].float()/127.5-1;G=torch.Generator().manual_seed(graine);L=(P.vae.encode(x).latent_dist.mode()*P.vae.config.scaling_factor).to(B);a,b,c,d=texte(P,q,neg)
    return image(P,_c['_i'](prompt_embeds=a,negative_prompt_embeds=b,pooled_prompt_embeds=c,negative_pooled_prompt_embeds=d,image=L,strength=force,num_inference_steps=pas,guidance_scale=1.,generator=G,output_type='latent').images)
