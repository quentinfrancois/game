# les 28 images des lieux : python vignettes.py graine [noms…]
import sys; sys.path.insert(0,'/tmp/w'); from ia import *
S=', golden hour, haze, muted colors, epic historical film still, photorealistic'
A=', intact ancient greek architecture of the bronze age'
Q=dict(
olympe='colossal white marble temple of the greek gods on the summit of Mount Olympus above a sea of clouds, snowy rocky peaks, golden light rays breaking through the clouds, majestic, divine',
sparte='wide view of ancient Sparta in a green valley of olive trees at the foot of a high snowy mountain range, royal palace with red painted columns and tiled roofs, spartan soldiers with red cloaks and round bronze shields in the foreground seen from behind',
mycenes='the citadel of Mycenae on a rocky hill, massive cyclopean stone walls of huge boulders, the monumental Lion Gate with two carved lions above the lintel, palace on top, warriors with spears climbing the road',
aulis='hundreds of ancient greek wooden warships with square sails and painted eyes gathered in a calm narrow bay, beached galleys, military camp with tents on the shore, hills around, seen from a height',
troie='the city of Troy, colossal intact pale limestone walls with tall square towers and a huge closed gate, citadel palace on the hill above, dense flat roofed houses, wide plain in front, tiny army marching',
phthie='bronze age palace with red columns and tiled roofs on a green hill, horses galloping in a wide fertile plain with wheat and oak trees, distant mountains of Thessaly',
ithaque='small rocky greek island with a stone royal house and terraces of olive trees above a quiet deep blue cove, one ancient wooden sailing ship arriving, evening',
athenes='the Acropolis of ancient Athens, intact doric marble temple with full roof and pediment on a high rocky plateau, giant bronze statue of Athena with spear, tiled roof houses below',
delphes='the sanctuary of Delphi, intact doric temple of Apollo with full tiled roof and columns, smoke of incense rising, sacred way with bronze tripods and statues, mountain cliffs behind, cypress trees',
thebes='a gigantic weathered stone sphinx with a woman head and lion body on a rock above the road, the walls and gates of ancient Thebes behind, lone traveler standing in front of it',
cyclope='a volcanic mediterranean island seen from the sea, dark smoking volcano, huge cave entrance at the foot of the mountain, flock of sheep on the grass, one ancient greek ship approaching the beach',
lerne='the Hydra of Lerna, monstrous dark scaly serpent with many long necks and heads rising from a misty swamp, dead trees, reeds, black water, lone greek warrior with a torch facing it, ominous',
crete='the bronze age palace of Knossos in Crete, multi storey terraces with red columns, vast stone labyrinth maze of high walls seen from above, mountains behind',
iolcos='the ship Argo, large ancient greek galley with fifty oars and a painted eye, white square sail, leaving the harbor of a small ancient greek town, heroes at the oars, crowd on the pier, mount Pelion behind',
phlegra='colossal stone giant half buried in the earth, body made of cracked rock and dirt, rising from a burnt battlefield with smoking fissures and glowing embers, tiny greek warriors, storm clouds with lightning',
enfers='the gate of the greek underworld, immense dark cave in a black cliff above a still misty river, hooded ferryman Charon standing in a small wooden boat with a lantern, pale cold light, souls in the mist',
naxos='ancient marble gate standing alone on a promontory above the aegean sea, vineyards with ripe purple grapes in the foreground, evening sun shining through the gate',
atlantide='the legendary city of Atlantis seen from above, concentric rings of land and water canals, white marble temples with golden roofs, bridges, ships, blue ocean around',
rhodes='the Colossus of Rhodes, gigantic bronze statue of the sun god Helios with a crown of rays standing on a marble pedestal at the entrance of an ancient greek harbor, wooden sailing ships passing, walled town',
ephese='the great temple of Artemis at Ephesus, gigantic intact ionic marble temple with a forest of tall columns, carved pediment and full roof, priests and pilgrims on the wide steps, incense smoke',
lemnos='the forge of Hephaestus inside a volcano, huge bronze anvil and hammers, rivers of glowing lava, a finished round golden shield with engraved figures, sparks, dark rock cavern',
amazones='army of amazon warrior women on horseback on a grassy hill, bronze helmets, crescent shields, fur cloaks, bows and spears, camp with leather tents behind, wide steppe and mountains',
charybde='gigantic whirlpool in a dark stormy sea between two cliffs, an ancient greek wooden ship with square sail struggling at the edge, white foam, spray, seen from above',
sirenes='jagged black rocks in a misty sea, shipwrecks of ancient wooden ships, three winged women in white veils sitting on the rocks, ancient greek ship with a man tied to the mast approaching',
gorgones='ruined ancient greek temple on a desolate island, petrified warriors turned into grey stone statues with shields and spears frozen in fear, dead trees, long shadow, mist, ominous',
ceto='gigantic dark sea serpent monster rising out of the stormy sea, water pouring off its scales, before a tall sea rock where a woman in a white dress is chained, ancient greek hero flying above',
chimere='the Chimera, monstrous lion with dark mane breathing fire, standing on a rock in a burnt mountain landscape, smoke and embers, a warrior riding a white winged horse in the sky',
midas='throne hall of king Midas, everything turned to gold, golden columns, golden table with golden fruits and cups, old bearded king with a golden crown sitting alone in despair, dust in the light rays')
def faire(s,L,g):
    for n in L:
        f=f'/tmp/w/vg/{n}_{g}.jpg'
        if os.path.exists(f): continue
        t0=time.time(); s.creer(Q[n]+S,1152,768,pas=5,graine=g).save(f,quality=94); print('image',n,round(time.time()-t0),flush=True)
if __name__=='__main__': faire(IA(cn=False),sys.argv[2:] or list(Q),int(sys.argv[1]))
