# lion, Cerbère, Pégase, Minotaure et géants dans le même style. force 1 : peint d'après le seul texte ; sinon, d'après la capture du jeu (betes.py, minotaure.py) ou un montage (cerbere_base.py)
import sys,os;sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
S=', epic fantasy film still, 85mm portrait, blurred dark canyon at dusk, warm golden rim light, solemn, highly detailed, photorealistic'
Q=dict(minotaure=('the Minotaur, colossal monstrous bull headed beast, huge curved horns, glowing amber eyes, dark wet fur, bronze nose ring, muscular shoulders, facing camera',.86),
lion=('the Nemean lion, colossal majestic male lion head, thick dark mane, golden fur, fierce amber eyes, facing camera',1),
cerbere=('Cerberus, one colossal black hound with three heads growing from one massive body, snarling, bared fangs, glowing ember eyes, heavy spiked bronze collars, dark fur',.62),
pegase=('Pegasus, majestic white horse head and chest, large white feathered wings spread behind, flowing white mane, noble',1),
talos=('Talos, colossal ancient greek bronze statue come alive, weathered green bronze face and corinthian helmet, glowing golden eyes',.88),
encelade=('Enceladus, colossal titan made of black volcanic rock, glowing lava cracks, fierce face, burning eyes, stone horns',.90),
antee=('close up of Antaeus, ancient stone giant, stern old face carved in cracked grey granite, long beard of moss and roots, ivy on the shoulders, amber eyes',1))
if __name__=='__main__':
    from pt import *
    P=charger();g=int(sys.argv[1])
    for n in sys.argv[2:]:
        t=time.time();q,f=Q[n]
        if f>=1:im=creer(P,q+S,graine=g)
        else:im=refaire(P,q+S,Image.open(next(x for x in(f'/tmp/gen/{n}-base.png',f'/tmp/vi/r/{n}.png',f'/tmp/vi/r/{n}-v-320.jpg') if os.path.exists(x))),f,graine=g)
        im.save(f'/tmp/gen/{n}-{g}.png');print(n,g,round(time.time()-t,1),flush=True)
