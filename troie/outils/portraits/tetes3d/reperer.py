# reperer.py nom=image … : 478 repères du visage en 3D et découpe cheveux/peau/tissu (MediaPipe, Apache 2.0) → r/<nom>.npz
import sys,numpy as np,mediapipe as mp
from mediapipe.tasks import python as P
from mediapipe.tasks.python import vision as V
from PIL import Image
D='/tmp/dl/mp/'
def outils():
    f=V.FaceLandmarker.create_from_options(V.FaceLandmarkerOptions(base_options=P.BaseOptions(model_asset_path=D+'face_landmarker.task'),output_facial_transformation_matrixes=True,num_faces=1,min_face_detection_confidence=.2,min_face_presence_confidence=.2))
    s=V.ImageSegmenter.create_from_options(V.ImageSegmenterOptions(base_options=P.BaseOptions(model_asset_path=D+'selfie_multiclass_256x256.tflite'),output_confidence_masks=True));return f,s
def lire(f,im):
    a=np.asarray(im.convert('RGB')).copy();r=f.detect(mp.Image(image_format=mp.ImageFormat.SRGB,data=a));return None if not r.face_landmarks else (np.array([[p.x*a.shape[1],p.y*a.shape[0],p.z*a.shape[1]] for p in r.face_landmarks[0]],'f4'),np.array(r.facial_transformation_matrixes[0]))
def decouper(s,im):
    # en deux passes : l'image entière, puis la tête de plus près
    a=np.asarray(im.convert('RGB')).copy();H,W=a.shape[:2];f=lambda b:np.stack([np.squeeze(m.numpy_view()) for m in s.segment(mp.Image(image_format=mp.ImageFormat.SRGB,data=b.copy())).confidence_masks],-1);return f(a)
if __name__=='__main__':
    f,s=outils()
    for a in sys.argv[1:]:
        n,p=a.split('=');im=Image.open(p).convert('RGB');r=lire(f,im);m=decouper(s,im);print(n,m.shape,None if r is None else np.round(r[1],2).tolist(),flush=True)
        if r is not None:np.savez_compressed(f'/tmp/tete3d/r/{n}.npz',l=r[0],M=r[1],m=(m*255).astype('u1'))
