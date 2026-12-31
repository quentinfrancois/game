# où sont les lieux, et comment on y modèle le terrain (en unités de la carte)
import sys; sys.path.insert(0,'/tmp/w'); from geo import *; import cv2
from scipy.ndimage import gaussian_filter as gf
IMG=dict(cyclope=(.0640,.6000),gorgones=(.3380,.9000),sirenes=(.0840,.7750),ceto=(.9000,.9200),charybde=(.0880,.4300))
REEL=dict(VRAI); REEL.update(delphes=(22.52,38.52),sparte=(22.44,37.02),athenes=(23.78,38.03),mycenes=(22.70,37.80),lerne=(22.70,37.48),crete=(25.08,35.17),rhodes=(28.02,36.28),ephese=(27.50,37.98),troie=(26.46,39.84),lemnos=(25.22,39.90),enfers=(20.68,39.32),iolcos=(22.93,39.40),phthie=(22.38,39.20),aulis=(23.60,38.42),thebes=(23.22,38.34),olympe=(22.36,40.08),phlegra=(23.42,40.10),ithaque=(20.70,38.38))
def places(lo,la,b):
    x0,x1,y0,y1,pas=b; P={}
    for k,(a,c) in REEL.items():
        e=(lo-a)**2+((la-c)*1.25)**2; j,i=np.unravel_index(e.argmin(),e.shape); P[k]=(x0+(i+.5)*pas,y1-(j+.5)*pas)
    for k,(u,v) in IMG.items(): x,y=sol(u,v); P[k]=(float(x),float(y))
    return P
def doux(a,b,x): t=np.clip((x-a)/(b-a),0,1); return t*t*(3-2*t)
