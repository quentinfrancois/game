# ranger.py : les planches vivantes (fin/) et les créatures deviennent les fichiers du jeu
import json,os
from PIL import Image
D='/home/user/game/troie/portraits/';R='/tmp/gen/fin/';S={};BETES='minotaure lion cerbere pegase talos encelade antee'.split()
def serre(q):
    c=q['c'];z=max(1.22,min(1.9,.73/q['H']));w=512/z;C=lambda c,v:max(0,min(1,(c*z-v)/(z-1)));x=C(c[0],.5)*(1-1/z)*512;y=C(c[1]-.02,.47)*(1-1/z)*512;return (x,y,x+w,y+w)
for k in sorted(x[:-4] for x in os.listdir(R) if x.endswith('.png')):
    a=Image.open(f'{R}{k}.png').convert('RGB');q=S[k]=json.load(open(f'{R}{k}.json'));a.save(f'{D}vif/{k}.webp',quality=86,method=6);a.resize((320,320),Image.LANCZOS,box=serre(q)).save(f'{D}{k}.webp',quality=86,method=6)
for k in BETES:
    f=f'/tmp/gen/{k}.png'
    if os.path.exists(f):Image.open(f).convert('RGB').resize((320,320),Image.LANCZOS).save(f'{D}{k}.webp',quality=86,method=6)
json.dump(S,open(D+'vif/visages.json','w'),separators=(',',':'));T=lambda d:sum(os.path.getsize(d+x) for x in os.listdir(d) if x.endswith('.webp'))//1024;print(len(S),'visages',T(D+'vif/'),'Ko',T(D),'Ko')
