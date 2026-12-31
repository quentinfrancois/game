#!/bin/bash
# planche.sh "geste@u,…" vue colonnes sortie
cd /tmp/ch; rm -f g_*.png; node essai.mjs "$1" >/dev/null
for i in 0 1 2; do timeout 100 /tmp/ve/bin/python gestes.py $i 3 $2 ${5:-300} >/tmp/ch/lg$i 2>&1 & done; wait
/tmp/ve/bin/python - "$3" "$4" "$1" <<'P'
import sys,glob
from PIL import Image,ImageDraw
c=int(sys.argv[1]);L=sorted(glob.glob('/tmp/ch/g_*.png'));N=sys.argv[3].split(',');a=[Image.open(x).convert('RGB') for x in L];w,h=a[0].size;o=Image.new('RGB',(w*c,h*((len(a)+c-1)//c)))
for i,x in enumerate(a):
    ImageDraw.Draw(x).text((6,4),N[i],fill=(255,255,255));o.paste(x,((i%c)*w,(i//c)*h))
o.save(sys.argv[2],quality=88)
P
