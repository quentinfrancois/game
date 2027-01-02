import sys;sys.path[:0]=['/tmp/mh2','/tmp/tete3d'];import os;os.environ['HOMME']='1'
from tete2 import *;from vue import vue;from PIL import Image
T_=np.r_[tri(B['f']),tri(B['g_helper-l-eye']),tri(B['g_helper-r-eye'])];R=[]
for n in sys.argv[1:]:
    t=fabriquer(n);v=t['v'];h=(v[T_][:,:,1].min(1)>1.40)&(abs(v[T_][:,:,0]).max(1)<.16);f=T_[h];zz=dict(np.load(f'/tmp/tete3d/r/{n}-tete.npz'));R.append(np.vstack([vue(v,f,1.63,2200,N=400,a=a) for a in(0,.5,1.4)]))
Image.fromarray(np.hstack(R)).save('/tmp/vues/Z.jpg')
