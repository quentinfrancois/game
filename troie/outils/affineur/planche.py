# planche.py sortie.png scene x y l h zoom  nom1 nom2 … (ref, nat, bas50, bas67, ou <sortie>:<ech>)
import sys, numpy as np
from PIL import Image, ImageDraw
from voir import lire
from mesurer import agr
def im(s,n,i=31):
    if n=='ref': return lire(f'donnees/{s}/ref_{i}.c',1280,800)
    if n=='nat': return lire(f'donnees/{s}/nat_{i}.c',1280,800)
    if n=='bas50': return agr(f'donnees/{s}/bas_a50_{i}.c',640,400)
    if n=='bas67': return agr(f'donnees/{s}/bas_a67_{i}.c',853,533)
    a,e=n.split(':'); return lire(f'sorties/{a}/{s}_{e}_{i}.c',1280,800)
if __name__=='__main__':
    o,s=sys.argv[1:3]; x,y,l,h,z=map(int,sys.argv[3:8]); N=sys.argv[8:]; c=min(3,len(N)); r=-(-len(N)//c); P=Image.new('RGB',(c*(l*z+6),r*(h*z+22)),'white'); d=ImageDraw.Draw(P)
    for k,n in enumerate(N): a=Image.fromarray(im(s,n)[y:y+h,x:x+l]).resize((l*z,h*z),Image.NEAREST); X,Y=(k%c)*(l*z+6),(k//c)*(h*z+22); P.paste(a,(X,Y+20)); d.text((X+4,Y+4),n,fill='black')
    P.save(o)
