# retire de tetes.bin les têtes que plus personne ne porte
import json,sys,os
D='/home/user/game/troie/donnees/';d=json.load(open(D+'tetes.json'));v=open(D+'tetes.bin','rb').read();TY={'Int16Array':2,'Int8Array':1,'Uint16Array':2,'Uint8Array':1};b=bytearray()
for k in sys.argv[1:]:
    d.pop(k,None)
    for q in('peau','relief','meches'):
        f=D+f'tetes/{k}-{q}.webp'
        if os.path.exists(f):os.remove(f)
def r(q):
    o,n,c=q
    while len(b)%4:b.append(0)
    p=len(b);b.extend(v[o:o+n*TY[c]]);return [p,n,c]
for k in sorted(d,key=lambda k:k.startswith('H_')):
    e=d[k]
    for q in('p','no','t','v','j','w'):
        if q in e:e[q]=r(e[q])
    e['i']=[r(q) for q in e['i']]
d={k:d[k] for k in sorted(d,key=lambda k:k.startswith('H_'))};open(D+'tetes.bin','wb').write(b);json.dump(d,open(D+'tetes.json','w'),separators=(',',':'));print(len(d),round(len(b)/1e6,2))
