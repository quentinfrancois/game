import sys, numpy as np
from PIL import Image
def lire(f,w,h): return np.frombuffer(open(f,'rb').read(),np.uint8).reshape(h,w,4)[::-1,:,:3]
if __name__=='__main__':
    f,w,h,o=sys.argv[1],int(sys.argv[2]),int(sys.argv[3]),sys.argv[4]; Image.fromarray(lire(f,w,h)).save(o)
