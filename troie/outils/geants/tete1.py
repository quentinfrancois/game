import numpy as np
from scipy.ndimage import distance_transform_edt as edt
d=np.load('/tmp/sc/n/neptune-restored-by-iustinian-funie.npz');v=d['v'].astype(float);f=d['f']
k=(v[:,2]>27)&(v[:,2]<34.6)&(v[:,0]>-3.4)&(v[:,0]<5.6)&(v[:,1]>-4.5)&(v[:,1]<4.5);v=v[k]
def prof(yaw,pitch,roll,P=.03,W=2.6):
    a,b,c=np.radians([yaw,pitch,roll]);Rz=np.array([[np.cos(a),-np.sin(a),0],[np.sin(a),np.cos(a),0],[0,0,1]]);Rx=np.array([[1,0,0],[0,np.cos(b),-np.sin(b)],[0,np.sin(b),np.cos(b)]]);Ry=np.array([[np.cos(c),0,np.sin(c)],[0,1,0],[-np.sin(c),0,np.cos(c)]])
    return Ry@Rx@Rz
C=np.array([1.3,0,31.2]);best=[]
def carte(R,P=.05,W=3.2):
    w=(v-C)@R.T;n=int(2*W/P);D=np.full((n,n),-9.);i=((w[:,0]+W)/P).astype(int);j=((w[:,2]+W)/P).astype(int);g=(i>=0)&(i<n)&(j>=0)&(j<n)&(w[:,1]>0);np.maximum.at(D,(j[g],i[g]),w[g,1]);return D
for yaw in range(-30,31,3):
    D=carte(prof(yaw,0,0));n=D.shape[0]
    for c in range(-16,17):  # milieu
        m=n//2+c;w=26;a=D[34:90,m-w:m];b=D[34:90,m:m+w][:,::-1];g=(a>-8)&(b>-8);best.append((np.abs(a-b)[g].clip(0,.6).mean(),yaw,c*.05))
best.sort();print(best[:6])
