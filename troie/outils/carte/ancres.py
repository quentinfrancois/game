# place de chaque lieu sur l'image et son rayon -> jeu/ancres.js
import sys; sys.path.insert(0,'/tmp/w'); from geo import *; import json, os
PL=json.load(open('places.json')); Z=np.load('pret.npz'); h=Z['h']; x0,x1,y0,y1,pas=Z['b']
D=dict(troie=(0,0,.040),olympe=(0,-.03,.026),athenes=(0,.0,.026),mycenes=(0,0,.018),thebes=(0,0,.020),sparte=(0,0,.022),phthie=(0,0,.017),delphes=(.03,0,.022),ephese=(0,0,.025),naxos=(0,0,.016),gorgones=(0,0,.026),iolcos=(0,0,.016),aulis=(0,0,.015),ithaque=(0,0,.012),rhodes=(-.01,.03,.020),crete=(0,0,.027),atlantide=(0,0,.036),amazones=(0,0,.019),midas=(0,0,.022),lemnos=(0,.0,.020),enfers=(0,-.02,.020),lerne=(0,0,.015),cyclope=(0,0,.032),sirenes=(0,0,.030),phlegra=(0,0,.020),ceto=(.06,0,.028),chimere=(0,0,.016),charybde=(0,0,.030))
O=[]
for k,(dx,dy,r) in D.items():
    x,y=PL[k]; x+=dx; y+=dy; z=float(h[int(np.clip((y1-y)/pas,0,h.shape[0]-1)),int(np.clip((x-x0)/pas,0,h.shape[1]-1))]); u,v=image((x,y,max(0,z))); O.append(f'{k}: [{u:.4f}, {v:.4f}, {r}]')
s='// place de chaque lieu sur l’image de la carte, et son rayon (écrit par outils/carte/ancres.py)\nexport const ANCRES = {'+', '.join(O)+'};\n'; open(os.environ['TROIE']+'/jeu/ancres.js','w').write(s); print(s)
