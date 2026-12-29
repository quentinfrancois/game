# masques.py nom … : où sont les cheveux sur les vues repeintes → r/<n>-d-<vue>.npy (0 à 255)
import sys,os;sys.path.insert(0,'/tmp/tete3d')
from reperer import outils
import numpy as np,mediapipe as mp
from PIL import Image
f,s=outils()
import glob
for p in glob.glob('/tmp/tete3d/ch/*.png'):
    a=np.asarray(Image.open(p).convert('RGB')).copy();m=s.segment(mp.Image(image_format=mp.ImageFormat.SRGB,data=a)).confidence_masks;h=m[1].numpy_view().squeeze();print(p,round(float((h>.5).mean()),3));np.save(p[:-3]+'npy',(h*255).astype('u1'))
sys.stdout.flush();os._exit(0)
