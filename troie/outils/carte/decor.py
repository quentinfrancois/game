# chaque lieu de la carte repeint en photographie, sur sa base en volume : python decor.py graine [noms…]
import sys; sys.path.insert(0,'/tmp/w'); from ia import *
F=', aerial photograph, natural weathered textures, low golden sun, long shadows, photorealistic'
V=dict(
troie='large ancient bronze age walled city on a coastal plain, weathered limestone ramparts with square towers, densely packed clay brick houses with terracotta and flat roofs, narrow dusty streets, acropolis palace, olive groves',
athenes='ancient Athens, doric marble temple with tiled roof on a steep rocky acropolis with stone walls, densely packed clay houses with terracotta roofs around, dusty streets, olive trees, coast',
olympe='white marble greek temple on the snowy summit of a high rocky mountain, steep grey cliffs, snow gullies, pine forests on the lower slopes, mist, sea coast',
mycenes='bronze age hilltop citadel with massive grey cyclopean stone walls, palace with tiled roof on top, small clay houses on the slopes, dry rocky hills, olive trees',
thebes='ancient greek walled city, stone ramparts with towers, palace and temple with terracotta roofs, crowded clay houses, dusty streets, green valley',
sparte='ancient greek open town in a green valley, large palace with tiled roof, marble temple, scattered clay houses with terracotta roofs, olive groves, dirt roads, mountains',
phthie='small bronze age greek palace with tiled roof inside a stone wall, village houses, golden wheat fields, meadows, oak trees',
delphes='ancient greek sanctuary on a mountain terrace, large doric marble temple with tiled roof, semicircular stone theatre, small treasuries, cypress trees, cliffs',
ephese='gigantic ancient greek marble temple with tall columns and tiled roof on a stepped platform, town of clay houses around, cypress trees, river plain, coast',
naxos='rocky greek island, ancient marble gate on a stone platform, small village of white clay houses, vineyards, dry stone terraces, blue sea',
gorgones='desolate rocky island, ruined ancient temple with broken grey columns, dead trees, barren cliffs, dark sea, ominous',
iolcos='ancient greek harbor town, clay houses with terracotta roofs, small temple, wooden piers, beach, forested mountain',
aulis='ancient greek military camp on a beach, rows of linen tents, small houses, wooden boats on the shore, green hills, narrow strait',
ithaque='small rocky greek island village, stone houses with tiled roofs on a hill above the sea, olive terraces, cliffs',
rhodes='ancient walled harbor town, giant bronze statue of a standing god on a marble pedestal by the sea, stone ramparts, terracotta roofs',
crete='ancient minoan palace with red columns and flat terraced roofs next to a vast stone labyrinth of high walls seen from above, village houses, dry hills, olive trees',
atlantide='legendary ancient city on concentric circular islands separated by blue canals, white temple with golden roof in the center, bridges, houses with terracotta roofs, gardens, sea',
amazones='round wooden palisade fort with watchtowers, leather tents and thatched great hall, horses, bonfires, grassland, pine forests',
midas='ancient golden palace with golden columns and golden towers inside stone city walls, clay houses, arid anatolian plateau, dry hills',
lemnos='active volcano island, black basalt slopes, glowing lava flow, smoking crater, ash, sea',
enfers='dark gorge between black jagged cliffs, narrow black river, cave entrance, dead trees, cold mist, ominous',
lerne='dark misty swamp with black water pools, reeds and dead trees, giant dark serpent with several raised necks, coast',
cyclope='volcanic mediterranean island, green slopes, dark smoking crater, black cliffs, small beach, wild olive trees, sea',
sirenes='jagged sharp sea stacks, wet dark grey rock cliffs, white surf and foam around, deep blue sea',
phlegra='burnt volcanic wasteland on a peninsula, black jagged rocks, glowing cracks of embers, smoke, ash, sea coast',
ceto='jagged sea rock with steep grey cliffs, white surf and foam, dark sea serpent coils emerging from the water',
chimere='rugged rocky mountains by the sea, scorched black ground with small natural flames and smoke, pine trees, cliffs',
charybde='tall jagged sea stack with sea caves, wet grey cliffs, white surf and foam, deep blue sea')
R=dict(olympe=(.62,.55),rhodes=(.52,.75),lerne=(.55,.7),crete=(.62,.75),atlantide=(.68,.6),naxos=(.6,.7),lemnos=(.6,.55),ceto=(.62,.6),phlegra=(.62,.5),delphes=(.66,.6),ephese=(.66,.6),midas=(.6,.6),amazones=(.66,.55),gorgones=(.66,.6))
def faire(s,L,g):
    os.makedirs('/tmp/w/dc',exist_ok=True)
    for n in L:
        f=f'/tmp/w/dc/{n}_{g}.png'
        if os.path.exists(f): continue
        t=time.time(); im,pr=[q.resize((768,768),Image.LANCZOS) for q in base('d_'+n)]; a,b=R.get(n,(.70,.52)); o=s.peindre(im,pr,V[n]+F,a,5,g,1.5,b); fondre(im,o).save(f); print('decor',n,round(time.time()-t),flush=True)
if __name__=='__main__': faire(IA(),sys.argv[2:] or list(V),int(sys.argv[1]))
