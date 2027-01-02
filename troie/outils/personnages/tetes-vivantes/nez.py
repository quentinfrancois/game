# nez.py nom … : le nez de la photo, puis le nez sculpté (argile) sous le même angle, de face et de dessous
import sys,cv2;SEUL=len(sys.argv)>2 and sys.argv[2].endswith('.z');sys.argv=sys.argv[:2] if SEUL else sys.argv;sys.path[:0]=['/tmp/mh2','/tmp/tete3d','/tmp/t','/home/user/game/troie/outils/personnages'];NOMS=sys.argv[1:]
import numpy as np;from PIL import Image;from tete2 import *;from outils3d import raster,interp,normales
import json;LM=json.load(open('/tmp/mh2/lm.json'));O_='/mnt/project-files/kleos/atelier-visages/originaux/'
N=380
def argile(v,f,yaw,pit,c,E=7200.,cou=None):
    a,b=np.radians(yaw),np.radians(pit);Ry=np.array([[np.cos(a),0,np.sin(a)],[0,1,0],[-np.sin(a),0,np.cos(a)]]);Rx=np.array([[1,0,0],[0,np.cos(b),-np.sin(b)],[0,np.sin(b),np.cos(b)]]);R=Rx@Ry;q=(v-c)@R.T;P=np.c_[N/2+q[:,0]*E,N/2-q[:,1]*E];t,Bc,Z=raster(P,f,N,z=q[:,2]);nn=interp(t,Bc,f,normales(q,f));nn/=np.linalg.norm(nn,axis=-1,keepdims=True)+1e-9
    L1=norme_(np.array([-.45,.55,.75]));L2=norme_(np.array([.9,.1,.35]));l=np.clip((nn@L1+.15)/1.15,0,1)*.85+np.clip(nn@L2,0,1)*.18+.10;H=norme_(L1+[0,0,1]);sp=np.clip(nn@H,0,1)**40*.10;im=(l[...,None]*np.array([.62,.44,.34])+sp[...,None]);im[t<0]=.03;return (np.clip(im,0,1)**(1/2.2)*255).astype('u1')
norme_=lambda a:np.asarray(a)/np.linalg.norm(a)
if __name__=='__main__':
    R=[];F=tri(B['f'][~DEDANS])
    for n in NOMS:
        t=fabriquer(n);v=t['v'];f=F[(v[F][:,:,1].min(1)>1.56)&(abs(v[F][:,:,0]).max(1)<.05)&(v[F][:,:,2].min(1)>0)];lm=LM[n];l=np.array(lm['l']);im=cv2.imread('/tmp/gen/'+n+'.png' if not __import__('os').path.exists(O_+n+'.jpg') else O_+n+'.jpg')[...,::-1]
        yaw,pit,rol=lm['a'];e=np.linalg.norm(l[468,:2]-l[473,:2])/max(np.cos(np.radians(yaw)),.5);k=.0620*7200/e;c=(l[1,:2]+l[2,:2])/2;M=cv2.getRotationMatrix2D((float(c[0]),float(c[1])),0,k);M[:,2]+=N/2-c;ph=cv2.warpAffine(im,M,(N,N),flags=cv2.INTER_CUBIC);nz=v[(abs(v[:,0])<.004)&(v[:,1]>1.58)&(v[:,1]<1.72)];tip=nz[nz[:,2].argmax()]-[0,.0094,.012]
        R.append(np.vstack([ph,argile(v,f,yaw,pit,tip),argile(v,f,0,0,tip),argile(v,f,55,0,tip),argile(v,f,0,-35,tip)]))
    Image.fromarray(np.hstack(R)).save('/tmp/vues/NZ_'+NOMS[0]+'.png' if SEUL else '/tmp/vues/NZ.jpg',quality=90)
