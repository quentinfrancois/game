# les 36 visages : la sculpture dans sa lumière, repeinte par RealVisXL V5 Lightning (OpenRAIL++), ici même. python portraits.py graine noms…
import sys,os;sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
S=', epic historical film still, 85mm portrait, blurred dark canyon at dusk, warm golden rim light, solemn, detailed skin'
Q=dict(
zeus='Zeus king of the gods, very handsome regal older man, strong noble chiseled face, high cheekbones, piercing blue eyes, swept back long silver white hair, full groomed silver beard, golden laurel wreath, white himation',
achille='Achilles, breathtakingly handsome young greek warrior, chiseled jaw, high cheekbones, intense blue eyes, wavy golden hair, light stubble, bronze cuirass, blue cloak',
hector='Hector prince of Troy, handsome noble warrior aged 35, strong jaw, warm brown eyes, short dark beard, ancient greek bronze helmet with red horsehair crest, face visible, red cloak',
athena='Athena goddess of wisdom, beautiful noble woman aged 28, serene face, clear grey eyes, long dark braided hair, ancient greek golden helmet with crest worn high on the head, golden armor, blue cloak',
hera='Hera queen of the gods, regal beautiful woman aged 40, high cheekbones, proud dark eyes, dark hair, golden diadem, purple veil over the hair, pearl earrings',
poseidon='Poseidon god of the sea, powerful handsome older man, sea blue eyes, long wavy steel grey hair, thick grey beard, golden crown, teal cloak',
hades='Hades god of the underworld, dark handsome man aged 45, pale skin, cold grey eyes, long black hair, black beard, silver crown, black robe',
ares='Ares god of war, fierce handsome man aged 35, burning dark eyes, scar on the cheek, short black beard, ancient greek dark bronze helmet with red crest, face visible, dark armor, crimson cloak',
apollon='Apollo god of light, breathtakingly beautiful young man aged 25, golden curly hair, clean shaven, luminous blue eyes, golden laurel wreath, golden yellow cloak',
hermes='Hermes messenger of the gods, handsome clever young man aged 25, light brown curly hair, clean shaven, green eyes, round traveler hat with small white wings, blue cloak',
artemis='Artemis goddess of the hunt, beautiful wild woman aged 25, green eyes, long dark brown hair, silver leaf diadem, green cloak, leather strap',
aphrodite='Aphrodite goddess of love, stunningly beautiful woman aged 28, long wavy golden hair, blue eyes, delicate perfect face, thin golden diadem, pale rose draped dress',
demeter='Demeter goddess of the harvest, beautiful gentle woman aged 45, green eyes, auburn hair, crown of golden wheat ears, beige veil and dress',
dionysos='Dionysus god of wine, handsome young man aged 28, dark curly hair, warm brown eyes, crown of vine leaves and purple grapes, purple cloak',
hephaistos='Hephaestus blacksmith god, rugged handsome strong man aged 50, soot on the skin, deep kind eyes, thick brown beard, leather apron, glow of the forge',
agamemnon='Agamemnon king of Mycenae, imposing proud handsome man aged 50, black beard with grey, hard brown eyes, golden crown, golden cuirass, purple cloak',
menelas='Menelaus king of Sparta, handsome proud man aged 42, red hair, short red beard, green eyes, golden circlet, bronze armor, blue cloak',
ajax='Ajax the great, giant powerful handsome warrior aged 35, massive neck, square jaw, short dark beard, short black hair, brown eyes, bronze and leather armor, brown cloak',
ulysse='Odysseus king of Ithaca, clever handsome man aged 40, tanned skin, hazel eyes, short brown beard, brown curly hair, ocher cloak, leather armor, sea weathered',
diomede='Diomedes king of Argos, handsome fierce young warrior aged 28, hazel eyes, light stubble, ancient greek bronze helmet with white crest, face visible, bronze armor, blue cloak',
patrocle='Patroclus, handsome gentle young warrior aged 26, warm brown eyes, wavy chestnut hair, clean shaven, leather cuirass, light blue cloak',
nestor='Nestor wise old king of Pylos aged 75, noble handsome old face, kind deep eyes, white hair, long white beard, golden circlet, cream robe',
idomenee='Idomeneus king of Crete, handsome man aged 48, olive skin, dark eyes, black hair greying at the temples, groomed greying beard, golden circlet, crimson cloak',
enee='Aeneas trojan prince, handsome noble warrior aged 30, blue grey eyes, dark brown hair, short beard, ancient bronze helmet with red crest, face visible, crimson cloak',
paris='Paris prince of Troy, extremely handsome elegant young man aged 25, dark wavy hair, soft brown eyes, clean shaven, golden circlet, embroidered red tunic',
priam='Priam old king of Troy aged 72, noble sorrowful handsome old face, white beard, deep dark eyes, golden crown, rich red and gold robe',
helene='Helen of Troy, the most beautiful woman in the world aged 28, long golden blond hair, blue eyes, perfect face, golden diadem, white draped dress',
cassandre='Cassandra trojan priestess, beautiful haunted woman aged 25, intense grey green eyes, long dark auburn hair, white ribbon headband, white robe',
calchas='Calchas the seer, mysterious noble man aged 60, piercing pale eyes, long grey hair, grey beard, laurel wreath, white robe',
tiresias='Tiresias blind prophet, noble very old man, milky white blind eyes, long white beard, dark blue hood, grey robe',
homere='Homer the blind poet, noble old man aged 70, pale clouded blind eyes, white curly hair and beard, ribbon headband, cream robe',
hesiode='Hesiod shepherd poet, weathered noble man aged 60, warm brown eyes, grey beard, grey hair, brown wool cloak',
naiade='Naiad water nymph, ethereal beautiful woman aged 25, aqua eyes, long wet dark hair with white water lilies, pale blue draped dress',
dryade='Dryad forest nymph, ethereal beautiful woman aged 25, dark brown skin, curly black hair crowned with leaves and white flowers, green draped dress',
oreade='Oread mountain nymph, ethereal beautiful woman aged 25, freckles, copper red hair, amber eyes, small mountain flowers in the hair, grey draped dress',
penthesilee='Penthesilea queen of the Amazons, beautiful fierce warrior woman aged 32, amber eyes, dark braided hair, golden diadem, bronze and leather armor, red cloak')
if __name__=='__main__':
    from pt import *
    P=charger();g=int(sys.argv[1]);R='/tmp/vi/r/'
    for n in sys.argv[2:]:
        d=next(R+n+x for x in('-photo.png','-640.jpg','-v-380.jpg') if os.path.exists(R+n+x));t=time.time();refaire(P,Q[n]+S,Image.open(d),.88,graine=g).save(f'/tmp/gen/{n}-{g}.png');print(n,g,round(time.time()-t,1),flush=True)
    print('fini')
