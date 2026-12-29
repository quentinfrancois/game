# reprises.py graine nom… : visages à refaire, avec un autre texte et une autre sculpture de départ
import sys;sys.path.insert(0,'/tmp/gen');from portraits import Q,S;from pt import *
R=dict(
hermes=('Hermes messenger of the gods, breathtakingly handsome ancient greek young man aged 25, golden helmet with small wings, light brown curly hair, clean shaven, green eyes, ancient blue himation cloak','apollon-640.jpg',.9),
apollon=('Apollo god of light, breathtakingly beautiful ancient greek young man aged 25, golden laurel wreath crown on golden curly hair, clean shaven, luminous blue eyes, golden himation cloak','apollon-640.jpg',.80),
dionysos=('Dionysus god of wine, breathtakingly handsome ancient greek man aged 28, thick crown of green vine leaves and purple grapes on long dark curly hair, warm brown eyes, purple himation cloak','dionysos-640.jpg',.80),
hephaistos=('Hephaestus blacksmith god of ancient Greece, rugged handsome powerful man aged 45, soot on the skin, deep amber eyes, thick brown beard, ancient brown leather tunic pinned on one shoulder, glow of the forge','hephaistos-640.jpg',.85),
ajax=('Ajax the great, colossal heroic ancient greek warrior, very handsome, massive neck and shoulders, square jaw, short black beard, black braided hair, intense brown eyes, bronze cuirass, dark red cloak','hades-640.jpg',.88))
if __name__=='__main__':
    P=charger();g=int(sys.argv[1])
    for n in sys.argv[2:]:t=time.time();q,d,f=R[n];refaire(P,q+S,Image.open('/tmp/vi/r/'+d),f,graine=g).save(f'/tmp/gen/{n}-{g}.png');print(n,g,round(time.time()-t,1),flush=True)
