# regard.py : donne vie aux yeux d'un portrait (LivePortrait, licence MIT) : quatre regards, paupières à demi, paupières fermées
import sys,os,types;sys.path.insert(0,'/tmp/dl/lp')
import numpy as np,cv2,torch,yaml,onnxruntime
for m in('src.utils.rprint',):
    x=types.ModuleType(m);x.rprint=x.rlog=lambda *a,**k:None;x.console=None;sys.modules[m]=x
from safetensors.torch import load_file
from src.utils.crop import crop_image,_transform_pts,prepare_paste_back
from src.utils.camera import headpose_pred_to_degree as deg,get_rotation_matrix as rot
from src.utils.retargeting_utils import calc_eye_close_ratio
from src.modules.spade_generator import SPADEDecoder;from src.modules.warping_network import WarpingNetwork;from src.modules.motion_extractor import MotionExtractor;from src.modules.appearance_feature_extractor import AppearanceFeatureExtractor;from src.modules.stitching_retargeting_network import StitchingRetargetingNetwork as SRN
torch.set_num_threads(int(os.environ.get('FILS','4')));torch.set_grad_enabled(False);W='/tmp/dl/lpw/';C=yaml.safe_load(open('/tmp/dl/lp/src/config/models.yaml'))['model_params']
def mod(c,n):m=c(**C[n+'_params']);m.load_state_dict(load_file(f'{W}{n}.safetensors'));return m.eval()
F,M,WA,G=mod(AppearanceFeatureExtractor,'appearance_feature_extractor'),mod(MotionExtractor,'motion_extractor'),mod(WarpingNetwork,'warping_module'),mod(SPADEDecoder,'spade_generator')
_s=load_file(W+'stitching_retargeting_module.safetensors')
def srn(k,c):
    m=SRN(**C['stitching_retargeting_module_params'][c]);d={a.split('_module.',1)[1]:v for a,v in _s.items() if a.startswith(k)};m.load_state_dict(d);return m.eval()
ST,EY=srn('retarget_shoulder','stitching'),srn('retarget_eye','eye')
_o=onnxruntime.SessionOptions();_o.intra_op_num_threads=2;LM=onnxruntime.InferenceSession(W+'landmark.onnx',_o,providers=['CPUExecutionProvider'])
def reperes(im,l=None):
    # im : RGB ; 203 points, affinés en trois tours depuis un cadre approché
    h,w=im.shape[:2]
    if l is None:l=np.float32([[w*.36,h*.36],[w*.62,h*.36],[w*.36,h*.72],[w*.62,h*.72]]);a=np.linspace(0,2*np.pi,203,endpoint=False);l=np.stack([w*.49+np.cos(a)*w*.17,h*.46+np.sin(a)*h*.22],1).astype('f4')
    for i in range(4):
        c=crop_image(im,l,dsize=224,scale=1.5,vy_ratio=-.1) if i else dict(img_crop=cv2.resize(im[int(h*.08):int(h*.88),int(w*.10):int(w*.90)],(224,224),interpolation=cv2.INTER_AREA),M_c2o=np.float32([[w*.8/224,0,w*.10],[0,h*.8/224,h*.08],[0,0,1]]))
        l=_transform_pts(LM.run(None,{'input':(c['img_crop'].astype('f4')/255).transpose(2,0,1)[None]})[2][0].reshape(-1,2)*224,M=c['M_c2o'])
    return l
class Tete:
    def __init__(s,im,ech=2.3):
        s.im=im;s.l=reperes(im);c=crop_image(im,s.l,dsize=512,scale=ech,vy_ratio=-.125);s.M=c['M_c2o'];s.c=c['img_crop'];x=torch.from_numpy(cv2.resize(s.c,(256,256),interpolation=cv2.INTER_AREA).astype('f4')/255).permute(2,0,1)[None]
        k=M(x);s.kp=k['kp'].reshape(1,-1,3);s.exp=k['exp'].reshape(1,-1,3);s.sc=k['scale'];s.t=k['t'];s.R=rot(deg(k['pitch'])[:,None],deg(k['yaw'])[:,None],deg(k['roll'])[:,None]);s.f=F(x);s.xs=s.pose(s.exp);s.o=calc_eye_close_ratio(s.l[None]);s.base=s.rendre(s.xs)
    def pose(s,e):x=s.sc[...,None]*(s.kp@s.R+e);x[:,:,:2]+=s.t[:,None,:2];return x
    def rendre(s,xd):
        n=21;d=ST(torch.cat([s.xs.reshape(1,-1),xd.reshape(1,-1)],1));xd=xd+d[...,:63].reshape(1,n,3);xd[...,:2]=xd[...,:2]+d[...,63:65].reshape(1,1,2);w=WA(s.f,kp_source=s.xs,kp_driving=xd)['out']
        with torch.autocast('cpu',torch.bfloat16,enabled=os.environ.get('PLEIN')!='1'):o=G(feature=w).float();return (o[0].permute(1,2,0).clamp(0,1)*255).numpy()
    def etat(s,rx=0.,ry=0.,ferme=None):
        e=s.exp.clone();a,b=(.0007,.001) if rx>0 else (.001,.0007);e[0,11,0]+=rx*a;e[0,15,0]+=rx*b;e[0,11,1]+=ry*-.001;e[0,15,1]+=ry*-.001;bl=-ry/2.;e[0,11,1]+=bl*-.001;e[0,13,1]+=bl*.0003;e[0,15,1]+=bl*-.001;e[0,16,1]+=bl*.0003;x=s.pose(e)
        if ferme is not None:x=x+EY(torch.cat([s.xs.reshape(1,-1),torch.tensor([[float(s.o[0,0]),float(s.o[0,1]),float(ferme)]])],1)).reshape(1,21,3)
        return s.rendre(x)
    def poser(s,y):
        # le visage redessiné, recalé sur la couleur de la photo
        H,W_=s.im.shape[:2];R=lambda a:cv2.warpAffine(a.astype('f4'),s.M[:2],(W_,H),flags=cv2.INTER_CUBIC,borderMode=cv2.BORDER_REPLICATE)
        if not hasattr(s,'co'):s.co=cv2.GaussianBlur(s.im.astype('f4')-R(s.base),(0,0),W_/70)
        return R(y)+s.co
