#!/bin/bash
# cadre.sh nom qui(g|d) x0,y0,x1,y1 echantillons : recalcule un cadre d'un calque publié (en pixels de ce calque) et le compare à l'image en place, dans /tmp/<nom>.png
cd /tmp/st; export Q=1.4; P=${PY:-python3}; C=${CAN:-/home/user/game/troie/canyon}
B=$($P -c "
import sys;sys.path.insert(0,'/tmp/st')
from retouche import cadre
print(','.join('%.6f'%v for v in cadre('$C','$2',[int(v) for v in '$3'.split(',')])[2]))")
BORD=$B $P scene.py /tmp/st/$1.exr 8600 4196 $4 $2 > /tmp/st/$1.log 2>&1 || tail -3 /tmp/st/$1.log
$P retouche.py /tmp/st/$1 $2 $3 $C /tmp/$1.png
