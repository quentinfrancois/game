import sys; from modele import *; from mesurer import psnr,ssim; from PIL import Image
def b(s,n,i): w,h=dict(a50=(640,400),a67=(853,533))[n]; return np.asarray(Image.fromarray(lire(f'donnees/{s}/bas_{n}_{i}.c',w,h)).resize((W,H),Image.BILINEAR))
if __name__=="__main__":
  for s in sys.argv[1].split(','):
      F={i:lire(f'donnees/{s}/ref_{i}.c',W,H) for i in (30,31)}; N={i:lire(f'donnees/{s}/nat_{i}.c',W,H) for i in (30,31)}
      for n,A in (('nat',N),('bas67',{i:b(s,'a67',i) for i in (30,31)}),('bas50',{i:b(s,'a50',i) for i in (30,31)})): print(s,n,'%.2f %.4f %.2f'%(psnr(A[31],F[31]),ssim(A[31],F[31]),np.abs((A[31].astype(float)-A[30])-(F[31].astype(float)-F[30])).mean()))
