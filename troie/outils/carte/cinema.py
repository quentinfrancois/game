# les images des lieux, imaginées comme un plan de film : python cinema.py graine [noms…]
import sys; sys.path.insert(0,'/tmp/w'); import ia; from ia import *
ia.NEG='ruins, ruined, collapsed, broken columns, medieval castle, round towers, galleon, many masts, modern city, '+ia.NEG
S=', epic scale, golden hour, volumetric haze, muted warm colors, epic historical film still, photorealistic, highly detailed'
Q=dict(
athenes='the Acropolis of Athens in its glory, newly built white marble temple with complete tiled roof and painted pediment high on a steep fortified rock, giant bronze statue of Athena holding a spear, thousands of clay roofs below, crowd climbing the great stairs',
mycenes='hilltop fortress of Mycenae, immense walls of giant grey boulders, narrow monumental stone gateway, bronze age palace with red columns on the summit, long column of greek soldiers with spears and round shields walking up the road',
thebes='gigantic weathered stone statue of the greek sphinx, calm face of a woman with braided hair, large eagle wings raised, body of a lioness, towering above a mountain road, tiny traveler with a staff standing at its feet, evening mist, green hills',
phthie='herd of wild horses galloping through golden grass and dust, bronze age greek royal hall with red wooden columns and flat roof on a hill, chariot with two horses and a warrior, mountains of Thessaly behind',
delphes='the great temple of Apollo at Delphi in its glory, newly built, complete tiled roof, painted pediment, tall doric columns, giant bronze tripod with thick white sacred smoke, pilgrims in white robes on the stairs, towering cliffs behind',
ephese='colossal white marble temple of Artemis seen from the front, forest of tall ionic columns, complete tiled roof, carved pediment, hundreds of tiny pilgrims in white robes on the immense stairs, braziers with fire and smoke, cypress trees',
naxos='monumental marble doorway standing alone on a rocky islet above the sea, sun setting exactly inside the doorway, woman in a white greek dress standing before it, waves, vines',
aulis='hundreds of ancient greek oared galleys with single square sails pulled up on a long beach, vast military camp with tents and campfires, thousands of soldiers, narrow strait and hills, seen from a hill',
ithaque='rocky mediterranean island at dusk, bronze age stone house with a lit hearth on a cliff above a quiet cove, single ancient greek galley with one square sail arriving, woman in a cloak waiting on the rocks',
atlantide='aerial view of a legendary ancient island city in the middle of the empty ocean, three concentric circular canals, rings of white marble greek temples and tiled roofs, golden temple in the center, ancient sailing galleys, clouds',
amazones='army of amazon warrior women on horseback charging on the steppe, bronze helmets, bows, crescent shields, fur cloaks, dust, tents and mountains behind',
midas='old bearded king Midas with a golden crown sitting in despair on a golden throne in a dark ancient greek palace, his table, fruits and cups turned to solid gold, golden statue of a girl beside him, light rays, dust',
crete='the Minotaur, enormous muscular man with a black bull head and long horns, standing in the corridor of a dark stone labyrinth, torchlight, dust, small greek hero with a sword seen from behind in the foreground',
enfers='gigantic black stone gate of the greek underworld carved in an immense cliff, pale cold light and mist pouring out, dark still river, hooded ferryman Charon standing in a small wooden boat with a lantern',
lerne='many headed hydra, five snarling dragon heads on five long serpent necks rising out of a black misty swamp, wet scales, dead trees, reeds, small greek warrior with a round shield and a torch seen from behind',
troie='greek army with bronze round shields and spears seen from behind facing the gigantic pale stone walls of Troy, square towers, huge closed bronze gate, royal palace above the walls, dust, banners',
iolcos='the ship Argo, long low ancient greek war galley with rows of oars, one single square cream sail, painted eye on the bow, leaving a small harbor at sunrise, crowd on the stone pier, forested mountain behind',
gorgones='dark cave temple of Medusa, petrified greek warriors turned into grey stone statues with shields and spears, frozen in terror, one living hero with a mirror shield walking between them, pale mist',
chimere='the Chimera, monstrous black maned lion with a goat head on its back and a snake for a tail, breathing a huge torrent of fire from its open jaws, burnt mountain pass, embers, thick smoke, dusk',
ceto='gigantic dark sea monster rising out of a stormy sea, open jaws, water pouring off its scales, young woman in a white dress chained to a tall rock, lightning',
sirenes='woman with huge white feathered wings in a white greek dress sitting on a jagged black sea rock, singing, two other winged women on rocks behind her in the mist, waves breaking, low sun',
cyclope='giant one eyed cyclops towering in front of a dark cave entrance, tiny ancient greek warriors with torches fleeing, flock of sheep, smoking volcano behind, dusk',
phlegra='colossal giant made of cracked rock and lava rising from the burnt earth, tiny ancient greek warriors before him, lightning, embers, smoke, storm clouds',
lemnos='forge of the god Hephaestus inside a volcano, giant bronze anvil, rivers of glowing lava, muscular bearded blacksmith seen from behind hammering a round golden shield, sparks',
charybde='gigantic whirlpool in a dark stormy sea, ancient greek galley with one square sail tilting on its edge, white foam, spray, cliffs, lightning')
def faire(s,L,g):
    for n in L:
        f=f'/tmp/w/vg/{n}_{g}.jpg'
        if os.path.exists(f): continue
        t0=time.time(); s.creer(Q[n]+S,1152,768,pas=5,graine=g,cfg=1.8).save(f,quality=94); print('image',n,g,round(time.time()-t0),flush=True)
if __name__=='__main__': faire(IA(cn=False),sys.argv[2:] or list(Q),int(sys.argv[1]))
