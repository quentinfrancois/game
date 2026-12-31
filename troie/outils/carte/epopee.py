# les images des lieux : l'ancienne illustration donne la composition (profondeur), la peinture la refait en film épique : python epopee.py graine [noms…]
import sys; sys.path.insert(0,'/tmp/w'); from ia import *; import cv2
from transformers import pipeline
W_,H_=1152,768
def init(k):
    a=cv2.resize(cv2.imread(f'/tmp/w/anc/{k}.webp'),(W_,H_),interpolation=cv2.INTER_CUBIC).astype(np.float32)/255; g=a.mean(-1,keepdims=True); a=g+(a-g)*.55; a=a**1.25*np.array([.80,.93,1.03]); return Image.fromarray((np.clip(a,0,1)[...,::-1]*255).astype(np.uint8))
def profondeurs(L):
    os.makedirs('/tmp/w/pf',exist_ok=True); p=None
    for k in L:
        f=f'/tmp/w/pf/{k}.png'
        if os.path.exists(f): continue
        p=p or pipeline('depth-estimation','depth-anything/Depth-Anything-V2-Small-hf'); p(Image.open(f'/tmp/w/anc/{k}.webp').convert('RGB'))['depth'].resize((W_,H_),Image.BICUBIC).convert('RGB').save(f)
S=', epic historical fantasy film still, low golden sunlight, haze, solemn, muted warm colors, photorealistic, highly detailed'
Q=dict(
troie='aerial view of the ancient city of Troy, massive weathered limestone walls and square towers, crowded clay houses with terracotta roofs, citadel, giant wooden horse in front of the gate, plain and river',
athenes='ancient Athens, intact white marble doric temple with tiled roof on a high steep rock, giant bronze statue of Athena with spear and shield, clay houses below, olive trees, bay with wooden sailing ships',
olympe='divine white marble round temple with a golden dome on a mountain summit above a sea of clouds, golden statues, monumental stairs, snowy peaks',
mycenes='bronze age citadel of Mycenae, massive cyclopean walls of huge grey stone blocks, monumental gate with a triangular stone relief of two standing lions above a huge lintel, royal palace with red columns behind, warriors with spears, dry hills, olive trees',
thebes='colossal ancient weathered golden bronze sphinx statue with spread wings on a rock in the middle of a walled ancient greek city, stone ramparts, clay houses, dusk',
sparte='colossal bronze statue of a spartan warrior with crested helmet, red cloak and round shield on a stone pedestal, ancient town with terracotta roofs, temple behind, mountains',
phthie='colossal bronze statue of Achilles kneeling with spear and round shield in front of an ancient greek palace, stone ramparts, green hills with oak trees',
delphes='intact doric marble temple of Apollo at Delphi with tiled roof, bronze tripod with sacred smoke, stone theatre behind, cypress trees, mountain cliffs, sea far below',
ephese='gigantic intact marble temple of Artemis with a forest of tall columns and tiled roof, golden bronze statue of Artemis, cypress trees, evening light',
naxos='monumental ancient marble gate standing alone on a promontory above the aegean sea, vineyard rows, marble statue, sunset',
gorgones='desolate island, ancient temple in ruins, dark bronze statue of Medusa with snakes for hair, petrified stone warriors with shields and spears frozen in fear, dead trees, mist, ominous',
iolcos='the ship Argo, large ancient greek wooden galley with a dark red square sail and oars at a wooden pier, small ancient harbor town with a temple, bay, mountains',
aulis='ancient greek war fleet of wooden galleys gathered in a narrow bay, military camp with houses and tents, wooded hills',
ithaque='ancient greek royal stone house with tiled roof and red columns on a rocky island, stone watchtower with a fire on top, small stone houses, olive trees, cove, evening',
rhodes='the Colossus of Rhodes, gigantic weathered bronze statue of the sun god Helios with a crown of rays holding a flaming torch, on a marble pedestal above an ancient harbor town, cliffs, sea',
crete='vast stone labyrinth of high weathered walls seen from above, enormous minotaur bull headed monster standing in the center, ancient minoan palace, sea, dusk',
atlantide='legendary city of Atlantis, concentric rings of land and sea canals, white marble round temple with a golden dome in the center, bridges, gardens, ancient houses, blue ocean',
amazones='camp of the amazons, tall wooden palisade, red leather tents, bronze equestrian statue of a warrior queen, bonfires, pine forest, steppe',
midas='ancient palace of king Midas entirely made of gold, golden columns and towers, golden statue on the stairs, clay village around, arid hills, sunset',
lemnos='volcano with glowing lava flows on an island, forge of Hephaestus with furnace fire in the dark rock, ash, smoke, sea at dusk',
enfers='the gate of the greek underworld, colossal black stone doorway with a giant skull carved above, pale ghostly blue mist and light, black river, Charon ferryman in a wooden boat, dead trees, dark night',
lerne='the Hydra of Lerna, terrifying dragon like monster with many long scaly necks and fierce reptile heads, rising from a dark misty swamp, wet scales, reeds, dead trees, fog, dramatic light',
cyclope='enormous muscular one eyed cyclops giant with a single eye in the middle of the forehead, holding a wooden club, walking out of a dark cave at the foot of a smoking black volcano with lava, storm sky, dusk',
sirenes='three sirens, winged women in white veils standing on jagged sea rocks, stormy sea with white surf, ancient greek ship with oars in the foreground, mist',
phlegra='colossal stone giant made of cracked rock emerging from the burnt earth, glowing lava cracks, embers and smoke, dark hills, dusk',
ceto='gigantic sea serpent monster with dark wet scales rising out of the sea in front of a coast with a bronze colossus, water pouring off its body, spray, storm light',
chimere='the Chimera, monstrous lion with a dark red mane breathing fire, standing on a rock, burning ground, smoke, embers, wild mountains, dusk',
charybde='gigantic whirlpool in a dark stormy sea seen from above, spiral of white foam, ancient greek wooden ship with a torn sail at the edge')
R=dict(charybde=(.72,.5),lemnos=(.8,.5),aulis=(.88,.4),lerne=(.95,.42),ceto=(.92,.5),chimere=(.92,.45),cyclope=(.62,.6),sirenes=(.9,.5),phlegra=(.88,.55),atlantide=(.88,.5),mycenes=(.92,.4))
def faire(s,L,g):
    for k in L:
        f=f'/tmp/w/vg/{k}_{g}.jpg'
        if os.path.exists(f): continue
        t=time.time(); a,b=R.get(k,(.82,.6)); s.peindre(init(k),Image.open(f'/tmp/w/pf/{k}.png'),Q[k]+S,a,5,g,1.6,b).save(f,quality=94); print('image',k,g,round(time.time()-t),flush=True)
if __name__=='__main__':
    L=sys.argv[2:] or list(Q); profondeurs(L); faire(IA(),L,int(sys.argv[1]))
