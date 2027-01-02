# nez4.sh nom… : chacun sur son cœur, puis la planche entière
cd /tmp/mh2; for n in "$@"; do (python3 nez.py $n $n.z) & done; wait; python3 - "$@" <<'P'
import sys;from PIL import Image
I=[Image.open(f'/tmp/vues/NZ_{n}.png') for n in sys.argv[1:]];o=Image.new('RGB',(sum(i.width for i in I),I[0].height));x=0
for i in I:o.paste(i,(x,0));x+=i.width
o.save('/tmp/vues/NZ.jpg',quality=90);N=380;k=len(I)
q=Image.new('RGB',(380*4,380*3*((k+3)//4)))
for a,i in enumerate(I):
    for b,r in enumerate((0,1,4)):q.paste(i.crop((0,N*r,N,N*r+N)),(380*(a%4),380*(b+3*(a//4))))
q.save('/tmp/vues/NM.jpg',quality=90)
P
