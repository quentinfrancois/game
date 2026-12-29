# reste chargé et dessine ce qu'on lui demande : une demande = un fichier file/<ordre>.json {sortie, texte, graine, [image, force], [neg]}
import sys;sys.path.insert(0,'/tmp/gen')
from pt import *;import glob,json
os.makedirs('/tmp/tete3d/file',exist_ok=True);P=charger();print('prêt',flush=True);t0=time.time()
while time.time()-t0<3*3600:
    L=sorted(glob.glob('/tmp/tete3d/file/*.json'))
    if not L:time.sleep(1.5);continue
    j=json.load(open(L[0]));os.remove(L[0]);t=time.time();neg=j.get('neg','text, watermark, cartoon, painting')
    try:
        im=refaire(P,j['texte'],Image.open(j['image']),j['force'],neg,j['graine'],pas=round(5/j['force'])) if 'image' in j else creer(P,j['texte'],neg,j['graine'],j.get('W',832),j.get('H',832));im.save(j['sortie']);print('fait',j['sortie'],round(time.time()-t),flush=True)
    except Exception as e:print('raté',j['sortie'],e,flush=True)
    t0=time.time()
